---
title: 备份与恢复
description: Felis 如何备份世界与控制面数据库，以及恢复、导出和回收世界。
---

# 备份与恢复 {#backup}

本页面向所有者和主机管理员，说明世界备份及其保留策略、世界恢复、世界回收、控制面数据库备份包、异地副本与整机重建。服务器所有者管理自身服务器备份的方法见[管理服务器](/guide/servers#server-backups)。

## 概览 {#overview}

Felis 分别保护两类数据：

| 数据 | 保护方式 | 保存位置 |
| --- | --- | --- |
| 世界（每台服务器的完整数据卷） | 世界备份：手动备份、不停服备份、每日恢复点、回收归档 | `minecraft` 命名空间中的卷 `felis-backups`，由归档服务 `felis-archive` 写入 |
| 控制面数据库（账户、Passkey、服务器归属、配额、审计日志、归档索引） | 数据库备份包：每日与每次升级前 | `felis` 命名空间中的卷 `felis-backups` |

两个卷都位于 `/var/lib/rancher/k3s/storage/` 下，与世界和数据库本身在同一块磁盘上，该磁盘丢失即两者同时丢失。应配置[异地副本](#offsite)，将备份每小时加密复制到独立的存储桶；主机损坏后可在新主机上[从异地副本重建](#rebuild)。

世界备份在服务器页面与「维护与备份 → 备份」中管理；每个面板操作都记入审计日志，详见[在面板中执行的操作](/operations/#panel-host-operations)。

### 生产环境检查清单 {#checklist}

- 配置[异地副本](#offsite)，并将加密密钥保存在主机之外。
- 每周确认「维护与备份 → 异地副本」显示「同步正常」。
- 配置邮件中继并验证所有者邮箱，使看门狗能够在数据库备份过期或世界回收失败时发出通知（见[告警邮件](/operations/monitoring#alerts)）。
- 在测试服务器上恢复一次世界备份，确认流程可用。

## 世界备份 {#world-backups}

### 备份包含的内容 {#backup-contents}

世界备份是服务器完整数据卷（即服务器挂载于 `/data` 的卷）的压缩归档，包括世界目录、`server.properties`、插件与模组、配置、jar、依赖库、日志和缓存。恢复时，数据卷内容被归档替换，备份之后新增的文件会被删除，因此配置和插件的改动也会一并回滚。

标准 Paper 服务器的体积主要来自依赖库和缓存：尚未积累世界数据的新实例约为 170 MB。规划归档存储时应按完整数据卷计算（见[存储与磁盘](/operations/storage#disk-layout)）。

每个归档都按写入时记录的 sha256 校验。世界回收每次运行回读最多十个过去一周内未校验过的归档。校验失败的归档在服务器备份页面标记为「已损坏」，无法用于恢复。

### 备份类型 {#backup-kinds}

| 类型（面板标签） | 创建方式 | 默认保留 |
| --- | --- | --- |
| 「手动备份」 | 服务器备份页面的「立即备份」、应急控制台 | 每台服务器 5 份，30 天 |
| 「定时备份」 | felis-api 生成的每日恢复点；执行备份动作的计划任务 | 每台服务器 7 份，90 天 |
| 「恢复前快照」 | 勾选安全快照的恢复操作 | 每台服务器最近 3 份 |
| 「闲置自动回收」、「放弃或删除时归档」 | 世界回收，在移除世界之前创建 | 90 天 |

多机部署中还会出现「故障切换副本」类型的备份，见[世界副本](/guide/distributed#world-replicas)。

### 手动备份 {#manual-backups}

服务器已停止时，备份 Job 按原样归档世界卷；服务器运行中时，执行不停服备份（见[不停服备份](#live-backups)）。手动备份受 `felis.toml` 中以下 `[archive]` 键或所有者在面板中保存的数值限制（见[保留策略](#retention)）：

| 键 | 默认值 | 作用 |
| --- | --- | --- |
| `manual_retention` | `30d` | 手动备份的过期时间。 |
| `manual_keep` | `5` | 每台服务器保留的手动备份数。每次备份完成后，Job 删除更早的备份并输出 `removed older backup …`。 |
| `manual_cooldown` | `10m` | 每台服务器在每个时间窗口内只允许所有者发起一次备份，下一次返回 `429 backup_cooldown` 及 `Retry-After`。设为 `0s` 取消冷却。 |

现有备份总量达到备份存储上限（`max_local_bytes`）时，所有者发起的备份返回 `507 backup_store_full`。恢复备份不受冷却时间限制，恢复前的安全快照仍受存储上限限制。管理员和应急控制台不受冷却时间和存储上限限制。无论由谁发起，若写入归档后归档文件系统的可用空间将低于 10%，备份 Job 拒绝写入，并以 `not enough free disk for the archive` 失败。备份或恢复失败时，错误信息显示在服务器备份页面的「最近操作」中。

## 不停服备份 {#live-backups}

备份运行中的服务器时，服务器保持运行。对运行中服务器执行「立即备份」、运行中世界的每日恢复点以及计划任务的备份，均采用不停服备份：

1. felis-api 仅接受处于运行且就绪状态、世界未被其他操作占用的服务器。
2. 通过 RCON 关闭存档（`save-off`），并将内存中的全部数据写入磁盘（`save-all flush`，大型世界最多允许 2 分钟）。
3. 备份 Job 将世界复制到同一节点上的临时卷。在 XFS 和 Btrfs 上，每个文件通过 reflink 克隆，无论世界大小，复制几乎瞬间完成。临时卷的可用空间小于世界占用空间时，复制不会开始。
4. 复制一结束，felis-api 立即重新开启存档（`save-on`），并解除备份对世界的占用：控制台、重启、文件管理和唤醒随即可用。归档、sha256 计算和回读均基于副本进行，游戏照常运行。

玩家保持在线。存档仅在复制期间暂停，数 GB 的世界通常只需几秒，最长 5 分钟：届时仍未完成的复制被放弃，存档随即恢复。备份前已关闭存档的服务器，备份后保持关闭。

限制：

- 暂停期间发生崩溃时，自刷新以来的改动会丢失，与两次自动存档之间发生崩溃的情况相同。
- 复制期间重启的游戏会在关闭时存档，该副本可能不一致，因此被放弃。
- 在游戏存档系统之外写入的插件数据库（SQLite、H2）按复制时刻的状态复制。
- 不停服备份需要 RCON。在 RCON 成为默认设置之前创建的用户服务器，可在「平台设置 → 访问与安全 → 系统服务器补全」中勾选「为旧用户服务器启用 RCON」来启用。

除上述流程外，不停服备份与普通备份相同：使用同一 Job，适用相同的冷却时间、存储上限、保留份数和可用空间检查，审计日志记为 `backup.create`（或 `backup.scheduled`），附带 `{"live":true}`。不停服备份被拒绝时，返回信息会说明原因：

| 返回 | 原因 | 处理 |
| --- | --- | --- |
| `409 not_stopped`，`the server is starting or stopping; back it up once it is running or stopped` | 服务器处于状态切换中。 | 待状态稳定后重试。 |
| `503 live_backup_console` | 游戏未通过 RCON 响应 `save-off` 或 `save-all flush`：RCON 未开启或无法连接。 | 重试；或在服务器停止后备份；或按上文开启 RCON。 |
| `409 maintenance_in_progress` | 其他操作占用该世界、正在重启，或另一个不停服备份仍在复制。 | 待其结束后重试。 |
| `409 not_stopped`，`stop the server before backing up its world` | 当前 felis-api 无法备份运行中的服务器。 | 先停止服务器。 |

## 每日恢复点 {#restore-points}

每天都有人游玩的世界不会进入闲置状态，世界回收也就不会为其归档。因此，对于自所有者上一份完好定时备份以来有人加入过的每个已有所有者的世界，当该备份的时间超过 `scheduled_every` 时，felis-api 会创建一份定时备份。运行中的世界以不停服方式备份，全天运行的服务器同样能获得每日恢复点。团队模式下，没有所有者的服务器也按同样的规则获得定时备份。

| `[archive]` 键 | 默认值 | 作用 |
| --- | --- | --- |
| `scheduled_every` | `1d` | 世界最新定时备份超过此时间后创建下一份。设为 `0s` 关闭每日恢复点。 |
| `scheduled_keep` | `7` | 每台服务器、每位所有者保留的定时备份数。 |
| `scheduled_retention` | `90d` | 定时备份的过期时间。 |

- felis-api 每 2 分钟检查一次，在全平台范围内同一时间只启动一个定时备份，并且仅在没有其他备份或恢复 Job 运行时启动。尚无任何恢复点的世界优先。此类备份进行期间，唤醒已停止服务器的玩家会看到维护提示，待备份完成后即可重试。
- 正在启动或停止的服务器，以及世界被其他操作占用的服务器，等待后续检查。备份失败或游戏未响应控制台时，在 `scheduled_every` 的四分之一（默认 6 小时）之后重试。失败记录显示在「最近操作」中，名称为「定时备份」。
- 备份存储达到上限期间不启动任何恢复点；felis-api 记录 `scheduled backups paused`，空间恢复后记录 `resumed`。
- 恢复点按所有者计数。前任所有者期间创建的备份不计为新所有者世界的恢复点，新所有者的备份也不会清理它。
- 恢复点不会触发所有者的 `manual_cooldown`，在审计日志中记为 `backup.scheduled`，操作者为 `scheduler`。
- 以 Helm 参数 `backups.enabled=false` 安装时没有归档存储，felis-api 启动时记录 `scheduled backups off (needs the backup executor)`。

在面板中修改 `scheduled_every` 后，下一次检查即生效，无需重启。

## 保留策略 {#retention}

所有者在「平台设置 → 通知与保留 → 备份与审计保留」中设置备份与审计记录的保留策略。此处保存的数值覆盖 `felis.toml` 中 `[archive]` 和 `[audit]` 的对应键：

| 面板字段 | 覆盖的键 | 取值范围 |
| --- | --- | --- |
| 「手动备份」：「每台服务器保留份数」 | `manual_keep` | 1–100 |
| 「手动备份」：「保留天数」 | `manual_retention` | 1–3650 天 |
| 「手动备份」：「两次备份的最短间隔（分钟）」 | `manual_cooldown` | 0–1440（0 表示不限制） |
| 「定时还原点」：「间隔（小时）」 | `scheduled_every` | 0–720（0 表示关闭） |
| 「定时还原点」：「每台服务器保留份数」 | `scheduled_keep` | 1–100 |
| 「定时还原点」：「保留天数」 | `scheduled_retention` | 1–3650 天 |
| 「存储与审计」：「已移除世界的归档保留天数」 | `retention`，适用于世界回收写入的全部归档 | 1–3650 天 |
| 「存储与审计」：「备份存储上限（GiB）」 | `max_local_bytes` | 0–1048576（0 表示不限制） |
| 「存储与审计」：「审计记录保留天数」 | `[audit] retention` | 0（永久保留），或 30–3650 天 |

- 选择「保存保留设置」后生效。felis-api 立即应用；备份 Job 在启动时读取，世界回收在下一次运行时读取。
- 延长保留天数时，现有备份与归档的过期时间一并推后至创建时间加新的天数；缩短保留天数只影响之后创建的备份，现有备份仍按原过期时间清理。
- 尚未保存策略时，卡片显示 `felis.toml` 中的数值，并按卡片单位取整。「恢复为安装时设置」丢弃已保存的数值，重新使用 `felis.toml`。
- 世界回收的提醒时间偏移 `warn_before` 只能在 `felis.toml` 中设置。
- 已保存的策略无法读取时，继续使用 `felis.toml`：felis-api 记录 `felis.toml stands`，备份 Job 和世界回收记录 `the panel's retention policy is unreadable, [archive] stands`。
- 卡片加载后策略已被他人修改时，保存返回 `409 conflict`。对应的审计动作为 `platform.archive_policy` 和 `platform.archive_policy.clear`。

备份存储达到上限时，世界回收在归档闲置世界之前先删除所有者的备份以腾出空间：从占用最多的所有者开始，按时间从旧到新删除。已移除世界的归档不在此列，保留至其保留期满。仍无足够空间时，该闲置世界予以保留。

## 恢复与导出世界 {#restore-worlds}

服务器所有者和管理员在服务器页面的「服务器 → （服务器） → 备份与恢复」中恢复、下载和删除备份，操作步骤见[管理服务器](/guide/servers#server-backups)。与运维相关的要点如下：

- 「恢复此备份」会停止服务器、断开其玩家，并用备份覆盖整个数据卷。面板先确认恢复可以进行，再停止服务器；因存储上限等原因无法恢复时，服务器保持运行。勾选「先为当前世界做安全快照（推荐）」时，先创建恢复前快照，快照成功后才执行恢复；恢复该快照即可撤销此次恢复。已损坏的备份无法恢复。
- 每份备份记录世界当时使用的服务端类型、Minecraft 版本与构建号，使用服务器镜像的服务器不记录。恢复后，服务器下次启动时安装目标服务器当前设置的服务端，因此 Minecraft 版本较高时世界将被升级且无法回退，类型不同时原有的模组或插件无法加载。两者不一致时，恢复对话框给出提示；如需保持一致，请先在目标服务器的「设置」中更换服务端。
- 恢复中途失败（如磁盘写满、超时或 Pod 被驱逐）时，世界可能部分为原有数据、部分为备份数据。此时世界根目录保留标记文件 `.felis-restore-incomplete`，服务器拒绝启动，启动失败信息说明原因。再次恢复备份即可清除该标记；确需按现状启动时，可在文件管理中删除该文件。
- 「下载备份」以 `.tar.gz` 文件提供归档，并按记录的 sha256 校验；校验不一致时下载会被截断。「导出世界」先为当前世界新建一份手动备份，再下载这份备份，运行中的服务器同样可以导出；新备份计入 `manual_keep`，并受 `manual_cooldown` 限制。
- 每位用户同一时间最多进行一个导出，全平台最多四个，每位用户每小时最多十二个；超出时返回 `429 export_busy` 及 `Retry-After`。下载准备就绪后，浏览器须在 90 秒内开始下载；未开始下载或中途离开时，本次导出结束，不产生失败告警，需要时重新导出即可。
- 恢复、备份、导出或文件修改占用世界期间，该服务器的唤醒及其他世界操作均返回 `409 maintenance_in_progress`。

::: danger 危险
未勾选安全快照的恢复会永久覆盖当前世界。没有其他备份的数据无法找回。
:::

### 删除备份 {#delete-backup}

「删除备份」会立即将备份从所有列表和恢复选项中移除，归档文件在下一次回收运行时删除。管理员可删除任意备份；普通用户只能删除自己曾拥有的世界的备份。恢复任务可能正在读取该归档时，删除返回 `409 restore_in_progress`。审计动作为 `backup.delete`，记录备份 ID、原所有者和大小。

在下一次回收运行之前，管理员可使用审计记录中的备份 ID 撤销删除：

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c \
  "UPDATE world_backups SET status = 'present', expires_at = now() + interval '30 days'
   WHERE id = '<backup id>' AND status = 'expired'"
```

::: danger 危险
世界回收写入的归档可能是已移除世界仅存的副本。回收任务删除该归档后，数据无法找回。
:::

### 已删除服务器的归档 {#archives}

服务器被删除、被放弃或因闲置被回收后，世界回收写入的归档列在面板的「归档」页，保留至 `retention` 期满（默认 90 天）。所有者可看到全部归档，其他用户只看到自己曾拥有的服务器的归档。每个归档显示原服务器、原所有者、创建时间、大小与到期时间。

- **恢复**：在「恢复到」中选择一台服务器，选择「恢复此备份」。所选服务器的当前世界被归档内容覆盖，运行中的服务器会先被停止；从未启动过的服务器无需安全快照。普通用户只能恢复到自己拥有的服务器，管理员可恢复到任意服务器。没有可选的服务器时，先新建一台。
- **彻底删除**：选择「删除备份」，规则与[删除备份](#delete-backup)相同。归档文件在下一次回收运行时删除，此后无法找回。

已损坏或已过期的归档无法恢复。

## 备份全部世界 {#backup-now}

世界只存在于其数据卷中。在扩容磁盘、将数据迁移到其他磁盘等可能丢失数据卷的操作之前，应为每台服务器创建一份最新备份。

Owner 可在「维护与备份 → 备份」→「立即备份世界」中一次备份全部用户服务器或选定的服务器：

1. 选择「全部用户服务器」，或选择「指定服务器」后勾选服务器（可按名称、所有者或标签筛选）。
2. 如需备份正在启动或停止的服务器，或不希望以不停服方式备份，开启「先停止运行中的服务器」。开启后玩家会被断开，服务器在备份后保持停止，需在确认对话框中确认。
3. 选择「开始备份」。服务器逐台备份，任务日志列出每台服务器的结果。

各服务器的处理方式如下：

| 服务器状态 | 处理 |
| --- | --- |
| 已停止 | 直接归档。从未启动过、没有数据卷的服务器跳过。 |
| 运行中 | 以不停服方式归档：复制期间暂停存档，玩家保持在线。开启「先停止运行中的服务器」时先停止再归档。 |
| 正在启动或停止 | 跳过，任务记为失败；开启「先停止运行中的服务器」时先停止再归档。 |

每份归档都是手动备份，服务器已有的手动备份达到保留上限时，最旧的一份被删除。任务的每次备份在审计日志中记为 `backup.create`，执行者为 `host-task:<任务编号>`，任务本身记为 `platform.host.backup-now`。

也可在服务器页面的「备份与恢复」中选择「立即备份」，逐台备份，并等待「最近操作」显示完成。管理员不受冷却时间和存储上限限制。

## 世界回收 {#world-cleanup}

世界回收（reaper）是每 15 分钟运行一次的 Kubernetes CronJob `felis-reaper`。它维护归档存储，归档并移除已删除或已放弃的服务器的世界，以及闲置超过 15 天的世界。世界无论位于哪个节点，都由回收任务在其所在节点上打包，再传送到归档服务 `felis-archive` 保存。

### 归档存储维护 {#store-maintenance}

每次运行：

- 删除已过期的备份，以及已删除备份的归档；
- 回读最多十个过去一周内未校验过的归档，将校验不一致的标记为已损坏；
- 删除中断归档的残留文件（超过六小时的 `*.partial` 文件），以及没有备份记录指向且时间超过 `retention` 的已完成归档。

### 移除闲置世界 {#idle-worlds}

闲置世界移除随世界回收默认启用。以 Helm 参数 `backups.enabled=false` 安装时没有归档存储，回收任务不评估任何服务器，运行摘要显示 `evaluated=0`；以 `cronjobs.reaper.enabled=false` 安装时不部署回收任务。团队模式下不移除闲置世界，只有放弃与删除请求会移除世界；回收任务无法读取运行模式时，该次运行同样保留闲置世界。

闲置世界移除的规则如下：

- 只有服务器超过 15 天无人加入时，其世界才会被移除。15 天的期限固定不变。有玩家加入或服务器被认领时，计时重新开始。
- 所有者在移除前 3 天和前 1 天（`warn_before`）通过邮件中继收到提醒邮件，发往其已验证的邮箱（见[邮件中继](/operations/monitoring#mail-relay)）。未配置中继时不发送提醒；提醒仅在实际送达后才记为已发送。没有所有者的服务器不会收到提醒，但仍会被移除。
- 系统服务器（`spec.reaperExempt=true`）永不移除。
- 仍在运行的服务器会被要求停止，留待下一次运行处理。世界先在维护锁下归档，维护锁期间服务器无法启动。归档失败或备份存储已满时，世界予以保留。
- 归档保留 `retention` 指定的时间：默认 90 天，对应面板中的「已移除世界的归档保留天数」。

::: warning 注意
闲置计时依赖游戏代理向 felis-api 报告玩家加入。加入事件未送达时，每天都有人游玩的世界也会在 15 天后满足移除条件。启用闲置世界移除前，应确认加入事件正常上报（见[指标](/operations/monitoring#metrics)），并认领或豁免需要保留的无所有者服务器。
:::

### 运行结果与失败 {#cleanup-failures}

每次运行以一行摘要结束：

```
felis reaper: evaluated=12 reaped=1 released=0 deleted=0 awaiting_offsite=0 awaiting_stop=0 warned=2 skipped=0 store_full=0 evicted=0 expired=3 expire_failed=0 verified=6 corrupt=0 verify_failed=0 swept=0 orphan_archives=0
```

`skipped`、`expire_failed`、`corrupt` 或 `verify_failed` 大于零，或清理未能完成时，Job 失败。世界数据不受影响；看门狗发送 `world reaper Job … failed` 邮件，连续 26 小时没有成功运行时还会报告 `the world reaper has not succeeded for …`。Job 会重试两次，每次重试均可安全重复执行。查看摘要上方的错误信息：

```bash
sudo k3s kubectl -n minecraft logs job/<the failed felis-reaper-… Job>
```

`awaiting_stop` 持续数日不清零，表示有程序反复启动该服务器，或有 Job 一直占用其世界。其他原因见[故障排查](/operations/troubleshooting#backup-failures)。

## 数据库备份 {#database-backups}

控制面数据库以 `felis-postgres` Deployment 运行在 k3s 中，数据位于卷 `felis-postgres-data`。它保存世界以外的全部数据：账户、Passkey、Minecraft 账号绑定、服务器归属、配额、审计日志，以及将每个世界归档映射到其所有者的索引。数据库丢失会使所有世界归档失去归属。

### 备份包的创建时机 {#bundle-schedule}

- **每日**：CronJob `felis-db-backup` 默认每天 03:00（主机时区）运行，标签为 `daily`。运行时间与保留份数可在面板中修改，见[每日备份计划](#daily-schedule)。安装器在安装结束前立即运行一次。
- **每次升级前**：Helm 升级前运行一次数据库备份 Job `felis-db-backup-pre-upgrade`，标签为 `pre-migrate`。该备份失败时升级停止，数据库保持不变。
- **按需**：在「维护与备份 → 备份」的「控制面数据库备份」卡片中选择「立即备份」，生成标签为 `manual` 的备份包。也可在主控主机上执行以下命令，生成标签为 `daily` 的备份包：

  ```bash
  sudo k3s kubectl -n felis create job felis-db-backup-$(date +%s) --from=cronjob/felis-db-backup
  sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
  ```

### 备份包内容与保留 {#bundle-contents}

备份包写入 `felis` 命名空间中的卷 `felis-backups`。每份备份包命名为 `felis-db-<UTC 时间>-<标签>.tar`，旁边有一个 `sha256sum` 格式的 `.sha256` 校验文件：

| 成员 | 内容 |
| --- | --- |
| `MANIFEST.json` | 版本、数据库架构版本、`pg_dump --version`、各成员的 sha256。 |
| `db.dump` | `felis` 数据库的 `pg_dump --format=custom` 导出。 |
| `k8s/minecraftservers.json`、`k8s/felis-factor-key` | 仅见于[异地副本](#offsite)同步生成的备份包：MinecraftServer 资源与 TOTP 密钥，供[重建](#rebuild)使用。 |

按标签分别保留：`daily` 默认 14 份（可在[每日备份计划](#daily-schedule)中修改），`pre-migrate` 10 份，`pre-restore` 5 份；`manual` 备份包全部保留，直至在面板中删除。其余备份包不包含 Kubernetes Secret 与 MinecraftServer 资源。

::: danger 危险
备份包包含账户、会话与审计记录等全部数据库内容，复制到主机之外后应妥善保管。
:::

### 检查时效 {#verify-bundle}

「维护与备份 → 备份」的「控制面数据库备份」卡片显示最新备份包的时间、标签、大小与数据库架构版本。最新每日备份包缺失或超过 26 小时时，卡片变为红色，看门狗通知所有者。查看定时任务最近的运行情况：

```bash
sudo k3s kubectl -n felis get cronjob felis-db-backup
sudo k3s kubectl -n felis get pods -l app.kubernetes.io/component=db-backup
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
```

数据库本身不可用时，见[故障排查](/operations/troubleshooting#database-unavailable)。

### 在面板中管理备份包 {#manage-bundles}

「维护与备份 → 备份」中的「本机数据库备份」列出卷 `felis-backups` 中的全部备份包，每份备份包提供以下操作：

| 操作 | 作用 |
| --- | --- |
| 「校验」 | 核对校验和与 `MANIFEST.json`，在任务日志中列出版本、数据库架构版本与各成员 |
| 「恢复」 | 以该备份包替换数据库内容，见[恢复数据库](#restore-database) |
| 「删除」 | 删除备份包及其校验文件；最新的一份备份包是最近的恢复点，不能删除 |

每项操作都以 CronJob `felis-db-backup` 的 Pod 定义运行一个一次性 Job（`felis-db-<操作>-<任务编号>`），并记入审计日志（`platform.host.db-backup`、`platform.host.db-verify`、`platform.host.db-delete`、`platform.host.db-restore`）。Job 在结束 24 小时后自动删除。以 Helm 参数 `cronjobs.dbBackup.enabled=false` 或 `backups.enabled=false` 安装时，面板不提供这些操作。

### 每日备份计划 {#daily-schedule}

「本机数据库备份」卡片底部的「每日备份计划」设置每日备份的运行时间，以及保留的 `daily` 备份包份数（1 至 365）。选择「保存计划」后：

- 运行时间写入 CronJob `felis-db-backup` 的计划，按主机时区计算，从下一次每日备份起生效。
- 保留份数写入 `felis.toml` 中 `[database]` 的 `backup_keep`。下一次每日备份完成后，较早的 `daily` 备份包按新份数清理。
- 该操作以 `platform.host.host-settings` 记入审计日志。

在面板中设置运行时间后，升级与重新运行安装器均保留该时间，Helm 参数 `cronjobs.dbBackup.schedule` 不再生效；卸载后重装时恢复为该参数的值。

### 复制到主机之外 {#copy-off-host}

卷 `felis-backups` 位于主机的 `/var/lib/rancher/k3s/storage/` 下，目录名以 `_felis_felis-backups` 结尾。在主机上列出并校验备份包：

```bash
dir="$(sudo sh -c 'ls -d /var/lib/rancher/k3s/storage/*_felis_felis-backups')"
sudo ls -l "$dir"
sudo sh -c "cd '$dir' && sha256sum -c felis-db-*.tar.sha256"
```

然后用 `scp` 或 `rsync` 将 `.tar` 与 `.sha256` 文件复制到其他机器。世界备份可在服务器页面逐个下载。持续的自动复制由[异地副本](#offsite)完成。

## 恢复数据库 {#restore-database}

数据库备份包是 `pg_dump` 的自定义格式导出，恢复时用其内容替换全部数据表。世界数据卷和归档不在备份包中，保持不变；备份包创建之后新建的服务器保留其世界数据卷，但会失去所有者记录。

::: danger 危险
备份包创建之后写入数据库的全部内容都会丢失，包括新账户、归属变更、登录会话和审计记录。恢复期间面板与 operator 停止运行：已在运行的游戏服务器不受影响，但无法登录面板，也无法启动或唤醒服务器。
:::

### 在面板中恢复 {#restore-from-panel}

1. 打开「维护与备份 → 备份」，在「本机数据库备份」中找到要恢复的备份包，先选择「校验」确认其完整。
2. 选择「恢复」，并输入备份名称确认。
3. 面板启动 Job `felis-db-restore-<任务编号>`，以 ServiceAccount `felis-db-restore` 依次执行：校验备份包；将 felis-api 与 felis-operator 缩容到 0 并等待其 Pod 退出；将当前数据库另存为标签为 `pre-restore` 的备份包（面板中显示为「恢复前快照」）；在单个事务中替换数据库内容；将 felis-api 与 felis-operator 恢复为 1 个副本。felis-api 启动时将数据库架构升级到当前版本。
4. felis-api 重启期间面板暂时无法访问。重新打开页面后，任务显示最终结果和 Job 的日志。备份包创建之后才登录的用户需要重新登录。

定时任务等其他程序仍连接数据库时，Job 每 10 秒重试一次，2 分钟后仍未断开则不做任何修改并报告失败。替换失败时事务回滚，数据库保持恢复前的内容。无论恢复是否成功，Job 结束前都会将 felis-api 与 felis-operator 恢复为 1 个副本。

要撤销一次恢复，以同样的步骤恢复该次生成的「恢复前快照」。

### 恢复未完成时 {#restore-incomplete}

任务失败时，任务日志给出原因。felis-api 或 felis-operator 未恢复运行时，在主控主机上查看 Job 日志并手动恢复副本数：

```bash
sudo k3s kubectl -n felis logs job/felis-db-restore-<任务编号>
sudo k3s kubectl -n felis scale deploy/felis-api deploy/felis-operator --replicas=1
```

Job 的 ServiceAccount 只能调整 felis-api 与 felis-operator 的副本数，并只能写入面板的任务记录；准入策略 `felis-api-jobs-felis` 只允许 felis-api 以固定参数创建上述数据库 Job。

## 异地副本 {#offsite}

异地副本将以下数据加密后复制到兼容 S3 的存储桶：

| 数据 | 桶中位置 |
| --- | --- |
| 世界归档（手动备份、不停服备份、每日恢复点、回收归档） | `worlds/` |
| 控制面数据库备份包，以及每次同步前生成的「异地复制快照」 | `db/` |
| 服务器使用的用户镜像 | `registry/` |
| 投稿上传内容（使用本机上传卷时） | `uploads/` |

同步由 `felis` 命名空间中的 CronJob `felis-offsite` 执行，默认每小时第 17 分钟运行一次，未配置存储桶时直接结束。运行时间由 Helm 参数 `cronjobs.offsite.schedule` 设置；以 `cronjobs.offsite.enabled=false` 安装时，面板不提供异地副本与重建功能。

每次同步先生成一份标签为 `offsite` 的数据库快照，再上传本机新增的备份。本机已删除或过期的世界归档在下一次同步时从桶中删除；桶中的数据库备份包按设定份数保留，最早的先删除。

### 配置存储桶 {#offsite-configure}

1. 在存储服务中创建一个专用存储桶，以及只能访问该存储桶的访问密钥。
2. 打开「维护与备份 → 异地副本」，选择「配置」（已配置时为「更换存储桶」）。
3. 填写以下各项：

   | 字段 | 说明 |
   | --- | --- |
   | 服务地址 | 存储服务的地址，例如 `https://s3.example.com`。 |
   | 存储桶 | 第 1 步创建的存储桶。 |
   | 区域 | 存储服务要求时填写。 |
   | 对象前缀 | 可选。多套安装共用一个存储桶时，每套使用不同的前缀。 |
   | 访问密钥 ID、访问密钥 | 第 1 步创建的访问密钥。两项均留空时保留当前凭据。 |
   | 存储桶保留的数据库备份数 | 默认 30 份。 |
   | 加密密钥（可选） | 留空时生成新密钥。重建或更换主机时填写原主机的密钥，见[加密密钥](#offsite-key)。 |

4. 选择「保存并检查」。设置写入 `felis.toml` 的 `[offsite]`，访问密钥与加密密钥写入 Secret `felis-offsite`；随后 Job `felis-offsite-check-key-<任务编号>` 确认存储桶可以访问，并确认加密密钥与桶中已有对象一致。

该操作以 `platform.host.offsite-configure` 记入审计日志。配置完成后，选择「立即同步」可立即开始一次同步，无需等待下一个整点。

### 同步状态 {#offsite-status}

「异地副本」卡片显示「同步正常」「需要处理」或「未配置」，以及最近成功同步与最近尝试的时间；同步失败时显示最近一次的错误。同步记录与本安装的写入标识保存在 ConfigMap `felis-offsite-status` 中。

超过 12 小时没有成功同步时，看门狗通知所有者。排查方法见[异地同步停止](/operations/troubleshooting#offsite-stopped)。

「列出存储桶内容」在任务日志中列出桶中的数据库备份包、世界归档的数量与总大小，以及用户镜像索引的各个版本。

### 加密密钥 {#offsite-key}

桶中每个对象都以本安装的加密密钥加密，存储服务只保存密文。没有该密钥就无法读取任何副本，因此首次配置后应立即在卡片的「加密密钥」中选择「显示密钥」或「复制密钥」，将其保存在主机之外。每次读取密钥都以 `platform.host.offsite-key` 记入审计日志。

存储桶记录加密其对象所用密钥的标识（对象 `felis-key-id`）。本安装的密钥与之不同时，同步不写入也不删除任何对象，卡片显示「存储桶中的对象使用的加密密钥与本机不同」，看门狗通知所有者。处理方法任选其一：

- 选择「更换存储桶」，在「加密密钥」中填写加密这些对象的原密钥，访问凭据留空，再选择「保存并检查」。
- 将异地副本改为一个空存储桶，或一个未使用的对象前缀。

本安装已用当前密钥成功同步过时，「保存并检查」拒绝更换为其他密钥，以免桶中已有的副本无法读取。「校验密钥」随时检查本安装的密钥能否读取桶中的对象。

### 写入主机与接管 {#take-over}

每个存储桶同一时间只由一套安装写入，桶中的对象 `felis-writer` 记录当前写入方的标识与主机名。由该存储桶[重建](#rebuild)的安装处于待命状态：它可以读取副本，但不写入也不删除任何对象，以免演练用的主机清理生产环境的备份。

新安装永久替代原主机后，在「异地副本」卡片中选择「接管存储桶」。本安装随即成为写入方并立即开始一次同步；原主机在下一次同步时显示「已接管此存储桶」，此后不再复制。

演练用的主机误接管了存储桶时，在原主机上再次选择「接管存储桶」即可收回。接管以 `platform.host.offsite-take-over` 记入审计日志。

### 关闭异地副本 {#offsite-disable}

「关闭异地副本」从 `felis.toml` 中删除 `[offsite]`，此后每小时的同步不再执行。存储桶中已有的副本保持不变，Secret `felis-offsite` 中的加密密钥继续保留，以便日后读取这些副本。

## 从异地副本重建 {#rebuild}

原主机损坏或丢失后，可以在一台新主机上，从异地副本恢复数据库、用户镜像、投稿上传内容、服务器与世界。

::: warning 注意
重建以异地副本中的数据库替换新安装的数据库。新安装上创建的账户随之被替换，重建完成后使用原安装的账户登录。
:::

### 重建步骤 {#rebuild-steps}

1. 按[安装与部署](/guide/deployment#install)在新主机上完成安装与[网页初始化](/guide/deployment#setup-wizard)。
2. 在「维护与备份 → 异地副本」中配置原安装的存储桶、对象前缀与访问密钥，并在「加密密钥」中填写原安装的密钥。
3. 在「从异地副本重建」卡片中按需设置：

   | 选项 | 说明 |
   | --- | --- |
   | 数据库备份（可选） | 留空时使用桶中最新的数据库备份包。可先用「列出存储桶内容」查看可用的备份包。 |
   | 完成后接管存储桶 | 新安装永久替代原主机时开启；演练时关闭，原主机继续写入存储桶。 |
   | 覆盖现有服务器 | 当前安装已有服务器时必须开启，这些服务器的数据将被替换。 |

4. 选择「开始重建」，并输入「重建」确认。

面板启动 Job `felis-offsite-rebuild-<任务编号>`，以 ServiceAccount `felis-offsite-restore` 依次执行：

1. 从存储桶取回数据库备份包。
2. 将用户镜像推送回镜像仓库；使用本机上传卷时，将投稿上传内容放回该卷。
3. 将 felis-api 与 felis-operator 缩容到 0，以备份包替换数据库，并将备份包中原安装的 TOTP 密钥写入 Secret `felis-factor-key`，再恢复为 1 个副本；felis-api 启动时将数据库架构升级到当前版本，并创建登录空间与正式大厅。
4. 按备份包中的记录重新创建用户服务器，全部处于停止状态。
5. 取回世界归档，并将每台服务器恢复到其最新备份。
6. 开启「完成后接管存储桶」时，使本安装成为存储桶的写入方。

恢复数据库期间面板暂时无法访问。重新打开页面并以原安装的账户登录后，任务显示最终结果与 Job 日志。重建进度保存在卷 `felis-backups` 中；任务失败时按日志排除原因后再次选择「开始重建」，已完成的步骤不会重复执行。未能恢复世界的服务器列在任务日志中，再次重建时重试。

### 重建后的检查 {#rebuild-checks}

- **域名**：新安装使用自己的地址。要继续使用原域名，将域名解析到新主机，并按[更换根域名](/operations/access#change-domain)修改。地址改变后，在原地址注册的 Passkey 无法使用，用户以邮箱验证码登录后重新添加。
- **TOTP 动态口令**：任务日志提示备份包不含 TOTP 密钥时，原安装绑定的验证器应用无法继续使用。相关用户改用 Passkey 或邮箱验证码登录后，在「账户」页重新绑定；所有者没有其他登录方式时，在主机上执行 `sudo felis setup-link -new-link`，用新的设置链接重新绑定。
- **Cloudflare Tunnel**：原主机通过 Tunnel 提供面板时，按[在面板中接入隧道](/operations/access#cloudflare-panel)重新连接。
- **接管存储桶**：重建时未开启「完成后接管存储桶」、且新安装将永久替代原主机时，在「异地副本」卡片中选择「接管存储桶」，见[写入主机与接管](#take-over)。
- **启动服务器**：服务器恢复后处于停止状态，确认世界完整后再启动。
