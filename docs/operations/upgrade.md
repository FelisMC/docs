---
title: 升级
description: 升级 Felis 前的准备、升级命令、升级失败时的处理，以及回滚的限制。
searchWords:
  update: 更新 新版本
---

# 升级 {#upgrade}

升级 Felis 只需在主机上重新运行安装命令。世界、账户与设置均会保留。

::: warning 升级后通常无法退回旧版本
新版本更改数据库结构后，旧版本无法再使用该数据库。升级前请备份全部世界，并确认[异地副本](/operations/offsite)或主机快照可用。
:::

## 升级步骤 {#update}

1. **选择时间。** 升级会断开所有在线玩家，面板在数分钟内不可用。运行中的服务器不会停止，玩家随后可以重新加入。已设置[维护窗口](#update-window)时，安装命令在窗口开始前不执行升级。
2. **备份全部世界。** 打开「维护与备份 → 备份 → 立即备份世界」，选择「全部用户服务器」，选择「开始备份」。平台数据库在升级时自动备份。
3. **记录当前版本。** 在主机上执行：

   ```bash
   sudo felis version
   ```

   第一行为 `felis vX.Y.Z` 时，安装的是发布版本；为 `felis dev-…` 时，安装的是开发快照。
4. **运行安装命令。** 使用与安装时相同的通道：

   ::: code-group

   ```bash [开发快照]
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
   ```

   ```bash [最新发布版本]
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash
   ```

   ```bash [指定发布版本]
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --version vX.Y.Z
   ```

   :::

5. **确认结果。** 安装器显示 `felis-api is Ready.` 后，执行以下命令，确认全部组件就绪且版本已更新：

   ```bash
   sudo felis status
   sudo felis version
   ```

6. **升级工作节点**（仅多机部署）。安装器列出需要升级的工作节点与命令，在每台工作节点上运行该命令，见[升级 k3s](#k3s)。

从 v0.1.0 或更早的开发快照升级后，所有者与管理员的 Minecraft 关联可能显示为「未在游戏内确认」，因为当时的记录中没有游戏内绑定码。确认之前，该角色在游戏内不具有管理员权限，也不能批准管理员登录。使用该角色在游戏中执行 `/link`，并在[「账户」页面](/guide/account#link-existing)输入绑定码，每个账户只需确认一次。

从 v0.1.0 升级且配置了多个认证源时，角色名以某个已配置的前缀加下划线开头的第三方玩家，在升级后首次加入时名称会添加前缀。未启用身份转发的服务器按名称识别玩家，此类玩家的背包、管理员权限与白名单条目不会随新名称转移。

使用自签名证书时，从 v0.1.0 或更早的开发快照升级后，Felis 会签发一份包含 IP 地址的新证书，浏览器须再次确认，见[自签名证书](/operations/access#tls)。

### 维护窗口 {#update-window}

所有者可以在「维护与备份 → 版本更新 → 维护窗口（可选）」中设置开始与结束时间：

- 窗口开始前，在主控上运行的安装命令停止，不做任何更改。
- 窗口开始后不再限制，窗口结束后同样可以升级。
- 安装命令用于[加入新主控](/guide/distributed#controller-ha-install)时同样受维护窗口限制。
- 面板的后端服务停止时，不检查维护窗口。安装命令启动了停止的 k3s 时，最多等待面板一分钟，仍无响应时显示警告并继续。

须在窗口开始前升级时，在安装命令的 `sudo` 之后加入 `FELIS_IGNORE_MAINTENANCE_WINDOW=1`。以开发快照为例：

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo FELIS_IGNORE_MAINTENANCE_WINDOW=1 bash -s -- --dev
```

## 升级失败时 {#failed-update}

重新运行同一条安装命令是安全的，安装器会从中断处继续。仍然失败时，按提示处理：

| 现象 | 原因 | 处理方法 |
| --- | --- | --- |
| `the maintenance window … has not opened yet` | 面板中设置的维护窗口尚未开始，主机未作任何更改。提示中的时间为 UTC，面板按浏览器所在时区显示 | 等待窗口开始，或按[维护窗口](#update-window)中的命令升级 |
| `an older version cannot use the database of a newer one` | 安装命令对应的发布版本早于已安装的版本，例如在开发快照上执行了发布版本的命令。Felis 未作任何更改 | 使用与安装时相同的通道重新运行 |
| `api.github.com did not tell whether … is newer` | 已安装开发快照，而主机无法从 api.github.com 取得两个版本的先后顺序。Felis 未作任何更改 | 恢复对 api.github.com 的访问后重新运行，或附加 `--dev` 运行。确认该发布版本较新时，在 `sudo` 之后加入 `FELIS_SKIP_VERSION_CHECK=1` |
| `PostgreSQL was down when this upgrade began` 的警告 | 升级开始时数据库没有运行，等待约 3 分钟后仍无响应，因此没有创建升级前的数据库备份 | 无需处理。升级后确认数据库恢复正常，并[立即备份](/operations/backup#bundle-schedule) |
| `pre-upgrade hooks failed` | 升级前的数据库备份失败，或该步骤所需的镜像未能下载。数据库与平台组件仍为原版本并继续运行，k3s 可能已经升级 | 安装器列出下载失败的镜像时，恢复网络访问后重新运行；其他情况见[数据库备份过期](/operations/troubleshooting#database-backup-overdue) |
| `felis-api did not become Ready in time` | 面板未能在 20 分钟内启动 | 先处理安装器在上方列出的问题。没有列出时，镜像可能仍在下载，数分钟后重新运行安装命令。仍未启动时，执行 `sudo felis status` 与 `sudo felis logs` 查看原因，见[平台服务未运行](/operations/troubleshooting#services-down) |
| `felis-api` 停留在 `Init:` 状态 | 数据库结构更新失败 | 执行 `sudo k3s kubectl -n felis logs deploy/felis-api -c migrate`，见[数据库不可用](/operations/troubleshooting#database-unavailable) |
| `some images could not be downloaded`、`ErrImagePull` 或 `ImagePullBackOff` | 无法从 `ghcr.io` 或 `docker.io` 下载镜像 | 恢复主机的网络访问，见[端口与防火墙](/guide/requirements#network)，或[通过代理安装](/guide/deployment#proxy) |
| `Upgrade it, or remove it` | 主机上的 Helm 版本低于 3.14 | 升级或移除该 Helm，再重新运行 |
| k3s 相差超过一个小版本的警告 | k3s 只能逐个小版本升级 | 见[升级 k3s](#k3s) |

安装器的其他提示见[安装器停止](/operations/troubleshooting#installer-stops)。

## 回滚 {#rollback}

仅当新版本没有更改数据库结构时，才能退回旧版本：

1. 查看历史修订，记下升级前的修订号：

   ```bash
   sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm history felis -n felis
   ```

2. 回滚：

   ```bash
   sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm rollback felis <修订号> -n felis
   ```

3. 执行 `sudo felis status`，确认面板已启动。

日志显示 `database schema is newer than this felis build` 时，说明数据库结构已更新，不能退回该版本。重新运行安装命令，恢复到更新数据库的版本或更高版本。

在面板中恢复升级前的数据库备份同样不能退回旧版本：新版本启动时会再次更新数据库结构。

回滚不影响世界与面板中保存的设置。访问方式与每日备份的时间由面板在启动后自动恢复为所保存的设置，通常在一分钟内完成。退回早期修订后，建议在「平台设置 → 访问与安全」中[轮换凭据](/reference/configuration#rotate-credentials)。

退回的版本早于具有该功能的版本时，访问方式与每日备份的时间保持为所退回修订的设置，面板证书同样恢复为当时的证书。每日备份的时间与份数须在面板中重新保存。面板无法打开时，执行以下命令开放直接访问，再在面板中重新应用访问方式：

```bash
sudo k3s kubectl -n felis patch svc felis-api --type merge -p \
  '{"spec":{"type":"NodePort","externalTrafficPolicy":"Local","ports":[{"name":"https","port":443,"targetPort":"https","nodePort":30443}]}}'
```

## 查看可用版本 {#component-versions}

「维护与备份 → 版本更新」中的「组件版本」显示当前版本与可用更新。Felis 每天检查一次，不会自动升级。显示「检查已逾期」时，可以立即检查：

```bash
sudo k3s kubectl -n felis create job felis-update-check-$(date +%s) --from=cronjob/felis-update-check
```

## 升级 k3s {#k3s}

安装命令会同时升级所在主控的 k3s，无需单独操作。使用[主控高可用](/guide/distributed#controller-ha)时，在每台主控上依次运行安装命令。

| 已安装的 k3s | 安装器的处理 |
| --- | --- |
| 低于 Felis 要求的版本，相差一个小版本以内 | 自动升级。运行中的服务器不受影响 |
| 低于 Felis 要求的版本，相差超过一个小版本 | 保持现有版本并显示警告。按 [k3s 文档](https://docs.k3s.io/upgrades/manual)逐个小版本升级，再重新运行安装命令 |
| 等于或高于 Felis 要求的版本 | 保持现有版本 |

工作节点上的 k3s 须单独升级。主控升级完成后，在每台工作节点上运行安装器显示的命令。开发快照的命令为：

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --worker --dev
```

节点上运行的服务器不会停止。节点的 k3s 缺失或损坏时，该命令重新安装 Felis 要求的版本；主控的 k3s 低于该版本时，随后须升级主控。查看各节点的版本：

```bash
sudo k3s kubectl get nodes -o wide
```

## PostgreSQL 大版本 {#postgresql-major}

新版本更换 PostgreSQL 大版本时，数据自动迁移，只需照常运行安装命令。迁移期间面板不可用，磁盘须有约为数据库两倍大小的可用空间。

查看迁移进度：

```bash
sudo k3s kubectl -n felis logs deploy/felis-postgres -c upgrade-dump
sudo k3s kubectl -n felis logs deploy/felis-postgres -c upgrade-restore
```

迁移失败时原数据保持不变，排除原因（通常为空间不足）后自动重试。

迁移完成后，旧数据保留在原位置。确认平台运行正常后，删除旧数据以释放空间：

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- sh -c 'ls -d /var/lib/postgresql/data/pgdata-*'
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- rm -rf /var/lib/postgresql/data/<上一条命令列出的目录>
```

数据库不能退回旧的大版本。日志显示 `database files are incompatible with server`，或 Helm 提示 `PostgreSQL cannot move to an older major version` 时，重新运行安装命令。

## 参考 {#upgrade-reference}

### 升级期间的重启 {#restarts}

| 组件 | 升级时的行为 |
| --- | --- |
| 面板 | 停止后更新数据库结构，再启动新版本。升级前已打开的页面提示面板已更新，刷新后继续使用 |
| 游戏代理 | 重新启动，断开全部玩家 |
| 登录空间 | 重新启动 |
| 大厅与用户的服务器 | 继续运行，下次启动时使用新版本的平台组件 |
| 数据库与镜像仓库 | 仅在新版本更换其镜像时重新启动 |
| Cloudflare 连接器 | 新版本更换其镜像时，在面板启动约一分钟后更新：新连接器连上 Cloudflare 后，旧连接器才停止，面板保持可访问 |

### 开发快照 {#dev-channel}

`--dev` 始终安装最新的开发快照，安装器不能指定某一个快照。需要安装指定的快照时，先通过 `helm history` 查看其 chart 版本（格式为 `0.0.0-main.<UTC 时间>`），再执行：

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  -n felis --reset-then-reuse-values --version 0.0.0-main.<UTC 时间>
```

提示集群中的 `MinecraftServer` CRD 较旧时，Helm 没有作任何更改。先执行提示中的 `helm show crds …` 命令，再重新执行以上命令。主机上的 Helm 为 4.x 版本时，须在 `helm upgrade` 之后附加 `--server-side=false`。

使用开发快照的平台不附加 `--dev` 运行安装命令时，仅当最新的发布版本比已安装的快照新，才会安装该发布版本；否则安装器停止运行，Felis 保持不变。

### 安装器执行的步骤 {#upgrade-steps}

1. 按需升级 k3s。
2. 下载目标版本，并核对其完整性。
3. 备份平台数据库（标签 `pre-migrate`，保留最近 10 份）。失败时停止升级。通过 Helm 参数停用了数据库每日备份时，以及启用该备份的那一次升级，不创建此备份，升级前须准备主机快照。
4. 更新各组件。沿用面板中的设置与此前设置的 Helm 参数。
5. 更新数据库结构，启动面板，最长等待 20 分钟。
6. 将服务器所需的 Java 运行时复制到镜像仓库。最近 24 小时内没有完成过每日备份时，创建一份数据库备份。

安装器不检查剩余磁盘空间。
