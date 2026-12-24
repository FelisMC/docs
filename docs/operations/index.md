---
title: 运维概览
description: Felis 集群中运行的组件、定时任务、日常运维任务，以及在面板和命令行中执行运维操作的方式。
---

# 运维概览 {#operations}

本页面向负责 Felis 主机的运维人员，说明集群中运行哪些组件、数据存放在何处、需要定期执行哪些任务，以及哪些操作可在面板中完成、哪些须在命令行执行。安装步骤见[安装与部署](/guide/deployment#install)，主机规格见[环境要求](/guide/requirements#sizing)。

## 组件 {#components}

默认安装为单节点：安装器在主机上安装 k3s，再以 Helm 将 Felis 的全部组件部署到集群中。多机部署见[多机部署](/guide/distributed#overview)，整体架构见[系统架构](/reference/architecture#components)。

| 组件 | 运行方式 | 作用 |
| --- | --- | --- |
| k3s | 主机上的 `k3s.service` | 承载下列全部组件的 Kubernetes 集群 |
| felis-api | `felis` 命名空间中的 Deployment `felis-api` | Web 面板、公开 API，以及游戏插件使用的内部 API |
| felis-operator | Deployment `felis-operator` | 启动、停止和监视游戏服务器（MinecraftServer 资源） |
| PostgreSQL | Deployment `felis-postgres` | 控制面数据库，数据位于卷 `felis-postgres-data` |
| 镜像仓库 | Deployment `registry` | 集群内镜像仓库，保存平台镜像、游戏镜像和用户构建的镜像 |
| 游戏代理（Velocity） | Deployment `felis-velocity` | 在节点的游戏端口接收玩家连接并转发到各服务器 |
| 登录空间与大厅 | `minecraft` 命名空间中的 MinecraftServer `login`（Limbo）和 `lobby`（Paper） | 玩家进服后的登录空间和正式大厅 |
| 归档服务 | `minecraft` 命名空间中的 Deployment `felis-archive` | 保存世界备份与回收归档 |
| 节点磁盘采样 | 每个节点上的 DaemonSet `felis-node-io` | 向 felis-api 提供各节点的磁盘读写计数，面板据此显示磁盘读写延迟 |
| 游戏服务器 | `minecraft` 命名空间中的 MinecraftServer | 用户创建的服务器 |
| 构建任务 | `felis-build` 命名空间中的 Job | 根据投稿构建服务器镜像 |
| Cloudflare 连接器 | Deployment `felis-cloudflared` | 仅在访问方式为 Cloudflare Tunnel 时存在 |

主机上的主要数据位置如下。各卷的大小和增长情况见[存储与磁盘](/operations/storage#disk-layout)，各卷的内容见[数据卷](/reference/configuration#volumes)。

| 路径 | 内容 |
| --- | --- |
| `/var/lib/rancher/k3s` | k3s 数据、容器镜像，以及全部持久卷（`storage/`）：数据库、数据库备份包、镜像仓库、上传内容、世界与世界归档 |
| `/etc/rancher/k3s` | k3s 的管理员 kubeconfig `k3s.yaml` 与镜像源设置 `registries.yaml` |
| `/usr/local/bin/felis` | 管理员命令 `felis`，见[命令行参考](/reference/cli#wrapper) |

平台配置与密钥保存在 Kubernetes Secret 中，见[Secret](/reference/configuration#secrets)。管理员 kubeconfig 仅 root 可读，在主机上使用 `sudo k3s kubectl` 执行 kubectl 命令。

## 定时任务 {#scheduled-tasks}

除上表中的常驻组件外，chart 还创建以下 CronJob。运行时间按主机时区计算，可通过 Helm 参数 `cronjobs.<任务>.schedule` 修改，见[Helm 参数](/reference/configuration#helm-values)；数据库每日备份的时间也可在面板中修改，见[每日备份计划](/operations/backup#daily-schedule)。

| CronJob | 命名空间 | 默认运行时间 | 作用 |
| --- | --- | --- | --- |
| `felis-watchdog` | `felis` | 每 5 分钟 | 健康检查、告警邮件和外部心跳，见[看门狗](/operations/monitoring#watchdog) |
| `felis-db-backup` | `felis` | 每天 03:00 | 创建数据库备份包，见[数据库备份](/operations/backup#database-backups) |
| `felis-update-check` | `felis` | 每天 04:15 | 记录组件版本检查结果，见[组件版本](/operations/upgrade#component-versions) |
| `felis-build-tools` | `felis` | 每天 03:45 | 将服务器所需的 Java 运行时复制到集群内镜像仓库；启用[自定义容器镜像](/guide/administration#runtime-mode)时还复制 BuildKit、Trivy 及其漏洞库，开启该功能时立即复制一次 |
| `felis-reaper` | `minecraft` | 每 15 分钟 | 删除过期的世界备份，归档并删除闲置的世界，见[世界清理](/operations/backup#world-cleanup) |

安装器在安装结束前立即运行一次 `felis-build-tools`、`felis-db-backup` 与 `felis-update-check`。升级前，chart 另外运行一次数据库备份（标签为 `pre-migrate`），备份失败时升级停止。

查看组件与定时任务的状态：

```bash
sudo felis status
sudo k3s kubectl -n minecraft get pods,cronjobs
```

手动运行一次定时任务，并查看其日志：

```bash
sudo k3s kubectl -n felis create job felis-db-backup-manual-$(date +%s) --from=cronjob/felis-db-backup
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
```

### 控制面重启期间 {#api-restarts}

felis-api 以单副本运行，更新策略为 Recreate：旧 Pod 停止后才启动新 Pod。升级、节点重启或 Pod 崩溃时，API 在新 Pod 就绪前不可用，通常持续数秒。在此期间：

- 已在服务器中的玩家不受影响，游戏服务器继续运行。
- 离开登录空间或通过服务器地址进服的玩家，若 felis-api 在最近 10 分钟内确认过其账号关联，则允许进入；其他玩家会收到登录验证暂时不可用的提示。
- 登录空间对新登录最多重试 60 秒，并提示玩家正在重试，因此较短的重启只会延迟登录。
- 唤醒、停止服务器、`/link` 和面板操作等待 API 恢复。
- 若游戏代理在此期间重启，它按缓存的服务器列表路由，直到每 15 秒一次的列表刷新成功。

API 中断较久时，代理日志依次出现 `server list refresh failed ... keeping current registrations` 和 `still failing: ...`，恢复后出现 `server list refresh recovered after ...`。看门狗在 `deployment/felis-api` 持续不可用 5 分钟后发送告警。

## 日常运维 {#routine-tasks}

| 任务 | 频率 | 位置 |
| --- | --- | --- |
| 查看平台状态、未解除的告警和磁盘占用 | 每天 | 仪表盘的「平台状态」栏；「维护与备份 → 状态」 |
| 确认告警邮件可以送达：已配置邮件中继，且所有者邮箱已验证 | 安装后一次，之后在变更邮件设置时 | [告警邮件](/operations/monitoring#alerts)、[邮件中继](/operations/monitoring#mail-relay) |
| 配置外部心跳，以便主机整体失联时收到通知 | 安装后一次 | [外部心跳](/operations/monitoring#heartbeat) |
| 将数据库备份包复制到主机之外 | 每周 | [数据库备份](/operations/backup#database-backups) |
| 查看可用更新并升级 | 每月或随发布版 | [升级](/operations/upgrade#update) |
| 在审计记录超过保留期前导出 | 按保留期 | [导出审计日志](/operations/monitoring#audit-export) |

## 在面板中执行的操作 {#panel-host-operations}

所有者可在管理控制台的「维护与备份」（`/admin/updates`）和「平台设置」（`/admin/platform`）中执行以下操作。felis-api 以非特权身份运行，只通过其 ServiceAccount 获准的 Kubernetes 权限修改集群。

### 任务规则 {#task-rules}

- 同一时刻只运行一项平台任务。前一项完成前，新的请求返回 `409 node_operation_busy`，面板提示「主机正在执行其他任务，完成后方可操作。」
- 平台任务只接受固定的操作清单，并校验每项参数，不提供通用的命令执行。
- 每项任务都以 `platform.host.*` 记入审计日志；节点操作记为 `platform.node.*`。
- 部分任务也可在主控主机上用 `sudo felis` 发起，以主机的 root 权限为准，审计记录的执行者为 `command-line`，见[命令行参考](/reference/cli#wrapper)。
- 在面板中输入的密钥和令牌（存储桶密钥、Cloudflare Tunnel 令牌）只写入对应的 Secret，不会出现在任务日志或 API 响应中。
- 每项任务的阶段、日志和结果在面板中持续可查，面板连接中断不会终止任务。

### 操作对照表 {#operation-table}

| 操作 | 面板位置 | 命令行 |
| --- | --- | --- |
| 集群状态：节点、内存、控制面组件与游戏代理 | 「维护与备份 → 状态」 | `felis status` |
| 查看看门狗告警，暂停告警邮件或忽略单项告警 | 「维护与备份 → 状态」→「看门狗告警」 | 见[看门狗](/operations/monitoring#watchdog) |
| 立即备份数据库 | 「维护与备份 → 备份」→「控制面数据库备份」→「立即备份」 | 见[数据库备份](/operations/backup#bundle-schedule) |
| 校验、恢复与删除数据库备份包 | 「维护与备份 → 备份」→「本机数据库备份」 | 见[在面板中管理备份包](/operations/backup#manage-bundles) |
| 数据库每日备份的时间与保留份数 | 「维护与备份 → 备份」→「本机数据库备份」→「每日备份计划」 | Helm 参数 `cronjobs.dbBackup.schedule` |
| 备份全部或选定的世界 | 「维护与备份 → 备份」→「立即备份世界」 | 见[备份全部世界](/operations/backup#backup-now) |
| 健康检查 | 「维护与备份 → 诊断」→「健康检查」 | `felis doctor` |
| 生成支持包 | 「维护与备份 → 诊断」→「支持包」 | — |
| 导出审计日志 | 「维护与备份 → 备份」→「导出审计日志」 | — |
| 查看组件版本 | 「维护与备份 → 版本更新」→「组件版本」 | `felis update` |
| 访问方式：直接访问、自有反向代理、Cloudflare Tunnel | 「平台设置 → 访问与安全」→「访问方式与域名」→「应用访问方式」 | — |
| 检查和更换根域名 | 「平台设置 → 访问与安全」→「访问方式与域名」→「根域名」：「检查当前域名」「更换域名」 | `felis domain check`、`felis domain set` |
| 上传存储：上传卷或兼容 S3 的存储桶 | 「平台设置 → 访问与安全」→「上传存储」→「应用存储设置」 | — |
| 轮换系统生成的令牌、转发密钥与数据库密码 | 「平台设置 → 访问与安全」→「凭据轮换」 | 见[轮换凭据](/reference/configuration#rotate-credentials) |
| 游戏代理的内存上限 | 「平台设置 → 访问与安全」→「游戏代理」 | Helm 参数 `velocity.xmx` |
| 系统服务器补全 | 「平台设置 → 访问与安全」→「系统服务器补全」→「执行补全」 | `felis converge` |
| 邮件中继 | 「平台设置 → 通知与保留」→「邮件服务」 | `felis.toml` 中的 `[smtp]` |
| 外部心跳地址 | 「平台设置 → 通知与保留」→「监控心跳」 | — |
| 备份与审计保留 | 「平台设置 → 通知与保留」→「备份与审计保留」 | `felis.toml` 中的 `[archive]`、`[audit]` |
| 批准与隔离工作节点 | 「平台设置 → 分布式」→「节点」 | `felis node approve`、`felis node fence` |
| 服务器的转发方式 | 服务器页面的「设置」→「转发方式」→「更改转发方式」 | 见[转发方式](/guide/servers#forwarding-mode) |

::: warning 注意
更改访问方式、更换域名和上传存储都会重启面板；更改游戏代理的内存上限会重启代理并断开所有玩家；恢复数据库会停止面板与 operator 直至恢复完成。执行前阅读对应页面的说明，例如[更换根域名](/operations/access#change-domain)与[恢复数据库](/operations/backup#restore-database)。
:::

仪表盘向所有者显示一行「平台状态」：未解除的告警、最新数据库备份和剩余空间最少的磁盘，并链接到对应的标签页。

## 仅在命令行执行的操作 {#command-line-only}

以下操作不在面板中提供：

- **安装与升级**：首次安装、重新运行安装命令，以及升级到新版本，见[升级](/operations/upgrade#update)。
- **Helm 参数**：存储容量、数据库每日备份以外的定时任务与网络策略，见[Helm 参数](/reference/configuration#helm-values)。
- **`felis setup-link`**：生成创建首位所有者的设置链接。在此之前无人能够登录面板。
- **`felis break-glass`**：在没有所有者能够登录时恢复访问，因此不依赖面板，见[应急访问](/operations/access#break-glass)。
- **工作节点的接入**：在控制节点上生成接入令牌，在工作节点上执行 `felis node join`，见[接入工作节点](/guide/distributed#add-workers)。
- **卸载**，见[卸载与重装](/operations/uninstall#uninstall)。

各命令的完整用法见[命令行参考](/reference/cli#wrapper)。
