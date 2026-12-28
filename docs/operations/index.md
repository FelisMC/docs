---
title: 运维概览
description: 平台的日常检查、组件与数据路径、定时任务、平台任务的规则，以及面板与命令行操作对照表。
---

# 运维概览 {#operations}

Felis 的组件全部运行在主机上的 k3s 中，日常维护通过两个入口完成：

- **管理控制台**（`https://op.console.<根域名>`，登录页显示为「运维控制台」）：「维护与备份」用于查看状态、备份与诊断，「平台设置」用于修改配置。两者均仅平台所有者可以使用，见[面板的两个地址](/operations/access#panel-hostnames)。
- **主机命令行**：`sudo felis <命令>`，用于安装、升级、卸载与故障恢复，见[命令行参考](/reference/cli)。

## 日常检查 {#routine-tasks}

安装完成后：

- 配置[邮件服务](/guide/platform-settings#mail-relay)，并确认[告警邮件](/operations/monitoring#alerts)可以送达；
- 配置[外部心跳](/operations/monitoring#heartbeat)，以便主机整体失联时收到通知；
- 配置[异地副本](/operations/offsite)，或定期[将备份复制到主机之外](/operations/backup#copy-off-host)。

运行期间：

| 频率 | 检查内容 | 位置 |
| --- | --- | --- |
| 每天 | 平台状态、告警与剩余空间 | 仪表盘的「平台状态」；「维护与备份 → 状态」 |
| 每周 | 手动复制备份到其他机器（未配置异地副本时） | [将备份复制到主机之外](/operations/backup#copy-off-host) |
| 每月 | 可用更新 | [升级](/operations/upgrade#update) |

## 组件 {#components}

默认安装为单机部署：安装器在主机上安装 k3s，再将 Felis 的全部组件部署到 k3s 中。整体结构见[系统架构](/reference/architecture#components)。

| 组件 | 运行方式 | 作用 |
| --- | --- | --- |
| k3s | 主机上的 `k3s.service` | 运行以下全部组件 |
| felis-api | Deployment `felis-api` | 面板与 API |
| felis-operator | Deployment `felis-operator` | 启动、停止和监视游戏服务器 |
| PostgreSQL | Deployment `felis-postgres` | 平台数据库 |
| 镜像仓库 | Deployment `registry` | 保存平台镜像、Java 运行时与构建的镜像 |
| 下载缓存 | Deployment `felis-artifacts` | 缓存各服务器下载的服务端软件 |
| 游戏代理（Velocity） | Deployment `felis-velocity`；使用主控高可用时为 DaemonSet | 接收玩家连接并转发到各服务器 |
| 登录空间与大厅 | `minecraft` 命名空间中的服务器 `login` 与 `lobby` | 玩家登录与等待的场所 |
| 归档服务 | `minecraft` 命名空间中的 Deployment `felis-archive` | 保存世界备份与归档 |
| 节点磁盘采样 | DaemonSet `felis-node-io` | 提供面板中的磁盘读写延迟 |
| 主控监视 | DaemonSet `felis-controller-watch`，仅在使用主控高可用时存在 | 释放失联主控占用的存储卷 |
| 游戏服务器 | `minecraft` 命名空间 | 用户创建的服务器 |
| 构建任务 | `felis-build` 命名空间 | 构建服务器镜像 |
| Cloudflare 连接器 | Deployment `felis-cloudflared` | 仅在使用 Cloudflare Tunnel 时存在 |

未注明命名空间的组件位于 `felis` 命名空间。

### 数据路径 {#paths}

| 路径 | 内容 |
| --- | --- |
| `/var/lib/rancher/k3s` | k3s 数据、容器镜像与全部数据卷：数据库、备份、镜像仓库、上传内容与世界 |
| `/etc/rancher/k3s` | k3s 的管理员凭据 `k3s.yaml` 与镜像源设置 `registries.yaml` |
| `/usr/local/bin/felis` | 管理命令 `felis`，见[命令行参考](/reference/cli#wrapper) |

各卷的大小见[存储与磁盘](/operations/storage#disk-layout)。配置与密钥保存在 Kubernetes Secret 中，见 [Secret](/reference/configuration#secrets)。

## 定时任务 {#scheduled-tasks}

| CronJob | 命名空间 | 默认时间 | 作用 |
| --- | --- | --- | --- |
| `felis-watchdog` | `felis` | 每 5 分钟 | 健康检查、告警邮件与外部心跳，见[看门狗的检查项目](/operations/monitoring#watchdog) |
| `felis-db-backup` | `felis` | 每天 03:00 | [备份数据库](/operations/backup#database-backups) |
| `felis-build-tools` | `felis` | 每天 03:45 | 复制 Java 运行时；启用自定义容器镜像时，同时复制构建工具与漏洞库 |
| `felis-update-check` | `felis` | 每天 04:15 | 检查[组件版本](/operations/upgrade#component-versions) |
| `felis-reaper` | `minecraft` | 每 15 分钟 | [清理世界](/operations/backup#world-cleanup)与过期的备份 |
| `felis-offsite` | `felis` | 每小时第 17 分钟 | 将备份复制到[异地副本](/operations/offsite)，未配置存储桶时不执行 |

时间按主机时区计算。数据库备份的时间在面板中修改，见[修改备份时间与份数](/operations/backup#daily-schedule)；其余任务的时间通过 [Helm 参数](/reference/configuration#helm-values) `cronjobs.<任务>.schedule` 修改，其中 `<任务>` 为 `watchdog`、`buildTools`、`updateCheck`、`reaper` 或 `offsite`。

立即执行一次定时任务并查看日志：

```bash
sudo k3s kubectl -n felis create job felis-db-backup-manual-$(date +%s) --from=cronjob/felis-db-backup
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
```

## 面板重启期间 {#api-restarts}

更改访问方式等操作会重启面板，面板在数秒内不可用。升级需要数分钟，并断开全部在线玩家，见[升级步骤](/operations/upgrade#update)；重启主机会停止全部服务器。仅面板重启时：

- 运行中的服务器与已进入服务器的玩家不受影响。
- 最近 10 分钟内验证过账号的玩家可以继续进入；其他玩家看到「登录验证暂时不可用，请稍后重试。」
- 正在登录空间中登录的玩家自动重试，最长 60 秒。
- 正在等待服务器启动的玩家保留在队列中，面板恢复且服务器就绪后自动进入。
- 启动、停止服务器与 `/link` 须等待面板恢复。

面板持续 5 分钟不可用时，看门狗发送告警，处理方法见[平台服务未运行](/operations/troubleshooting#services-down)。

## 平台任务的规则 {#task-rules}

在「维护与备份」与「平台设置」中发起的主机操作称为平台任务：

- 同一时刻只运行一项。前一项完成前，面板提示「主机正在执行「<任务名称>」（开始于 <时间>），完成后方可操作。」备份全部世界等耗时较长的任务运行期间，仍可以隔离失联的节点。
- 关闭页面或断开连接不会中断任务，重新打开页面可以查看进度与结果。
- 面板重启会中断正在运行的任务。被中断的任务保留在列表中，显示为失败，并附有中断前的日志。轮换数据库密码的任务被中断时，平台在一分钟内自动完成或撤销该次轮换。
- 失败的任务可能带有标记。「更改已保存」表示新的设置或凭据已经保存，后续步骤未全部完成，详见执行日志。「状态未确认」表示任务中断或连接异常，再次执行前须核对当前状态。没有标记时，以任务说明与执行日志为准。
- 每项任务记入审计日志，动作以 `platform.host.` 或 `platform.node.` 开头。使用命令行发起的任务，执行者显示为 `command-line`。恢复数据库或从异地副本重建后，该次操作同时记入恢复后的审计日志。
- 输入的密钥与令牌不会显示在任务日志中。

以下操作会影响正在使用平台的用户，应选择空闲时间执行：

| 操作 | 影响 |
| --- | --- |
| 更改访问方式、更换域名 | 面板重启；游戏代理随之重启时断开全部玩家 |
| 更改上传存储 | 面板重启 |
| 更改游戏代理的内存 | 断开全部玩家 |
| 恢复数据库 | 面板停止，直至恢复完成 |

## 面板与命令行对照 {#operation-table}

<span id="panel-host-operations"></span>以下操作由所有者执行：

| 操作 | 面板位置 | 命令行 |
| --- | --- | --- |
| 平台状态 | 「维护与备份 → 状态」 | `felis status` |
| 告警与忽略设置 | 「维护与备份 → 状态 → 看门狗告警」 | — |
| 数据库备份、校验与恢复 | 「维护与备份 → 备份 → 本机数据库备份」 | [恢复未完成时](/operations/backup#restore-incomplete) |
| 备份全部世界 | 「维护与备份 → 备份 → 立即备份世界」 | — |
| 异地副本 | 「维护与备份 → 异地副本」 | — |
| 健康检查 | 「维护与备份 → 诊断 → 健康检查」 | `felis doctor` |
| 支持包 | 「维护与备份 → 诊断 → 支持包」 | — |
| 组件版本 | 「维护与备份 → 版本更新 → 组件版本」 | `felis update` |
| 访问方式 | 「平台设置 → 访问与安全 → 访问方式与域名」 | — |
| 根域名 | 「平台设置 → 访问与安全 → 访问方式与域名」 | `felis domain check`、`felis domain set` |
| 上传存储 | 「平台设置 → 访问与安全 → 上传存储」 | — |
| 凭据轮换 | 「平台设置 → 访问与安全 → 凭据轮换」 | [轮换凭据](/reference/configuration#rotate-credentials) |
| 游戏代理的内存 | 「平台设置 → 访问与安全 → 游戏代理」 | Helm 参数 `velocity.xmx` |
| 系统服务器补全 | 「平台设置 → 访问与安全 → 系统服务器补全」 | `felis converge` |
| 邮件服务 | 「平台设置 → 通知与保留 → 邮件服务」 | `felis.toml` 的 `[smtp]` |
| 外部心跳 | 「平台设置 → 通知与保留 → 监控心跳」 | — |
| 备份与审计保留 | 「平台设置 → 通知与保留 → 备份与审计保留」 | `felis.toml` 的 `[archive]`、`[audit]` |
| 批准与隔离节点 | 「平台设置 → 分布式」 | `felis node approve`、`felis node fence` |

### 只能在命令行执行的操作 {#command-line-only}

- [安装](/guide/deployment#install)、[升级](/operations/upgrade#update)与[卸载](/operations/uninstall#uninstall)
- 生成设置链接：`felis setup-link`，见[打开设置链接](/guide/deployment#setup-link)
- 所有者无法登录时恢复访问：`felis break-glass`，见[恢复所有者登录](/operations/owner-recovery#break-glass)
- 接入工作节点：`felis node token` 与 `felis node join`，见[接入工作节点](/guide/distributed#add-workers)
- 修改定时任务与网络策略，见 [Helm 参数](/reference/configuration#helm-values)
