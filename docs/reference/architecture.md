---
title: 系统架构
description: Felis 的组件构成、单机与多机部署布局、网络隔离，以及面板请求、玩家进服、平台任务和镜像构建的处理流程。
---

# 系统架构 {#architecture}

本页说明 Felis 由哪些组件构成、它们在单机和多机部署中的分布、组件之间的网络隔离，以及主要请求在组件之间的流转方式。面向需要理解系统整体结构的运维人员和开发者。各组件的日常运维见[运维概览](/operations/)。

## 组件 {#components}

Felis 运行在 k3s 上，由 Helm chart `felis` 部署。控制面镜像中的 `felis` 二进制包含 API、operator、命令行工具和内嵌的 Web 面板，以子命令区分角色，例如 `felis api`、`felis operator`、`felis reaper`。主机上的 `felis` 命令是管理员命令，在 felis-api 的 Pod 中执行同名子命令，见[命令行参考](/reference/cli#wrapper)。平台使用三个命名空间：`felis`（控制面）、`minecraft`（游戏服务器与系统服）和 `felis-build`（镜像构建任务）。

| 组件 | 运行形式 | 作用 |
| --- | --- | --- |
| felis-api | `felis` 命名空间中的 Deployment `felis-api`，单副本 | 提供内部接口、外部接口和 Web 面板；读写 PostgreSQL；创建备份、恢复、文件和构建任务；执行面板中的平台任务。见 [API 参考](/reference/api) |
| felis-operator | Deployment `felis-operator` | 协调每台服务器的 `MinecraftServer` 自定义资源，创建并维护其 Pod、Service 和世界卷，并判断服务器是否就绪（通常通过 RCON） |
| PostgreSQL | Deployment `felis-postgres`，数据位于卷 `felis-postgres-data` | 保存账户、服务器归属、配额、审计日志和备份索引 |
| 镜像仓库 | Deployment `registry`，带访问控制边车 `gate` | 存放构建产出的镜像，以及构建工具与 Java 运行时的镜像副本 |
| 下载缓存 | Deployment `felis-artifacts`，数据位于卷 `felis-artifacts` | 缓存各服务器下载的服务端软件 |
| 归档服务 | `minecraft` 命名空间中的 Deployment `felis-archive`，数据位于卷 `felis-backups` | 保存世界备份与回收归档 |
| 节点磁盘采样 | DaemonSet `felis-node-io`，每个节点一个 Pod，不持有任何凭据 | 读取所在节点的 `/proc/diskstats`，向 felis-api 提供磁盘读写计数，面板据此计算磁盘读写延迟 |
| 主控监视 | DaemonSet `felis-controller-watch`，每台主控一个 Pod，仅在使用[主控高可用](/guide/distributed#controller-ha)时存在 | 主控断电后释放其占用的存储卷，使数据库等组件在其他主控上启动 |
| 游戏代理 | Deployment `felis-velocity`（Velocity + Felis 代理插件），通过 hostPort 在控制节点上监听游戏端口；使用[主控高可用](/guide/distributed#controller-ha)时为 DaemonSet，每台主控各运行一个 | 接受玩家连接，验证身份，按域名和玩家进入策略路由，唤醒休眠服务器 |
| 登录空间 | `minecraft` 命名空间中的系统服 `login`（Limbo + Felis 登录插件） | 为尚未绑定面板账户的玩家完成游戏内登录。见[登录空间镜像](/reference/limbo) |
| 正式大厅 | 系统服 `lobby`（Paper + Felis 大厅插件 + LuckPerms） | 玩家认证后的中转区，提供服务器菜单。见[大厅镜像](/reference/lobby) |
| 游戏服务器 | `minecraft` 命名空间中的 Pod 与世界卷，每台服务器一个 `MinecraftServer` 资源 | 运行用户的 Minecraft 服务器：使用白名单镜像，或在 Java 运行时镜像上运行安装到世界卷中的服务端软件 |
| 程序 | `minecraft` 命名空间中的 Pod 与存储卷，同样使用 `MinecraftServer` 资源，以 `spec.program` 区分 | 运行管理员指定的任意镜像与命令，默认以容器内的 root 身份运行，见[程序](/guide/programs) |
| 镜像构建 | `felis-build` 命名空间中的 Job | 使用 BuildKit 构建投稿的整合包镜像，使用 Trivy 扫描 |
| Cloudflare 连接器 | Deployment `felis-cloudflared`，仅在访问方式为 Cloudflare Tunnel 时存在 | 将面板经 Cloudflare Tunnel 暴露到公网 |
| 定时任务 | CronJob `felis-watchdog`、`felis-db-backup`、`felis-offsite`、`felis-update-check`、`felis-build-tools`、`felis-reaper` | 健康检查与告警、数据库备份、异地副本、版本检查、构建工具镜像同步、世界清理。见[定时任务](/operations/#scheduled-tasks) |

## 单机部署 {#single-node}

默认安装把全部组件放在一台主机上：

```text
玩家 ──TCP 25565──▶ felis-velocity（hostPort，felis 命名空间）
                     │  ├─▶ 登录空间 login ─┐
                     │  ├─▶ 正式大厅 lobby  ├─ minecraft 命名空间
                     │  └─▶ 游戏服务器 ─────┘
                     └─▶ felis-api 内部接口（ClusterIP felis-api-internal:8081）

浏览器 ──HTTPS──▶ 访问方式（直连 / 自有反向代理 / Cloudflare Tunnel）
                     └─▶ felis-api 外部接口与面板（NodePort，默认 30443）
                            ├─▶ PostgreSQL（felis-postgres）
                            └─▶ Kubernetes API ─▶ felis-operator ─▶ 游戏服务器 Pod
```

- **游戏入口**：游戏代理以 hostPort 在节点上监听游戏端口 25565，经集群网络连接各游戏服务器，通过 `felis-api-internal:8081` 访问内部接口。
- **面板入口**：外部接口与面板通过 NodePort 提供，默认端口 `30443`。访问方式决定它如何暴露到公网，见[访问与域名](/operations/access#access-methods)。
- **存储**：全部数据保存在节点 local-path 存储上的卷中：PostgreSQL 使用 `felis-postgres-data`，世界备份与数据库备份包使用 `felis-backups`，每台服务器的世界使用各自的卷。磁盘布局见[存储与磁盘](/operations/storage#disk-layout)。
- **网络隔离**：网络策略限制各组件之间以及游戏服务器对外的连接，见[网络隔离](#network-isolation)。

## 多机部署 {#multi-node}

多机部署属于实验性功能。控制节点运行 k3s server 和 Felis 的全部控制面组件，包括游戏代理、归档服务、登录空间与正式大厅；工作节点只运行 k3s agent、游戏 Pod 和控制面创建的维护任务。所有节点须与控制节点使用相同的 CPU 架构和 k3s 版本，节点之间通过 k3s 的 VXLAN 网络通信。

- **世界存放**：世界是所在节点 local-path 存储上的 ReadWriteOnce 卷。在节点之间移动世界需要先停服，再通过归档服务执行迁移。
- **故障切换**：工作节点失联时，所有者可以把该节点上的世界按各服务器最新的完好备份恢复到其他节点，可以手动执行，也可以开启自动故障切换。运行在工作节点上的服务器按设定间隔生成不停服副本，以减少切换时丢失的进度。
- **控制面可用性**：默认只有一台控制节点，它是控制面和公共入口的单点；重启期间控制操作暂停，该节点上的世界也无法故障切换。需要消除单点时，在新安装时部署[主控高可用](/guide/distributed#controller-ha)。

部署步骤见[多机部署](/guide/distributed#overview)，当前限制见[已知限制](/reference/limitations#multi-node)。

## 网络隔离 {#network-isolation}

chart 默认启用网络策略（Helm 参数 `networkPolicies.enabled`），各命名空间的连接按以下规则限制。

`minecraft` 命名空间：

- **入站**：默认拒绝全部入站连接。游戏服务器的游戏端口 25565 只接受游戏代理与程序的连接，其中登录空间、大厅与受保护的服务器不接受程序的连接（`felis-allow-game-from-programs`，由 felis-api 维护）；RCON 端口 25575 只接受 felis-api 与 felis-operator 的连接。程序接受其他程序的连接，开启「允许游戏服务器连接此程序」后也接受游戏服务器的连接。
- **游戏服务器出站**（`felis-server-egress`）：只允许访问集群 DNS、下载缓存的端口 8090、对服务器开放的程序和公网。公网规则中，私有、回环、链路本地、组播与保留地址段始终被排除；安装器另外把主机与各节点自身的全部地址写入 `networkPolicies.serverEgressDenyCIDRs`，公网地址也一并排除。加入新节点后，在控制节点上重新运行安装命令以更新该列表，手动添加的地址段予以保留。
- **程序出站**（`felis-program-egress`）：允许访问公网、局域网与主机，以及集群中的游戏服务器、其他程序、游戏代理与面板。集群的 Pod 与 Service 网段（`networkPolicies.clusterCIDRs`）中的其余地址与云服务商的实例元数据地址始终被排除。
- **登录空间**（`felis-login-to-internal-api`）：游戏服务器中只有登录空间可以访问 felis-api 的内部接口 8081。

`felis` 命名空间：

- **游戏代理**（`felis-velocity-ingress`）：游戏端口对所有来源开放。隧道端口 25566 只接受程序的连接，用于接收 frp 客户端转发的玩家，并通过 PROXY protocol 取得玩家的真实 IP。
- **PostgreSQL**：只接受 felis-api、数据库备份、异地副本、版本检查、看门狗、构建工具同步与世界清理任务，以及世界备份任务的连接。
- **镜像仓库**：只接受 `felis-build` 命名空间、felis-api、构建工具同步任务与异地副本任务的连接；多机部署中工作节点的地址通过 `networkPolicies.registryNodeCIDRs` 放行。
- **felis-api**：外部接口对所有来源开放，内部接口 8081 只接受控制面组件、游戏代理、构建任务、登录空间和世界维护任务的连接。访问方式为 Cloudflare Tunnel 时，外部接口只接受 Cloudflare 连接器的连接，Service `felis-api` 改为 ClusterIP，不再开放 NodePort。

`felis-build` 命名空间：构建任务不接受入站连接，出站只允许访问集群 DNS、镜像仓库和 felis-api 的内部接口；需要从外部软件源下载依赖时，以 `networkPolicies.packageSourceCIDRs` 放行对应地址。

以下 Helm 参数用于添加例外，设置方法见[Helm 参数](/reference/configuration#helm-values)。面板不提供这些设置。修改后的参数在重新运行安装命令和升级后继续生效。

| 参数 | 作用 |
| --- | --- |
| `networkPolicies.serverEgressAllowCIDRs` | 允许游戏服务器访问的额外地址段，例如插件依赖的局域网数据库 |
| `networkPolicies.velocityCIDRs` | 允许连接游戏服务器端口 25565 的额外地址段，例如集群外的代理 |
| `networkPolicies.packageSourceCIDRs` | 允许构建任务访问的外部软件源地址段 |
| `networkPolicies.registryNodeCIDRs` | 允许从镜像仓库拉取镜像的节点地址段 |

## 运行流程 {#flows}

### 面板请求 {#panel-requests}

1. 浏览器经访问方式到达 felis-api 的外部接口；使用 Cloudflare Access 时，访问控制在边缘完成。
2. felis-api 验证会话 Cookie，并按操作的访问等级检查角色和请求域名。
3. felis-api 读写 PostgreSQL；涉及服务器状态的操作修改对应的 `MinecraftServer` 资源，或在集群中创建备份、恢复、文件等任务。
4. felis-operator 观察到资源变化后，创建、启动或停止服务器的 Pod，并回写状态。

### 玩家进服 {#player-join}

1. 玩家连接 `<子域名>.<root_domain>` 或根域名。游戏代理以 online-mode 运行，通过内部接口的会话验证向 Mojang 及已配置的认证源确认玩家身份。
2. 游戏代理按[玩家进入策略](/guide/player-entry#entry-policy)决定去向。要求绑定面板账户时，已绑定且目标正在运行的玩家直接进入目标，其他新连接首先进入登录空间；尚未绑定的玩家在那里取得绑定码，并在面板完成绑定。
3. 绑定完成后，登录空间请求放行；游戏代理再次确认绑定状态，把玩家送往正式大厅或之前记住的目标服务器。
4. 目标服务器休眠时，游戏代理调用内部接口唤醒它，玩家在正式大厅或登录空间等待；服务器就绪后，代理把玩家传送过去，并上报进服事件。

各步骤的消息顺序见[时序图](/reference/sequence-diagrams)，插件的行为见[服务端插件](/reference/plugins#velocity-routing)。

### 平台任务 {#platform-tasks}

所有者在面板中执行的平台任务（例如访问方式、根域名、凭据轮换、数据库备份、异地副本、健康检查、工作节点的批准与隔离）按以下方式执行：

1. 面板以所有者的登录会话调用 `owner` 等级的平台任务接口。
2. felis-api 只接受固定的操作列表并校验参数，通过其 ServiceAccount 获准的 Kubernetes 权限修改 Secret `felis-config`、Service、Deployment 和节点。数据库的备份、校验、删除与恢复，以及异地副本的同步、读取、接管与重建，在 felis-api 创建的 Job 中执行；其余任务由 felis-api 自身的进程执行。
3. 同一时刻只运行一项任务。更改访问方式、根域名、上传存储或轮换凭据（转发密钥除外）的任务在完成后重启 felis-api，使新配置生效；重启完成之前不接受新的任务。恢复数据库和从异地副本重建平台时，felis-api 与 felis-operator 在数据库恢复期间停止运行，面板随之不可用；felis-api 重新启动后继续跟踪该任务。
4. 已完成任务的状态和日志保存在 `felis` 命名空间的 ConfigMap 中，重启后仍可查看；每项任务记入审计日志。

完整的操作列表见[面板中执行的操作](/operations/#panel-host-operations)，接口说明见[平台任务接口](/reference/api#platform-tasks)。

### 镜像构建 {#image-builds}

1. 玩家在「我的提交」上传整合包，内容保存在上传存储中（上传卷或 S3 兼容存储）。
2. 管理员在「投稿审核」中批准投稿。
3. felis-api 在 `felis-build` 命名空间创建构建任务。任务的初始化容器使用 `build` 服务令牌从内部接口读取构建上下文，BuildKit 构建镜像，Trivy 执行安全扫描。BuildKit 和 Trivy 镜像来自镜像仓库中的副本，由 CronJob `felis-build-tools` 保持更新。节点支持用户命名空间时，构建 Pod 在独立的用户命名空间中运行，其中的 root 在主机上没有特权；其他节点以普通用户身份运行免 root 的 BuildKit。
4. 构建产出的镜像推送到集群内镜像仓库，并加入镜像白名单，之后可在创建服务器时选用。

审核流程见[审核投稿](/guide/images#review)。
