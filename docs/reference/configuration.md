---
title: 配置参考
description: 安装选项、Helm 参数、felis.toml 的配置节与配置项、Felis 使用的 Secret 与数据卷，以及面板设置的优先级。
---

# 配置参考 {#configuration}

本页列出 Felis 的常用设置：安装命令的选项、Helm 参数、`felis.toml` 的配置节与配置项、Felis 使用的 Secret 与数据卷，以及面板中保存的设置及其优先级。适用于安装、配置和维护 Felis 的运维人员。

## 设置的存放位置 {#overview}

Felis 的配置分为四层：

- **安装选项**：安装命令的参数与环境变量，选择发布通道与 k3s、Helm 的版本，见[安装选项](#installer-variables)。
- **Helm 参数**：Felis chart 的 values，决定镜像、存储容量、定时任务与网络策略，见[Helm 参数](#helm-values)。
- **`felis.toml`**：平台配置文件，保存在 Secret `felis-config` 中，见[felis.toml](#felis-toml)。
- **面板中保存的设置**：存放在数据库中。面板与 `felis.toml` 配置同一项内容时，以面板的值为准，见[面板设置与优先级](#panel-settings-precedence)。

## 安装选项 {#installer-variables}

安装命令的参数与环境变量见[安装选项](/guide/deployment#installer-variables)。安装器每次运行都以 `helm upgrade --install --reset-then-reuse-values` 部署 chart，沿用此前设置的 Helm 参数，只传入主机的公网地址、游戏服务器的出站拒绝列表、带 `--accept-eula` 时的 `velocity.lobbyEula=true`、安装命令设置了 `https_proxy` 时的 `downloads.httpsProxy`、主机设置了 Docker Hub 加速地址时的 `downloads.dockerMirror`，以及集群中有工作节点或控制节点高可用时的多机模式参数。

## Helm 参数 {#helm-values}

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `domain` | 空 | 首次安装时的根域名。留空时通过主机地址访问。安装后由面板管理，见[设置或更换根域名](/operations/access#change-domain)。 |
| `access.mode` | `local` | 首次安装时的访问方式：`local`、`reverse-proxy` 或 `cloudflare`。安装后由面板管理，见[选择访问方式](/operations/access#access-methods)。 |
| `access.panelNodePort` | `30443` | 面板和 API 的 HTTPS NodePort。 |
| `access.publicAddress` | 空 | 未设置域名时，面板链接使用的公网 IPv4 地址，由安装选项 `--public-ip` 设置。填写 `none` 时使用节点地址。 |
| `access.detectedAddress` | 空 | 安装器从云服务商读取的公网地址，`access.publicAddress` 为空时使用，见[公网地址](/guide/requirements#public-address)。每次运行安装器时更新，无需手动设置；使用[主控高可用](/guide/distributed#controller-ha)时，安装器不更新该值。 |
| `storageClassName` | 空 | 持久卷使用的 StorageClass，留空时使用集群默认值（k3s 为 `local-path`）。 |
| `postgres.storageSize` | `10Gi` | 数据库卷申请的容量。本表中各卷的容量在首次安装时生效，见[卷容量](/operations/storage#volume-sizes)。 |
| `postgres.upgradeFrom` | PostgreSQL 17 的镜像 | 各个较早大版本的镜像，按大版本号索引。数据库迁移到新大版本前，以对应镜像导出数据，见[PostgreSQL 大版本](/operations/upgrade#postgresql-major)。 |
| `registry.storageSize` | `20Gi` | 镜像仓库卷申请的容量。 |
| `uploads.enabled`、`uploads.storageSize` | `true`、`5Gi` | 是否创建上传卷，以及其申请的容量。 |
| `backups.enabled`、`backups.storageSize` | `true`、`20Gi` | 是否创建备份卷。数据库备份卷与世界归档卷各申请该容量。 |
| `artifacts.enabled`、`artifacts.storageGi` | `true`、`10` | 是否部署服务端软件下载缓存 `felis-artifacts`，以及其卷申请的容量，填写不带单位的整数（GiB）。缓存不可用时，服务器直接从上游下载。 |
| `artifacts.cacheGi` | 空 | 下载缓存可以使用的空间，填写不带单位的整数（GiB），留空时与 `artifacts.storageGi` 相同，可以随时更改。占用达到该值的 90% 时淘汰最久未用的文件。 |
| `velocity.enabled` | `true` | 是否部署游戏代理、登录空间与正式大厅。 |
| `velocity.gamePort` | `25565` | 游戏代理在节点上监听的端口。 |
| `velocity.image`、`velocity.loginImage`、`velocity.lobbyImage` | 空 | 游戏代理、登录空间与正式大厅的镜像。留空时使用与 Felis 版本对应的官方镜像。felis-api 启动时把仍使用 Felis 镜像的登录空间与正式大厅切换到此处的镜像；在面板中改用其他镜像的保持该镜像，将此处的参数设为同一镜像后，重新随参数更新。 |
| `velocity.xmx` | `512M` | 游戏代理的堆内存上限。在面板中设置过内存上限后以面板的值为准，见[调整游戏代理内存](/guide/requirements#proxy-heap)。 |
| `velocity.lobbyEula` | `false` | 同意 Minecraft EULA 并在安装时启动正式大厅，等同于安装命令的 `--accept-eula`。 |
| `cronjobs.<任务>.enabled`、`cronjobs.<任务>.schedule` | 见[定时任务](/operations/#scheduled-tasks) | 定时任务 `dbBackup`、`watchdog`、`updateCheck`、`buildTools`、`reaper`、`offsite` 的开关与 cron 表达式。`dbBackup` 还须开启 `backups.enabled`。在面板中设置过数据库每日备份时间后，`cronjobs.dbBackup.schedule` 不再生效，见[修改备份时间与份数](/operations/backup#daily-schedule)。 |
| `downloads.httpsProxy` | 空 | 下载服务端软件、模组、Java 运行时与构建工具以及检查新版本时使用的代理，例如 `http://192.168.1.10:7890`，须能从集群内的 Pod 访问。安装命令设置了 `https_proxy` 时由安装器填写，保存在 Secret `felis-download-proxy` 中，见[通过代理安装](/guide/deployment#proxy)。 |
| `downloads.dockerMirror` | 空 | 同步 Java 运行时与构建工具时优先使用的 Docker Hub 加速地址，例如 `https://mirror.example.com`，须能从集群内的 Pod 访问。由安装选项 `--docker-mirror` 设置，见[使用镜像加速地址](/guide/deployment#registry-mirrors)。 |
| `networkPolicies.serverEgressAllowCIDRs` | 空 | 允许游戏服务器访问的额外网段，见[网络隔离](/reference/architecture#network-isolation)。 |
| `networkPolicies.clusterCIDRs` | `10.42.0.0/16`、`10.43.0.0/16` | 集群的 Pod 与 Service 网段，[程序](/guide/programs#network)不能访问其中的平台组件。k3s 使用其他网段时须相应修改。 |
| `networkPolicies.velocityCIDRs` | 空 | 允许访问游戏服务器端口 25565 的额外网段，例如集群外的代理。 |
| `networkPolicies.packageSourceCIDRs` | 空 | 构建 Pod 可以访问的外部软件源网段。为空时构建 Pod 无法访问外网。 |
| `networkPolicies.registryNodeCIDRs` | 空 | 可以从集群内镜像仓库拉取镜像的节点地址。集群中有工作节点时由安装器填写。 |
| `metrics.enabled` | `true` | 为 felis-api 和 felis-operator 开放指标端口，并创建 Service `felis-api-metrics`、`felis-operator-metrics`，见[采集指标](/operations/monitoring#scraping)。 |
| `metrics.scraperNamespaceLabels` | `kubernetes.io/metadata.name: monitoring` | 允许访问指标端口的命名空间的标签。 |
| `metrics.serviceMonitor.enabled`、`.labels`、`.interval` | `false`、空、`30s` | 是否创建 prometheus-operator 的 ServiceMonitor，以及其标签和采集间隔。 |
| `metrics.prometheusRule.enabled`、`.labels` | `false`、空 | 是否以 PrometheusRule `felis-alerts` 部署告警规则，以及其标签，见[告警规则](/operations/monitoring#alert-rules)。 |
| `distributed.enabled` | `false` | 开启多机模式，须同时开启 `backups.enabled`。集群中有工作节点时由安装器开启，见[接入工作节点](/guide/distributed#add-workers)。 |
| `distributed.controllerNode` | 空 | 控制节点的名称。留空时取控制面 Pod 所在的节点。 |
| `controllerHA.enabled` | `false` | 开启主控高可用，须同时开启 `distributed.enabled`，且只能用于全新安装。以 `--ha` 安装的控制节点由安装器开启，见[主控高可用](/guide/distributed#controller-ha)。 |
| `controllerHA.storageClassName` | `felis-replicated` | chart 在 Longhorn 上创建的复制存储类名称，控制面数据卷以及登录空间与正式大厅的世界使用该存储类。 |
| `controlPlane.requireControlPlaneNode` | `true` | 将控制面工作负载固定到控制节点上。 |

其余参数见 [values.yaml](https://github.com/FelisMC/Felis/blob/main/charts/felis/values.yaml)。

修改参数时，先查看当前的 chart 版本，再以 `--reset-then-reuse-values` 只修改所需的参数：

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm list -n felis
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  --version <CHART 列中 felis- 之后的版本> -n felis --reset-then-reuse-values --set velocity.xmx=1G
```

值为列表的参数写在花括号中，并加单引号，多个值以逗号分隔。每次设置都会替换整个列表，须写全所有地址。例如，允许游戏服务器访问局域网中的数据库：

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  --version <CHART 列中 felis- 之后的版本> -n felis --reset-then-reuse-values \
  --set 'networkPolicies.serverEgressAllowCIDRs={192.168.1.10/32}'
```

该参数只填写目标主机的地址（`/32`）。网段中包含 Felis 主机或工作节点的地址时，服务器无法启动。

修改后的参数在重新运行安装命令和升级后继续生效。

## felis.toml {#felis-toml}

平台配置是一个 TOML 文件，保存在命名空间 `felis` 的 Secret `felis-config` 中（键 `felis.toml`），由 felis-api、operator 与各定时任务挂载读取。首次安装时，chart 根据 Helm 参数生成该文件；之后由面板维护，升级与回滚都不改变其内容。

命名空间 `minecraft` 中另有一份副本，供该命名空间中的备份、恢复、导出任务与 reaper 读取。该副本以权限收窄的数据库角色 `felis_jobs` 连接数据库，此角色只能访问这些任务用到的表，读不到账户凭据与会话。chart 与 felis-api 在每次写入配置时同步更新该副本。

### 编辑规则 {#editing-rules}

- 面板可以修改的设置（访问方式、根域名、上传存储、邮件服务、认证源、保留策略）应在面板中修改。
- 其他设置须手动修改，见[手动修改](#manual-edit)。
- 不接受未知配置项。拼写错误的配置项会使所有读取该文件的组件停止，并报告 `config: unknown keys in <file>: <key>`。
- 时间跨度写作 `90d`（天）、`3mo`（每月按 30 天计）或 `12h`、`10m` 等时长。容量使用 `Gi`、`Mi`、`Ki`、`G`、`M`、`K` 后缀，或直接写字节数。
- `[database] url` 中包含数据库密码，因此该文件只保存在 Secret 中。其他凭据都不写入该文件：以 `_ref` 结尾的配置项指定保存凭据值的环境变量名，其值来自对应的 Secret。

### 手动修改 {#manual-edit}

1. 在主控上导出文件：

   ```bash
   sudo k3s kubectl -n felis get secret felis-config -o jsonpath='{.data.felis\.toml}' | base64 -d > felis.toml
   ```

2. 编辑当前目录中的 `felis.toml`。
3. 将修改后的文件写回：

   ```bash
   sudo k3s kubectl -n felis create secret generic felis-config --from-file=felis.toml \
     --dry-run=client -o yaml | sudo k3s kubectl apply -f -
   ```

4. 重新运行[安装命令](/operations/upgrade#update)，同步 `minecraft` 命名空间中的副本。有新版本时，该命令同时升级 Felis，并断开全部玩家。
5. 重启 felis-api：

   ```bash
   sudo k3s kubectl -n felis rollout restart deploy/felis-api
   ```

6. 删除导出的 `felis.toml`，其中包含数据库密码。

### [auth] {#auth}

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `panel_hostname` | `console.<root domain>` | 面板的主机名。 |
| `admin_hostname` | `op.console.<root domain>` | 管理控制台的主机名。接入 Cloudflare Tunnel 时，面板将其设为 `op-console.<root domain>`，见[Cloudflare 证书](/operations/access#cloudflare-certificate)。 |
| `passkey_domain` | 与 `panel_hostname` 相同 | Passkey 注册的域名，由平台在更换域名时写入。修改该值会使已有的 Passkey 失效。 |
| `access_jwt_aud` | — | Cloudflare Access 应用的 audience。设置后，访问者地址从 `CF-Connecting-IP` 读取。 |
| `client_ip_header` | — | 边缘写入访问者地址的请求头：经 Cloudflare 隧道时为 `CF-Connecting-IP`，经自有反向代理时为 `X-Forwarded-For`。按客户端计算的登录限流依据该地址。留空时使用连接本身的地址；设置了 `access_jwt_aud` 时使用 `CF-Connecting-IP`。 |
| `trusted_proxies` | 依访问方式而定 | 允许写入上述请求头的来源地址。 |

这些配置项由网页初始化与面板中的访问方式修改写入。更换根域名时，采用默认名称的主机名随之迁移，手动设置的主机名保持不变。

### [smtp] {#smtp}

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `host` | — | 邮件中继主机。没有中继时不发送登录验证码与告警。 |
| `port` | `587` | `587` 使用 STARTTLS；`465` 使用隐式 TLS。 |
| `from` | — | 发件地址。设置了 `host` 时必须提供。地址前的显示名称会被忽略。 |
| `username` | — | 认证用户名。留空表示中继无需认证。 |
| `password_ref` | `FELIS_SMTP_PASSWORD` | 保存中继密码的环境变量名。集群安装只提供默认的变量，其值来自 Secret `felis-smtp`，见[中继密码](#smtp-password)。 |
| `max_per_hour` | `120` | felis-api 每小时发送邮件的全局上限，验证码、账户通知与服务器通知合并计算，应不高于中继自身的限额。未登录时请求的登录验证码最多占用其中的 40%。 |
| `require_tls` | 开启 | 中继端口不是 465 且不提供 STARTTLS 时，或中继证书无法验证时拒绝发送。关闭时仍在中继支持时加密连接，并接受自签名证书。 |

在网页初始化或「平台设置 → 通知与保留 → 邮件服务」中保存的中继优先于 `[smtp]`。另见[邮件中继](/operations/monitoring#mail-relay)。

#### 中继密码 {#smtp-password}

在面板中保存的中继，其密码存放在数据库中，无需以下步骤。使用 `[smtp]` 配置需要认证的中继时，在主控上创建 Secret：

1. 将密码写入仅 root 可读的文件，文件中只包含密码，末尾不换行。
2. 创建或更新 Secret：

   ```bash
   sudo k3s kubectl -n felis create secret generic felis-smtp --from-file=password=<文件> \
     --dry-run=client -o yaml | sudo k3s kubectl apply -f -
   ```

3. 重新运行[安装命令](/operations/upgrade#update)，同步 `minecraft` 命名空间中供提醒邮件使用的副本。有新版本时，该命令同时升级 Felis，并断开全部玩家。完成后重启 felis-api：

   ```bash
   sudo k3s kubectl -n felis rollout restart deploy/felis-api
   ```

4. 删除保存密码的文件。

删除 Secret `felis-smtp` 后，重新运行安装命令会同时删除 `minecraft` 命名空间中的副本。

### [[auth_source]] {#auth-source}

每个 `[[auth_source]]` 表对应一个第三方 Yggdrasil 认证源。Mojang 为内置认证源，始终最先校验；其余认证源按书写顺序依次校验。

| 配置项 | 说明 |
| --- | --- |
| `tag` | 该认证源玩家 UUID 的永久命名空间。须唯一，不能包含 `:`，不能为 `mojang`。修改它（包括只改大小写）会使该认证源的所有玩家获得新的 UUID。 |
| `prefix` | 1–4 个字母或数字，不区分大小写时须唯一。玩家名与某个 Mojang 账户，或与排在前面的认证源中的角色重名时加在名称前，例如 `LS_steve`。角色名本身形如带前缀的名称时同样添加前缀，已使用该名称的玩家除外。加上前缀后的名称已被占用时，名称以该玩家 UUID 中的字符结尾。 |
| `url` | 完整的 `hasJoined` 地址。须使用 `https://`；仅 localhost、回环地址或内网 IP 可使用 `http://`。不能包含查询字符串或片段。 |
| `api_url` | 可选的 API 根地址，用于 `hasJoined` 路径不标准的认证源，供按名称或 UUID 查询角色时使用。此类认证源未填写该项时无法查询角色，排在其后的认证源的所有玩家均带有前缀。 |

```toml
[[auth_source]]
tag = "littleskin"
prefix = "LS"
url = "https://littleskin.cn/api/yggdrasil/sessionserver/session/minecraft/hasJoined"
```

面板的「平台 → 认证源」页面首次使用时会导入此列表。所有者在该页面保存列表后，以面板中的列表为准。另见[认证源](/guide/player-entry#auth-sources)。

### [archive] {#archive}

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `local_path` | `/backups` | 世界归档卷在备份任务中的挂载路径，由 chart 写入。缺少该项或留空时同样使用默认值。 |
| `retention` | `90d` | 已移除世界（因空闲被回收、被释放或被删除）的归档保留时长。 |
| `warn_before` | `["3d", "1d"]` | 空闲世界被回收前多久向其所有者发送提醒邮件。世界在空闲 15 天后被回收。最多发送两次提醒，每项须短于 15 天；多余或过长的项被忽略，并记入日志。 |
| `max_local_bytes` | 无上限 | 备份存储的软上限，例如 `"50Gi"`。达到上限时，手动备份与计划任务备份暂停，自动备份仅在可以替换同一服务器的旧备份时创建，reaper 提前移除最早的手动备份。 |
| `manual_retention` | `30d` | 手动备份的保留时长。 |
| `manual_keep` | `5` | 每台服务器保留的手动备份数量，超出时先删除最早的。 |
| `manual_cooldown` | `10m` | 同一台服务器两次手动备份之间的最短间隔。失败的备份不计入，管理员不受此限制。 |
| `scheduled_every` | `1d` | 为自上次自动备份以来有玩家加入过的服务器创建自动备份的间隔。`"0s"` 表示关闭。 |
| `scheduled_keep` | `7` | 每台服务器保留的自动备份数量。 |
| `task_keep` | 与 `scheduled_keep` 相同 | 每台服务器保留的计划任务备份数量。 |
| `scheduled_retention` | `90d` | 每份自动备份与计划任务备份的保留时长。 |

`retention`、`manual_retention` 与 `scheduled_retention` 须大于零，时间跨度不能为负。`[archive]` 有误或无法读取面板中的保留设置时，reaper 不删除任何内容。

面板中的「备份与审计保留」卡片会覆盖本表中除 `local_path` 与 `warn_before` 以外的全部配置项。另见[世界备份的类型](/operations/backup#world-backups)和[每日自动备份](/operations/backup#restore-points)。

### [audit] {#audit}

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `retention` | `365d` | 审计记录的保留时长。`"forever"` 表示保留全部记录；最短为 `30d`。 |

面板中的「备份与审计保留」卡片会覆盖该配置项。另见[审计日志](/guide/platform-settings#audit-log)。

### [registry] {#registry}

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `url`、`build_namespace` | `registry.felis.svc:5000`、`felis-build` | 集群内镜像仓库与构建任务的命名空间，由 chart 写入。 |
| `user_uploads_context` | `/var/lib/felis/uploads` | 上传的构建上下文的存放位置：上传卷为 `/var/lib/felis/uploads`，或为 `s3://<bucket>[/<prefix>]`。在网页初始化或面板的「上传存储」卡片中修改。 |
| `user_uploads_max_bytes` | `4Gi` | 所有用户上传上下文的总容量。每个用户另有 2 GiB 的额度。 |
| `context_max_bytes` | `1Gi` | 单个构建上下文的最大容量。 |
| `max_concurrent_builds` | `2` | 同时运行的构建数量，范围 1–6，超出的构建排队。 |
| `build_cpu_limit` | `2` | 每个构建容器的 CPU 上限。 |
| `build_mem_limit` | `4Gi` | 每个构建容器的内存上限。 |
| `build_disk_limit` | `12Gi` | 构建 Pod 的临时存储上限。 |
| `build_user_namespaces` | `auto` | 是否在用户命名空间中运行构建 Pod：`auto` 在 felis-api 启动时确认节点支持后启用，`on` 始终启用，`off` 始终不启用。不使用用户命名空间的构建由免 root 的 BuildKit 执行。 |
| `build_runtime_class` | — | 构建 Pod 使用的 RuntimeClass。所选运行时须支持在容器内运行 BuildKit，例如 Kata。留空时使用节点的默认运行时。 |
| `scan_fail_on` | `["CRITICAL"]` | 阻止镜像通过的漏洞级别：`CRITICAL`、`HIGH`、`MEDIUM`、`LOW`、`UNKNOWN`。 |
| `scan_fail_unfixed` | `false` | 同时阻止尚无修复版本的漏洞。 |
| `scan_accept` | — | 作为已知风险接受的漏洞 ID 和密钥规则 ID。它们仍列在扫描结果中，但不会阻止镜像。 |
| `buildkit_image`、`buildkit_rootless_image` | 集群内镜像仓库中的副本 | BuildKit 镜像，分别用于在用户命名空间中运行的构建和免 root 构建。仅在需要使用其他版本时设置。 |
| `trivy_image` | 集群内镜像仓库中的副本 | 扫描工具的镜像。仅在需要使用其他版本时设置。 |
| `trivy_db_repository` | `<registry>/mirror/trivy-db:2` | 漏洞数据库所在的仓库。 |
| `trivy_java_db_repository` | `<registry>/mirror/trivy-java-db:1` | Java 数据库所在的仓库。 |

另见[上传存储](/operations/storage#upload-storage)和[构建流水线与投稿审核](/guide/images#submissions)。

### [registry.s3] {#registry-s3}

`user_uploads_context` 为 `s3://` 位置时使用。

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `endpoint` | — | S3 兼容存储的地址。 |
| `region` | — | 存储所在区域。 |
| `access_key_ref` | 由面板写入 | 保存访问密钥的环境变量名。 |
| `secret_key_ref` | 由面板写入 | 保存私有密钥的环境变量名。 |

密钥本身保存在 Secret `felis-uploads-s3` 中。

### 由 chart 管理的配置项 {#chart-owned}

以下配置项由 chart 在首次安装时写入，或由面板的对应操作维护：

| 配置节 | 配置项 | 取值 |
| --- | --- | --- |
| `[server]` | `listen` | `:8080`。 |
| `[server]` | `root_domain` | 根域名。在面板中更换，见[设置或更换根域名](/operations/access#change-domain)。 |
| `[database]` | `url` | 连接地址，包含数据库密码。`minecraft` 命名空间中的副本使用 `felis_jobs` 角色的登录。 |
| `[k8s]` | `namespace` | `minecraft`，游戏服务器所在的命名空间。 |
| `[velocity]` | `game_port` | 游戏代理监听的端口。使用 Helm 部署时以 Helm 参数 `velocity.gamePort` 为准。 |
| `[velocity]` | `lobby_enabled` | 安装时同意 EULA 则为 `true`，否则为 `false`：此时正式大厅创建为停止状态，可在面板中启用。 |
| `[velocity]` | `login_image`、`lobby_image` | chart 生成的文件不含这两项；登录空间与正式大厅的镜像由 Helm 参数 `velocity.loginImage`、`velocity.lobbyImage` 决定。 |
| `[velocity]` | `game_version` | 可选。登录空间与大厅镜像对应的 Minecraft Java 版版本，面板据此显示玩家所需的客户端版本。未设置时使用当前 Felis 版本的登录空间与大厅镜像所对应的版本；Helm 参数 `velocity.loginImage` 指定了其他镜像时没有默认值，设置该项之前，面板将客户端版本显示为未配置。从其他镜像仓库引用本版本的官方登录空间镜像时，摘要相同，或名称为 `felis-login` 且标签与 Felis 镜像一致，即视为官方镜像。 |

## Secret 与数据卷 {#secrets-and-data}

### Secret {#secrets}

以下 Secret 位于命名空间 `felis`。除表中另有说明的以外，均由 chart 在首次安装时生成，升级时沿用：

| Secret | 内容 |
| --- | --- |
| `felis-config` | `felis.toml`，包含数据库密码。`minecraft` 命名空间中另有一份使用 `felis_jobs` 登录的副本。 |
| `felis-db-password`、`felis-postgres-superuser` | 应用数据库角色 `felis` 与 PostgreSQL 超级用户的密码。 |
| `felis-db-jobs` | 数据库角色 `felis_jobs` 的用户名与密码。 |
| `felis-factor-key` | 加密登录凭据所用的密钥。 |
| `felis-service-token`、`felis-limbo-token`、`felis-build-token`、`felis-ops-token` | 游戏代理、登录空间、构建任务和运维操作访问内部 API 的令牌。 |
| `felis-mod-token` | 集群外服务器上的[账号绑定模组](/reference/plugins#deploying)访问内部 API 的令牌。 |
| `felis-forwarding-secret` | Velocity 转发密钥，`minecraft` 命名空间中另有一份副本。 |
| `felis-registry-auth` | 镜像仓库的写入、构建与清理令牌。 |
| `felis-api-tls` | 面板的 TLS 证书和私钥，见[自签名证书](/operations/access#tls)。 |
| `felis-smtp` | `[smtp]` 所用中继的密码，由运维人员创建，见[中继密码](#smtp-password)。 |
| `felis-uploads-s3` | 上传存储桶的凭据，由面板写入。 |
| `felis-offsite` | 异地副本存储桶的访问密钥与副本的加密密钥，由面板写入，见[加密密钥](/operations/offsite#offsite-key)。 |
| `felis-archive-key` | 访问世界归档服务的密钥，`minecraft` 命名空间中另有一份。 |
| `felis-cloudflared` | Cloudflare Tunnel 的令牌，使用该访问方式时由面板写入。 |
| `felis-download-proxy` | 下载服务端软件、模组、Java 运行时与构建工具所用的代理地址，包括其中的用户名与密码。仅在设置了 `downloads.httpsProxy` 时存在。 |

::: danger 危险
上述 Secret 以及每个数据库备份包都可用于完全控制本安装。切勿将其复制到不可信的位置，也切勿把其内容粘贴到求助信息中。
:::

### 轮换凭据 {#rotate-credentials}

凭据疑似泄露，或曾接触主机的人员离开时，所有者可在「平台设置 → 访问与安全」的「凭据轮换」中替换系统生成的凭据。任务生成新值，写入对应的 Secret 及其副本，再重启读取它的组件：

| 凭据 | 写入的 Secret | 影响 |
| --- | --- | --- |
| 运维令牌 | `felis-ops-token` | 面板短暂重启。 |
| 代理令牌 | `felis-service-token` | 面板与游戏代理重启，代理上的玩家被断开。 |
| 登录空间令牌 | `felis-limbo-token` 及其 `minecraft` 副本 | 面板与登录空间重启，登录空间中的玩家被断开。 |
| 构建令牌 | `felis-build-token` 及其 `felis-build` 副本 | 面板短暂重启；正在获取构建上下文的构建需要重新发起。 |
| 绑定模组令牌 | `felis-mod-token` | 面板短暂重启。将新令牌写入各服务器的 `felis-link.properties` 之前，使用该模组的服务器上 `/link` 不可用。 |
| 镜像仓库凭据 | `felis-registry-auth` | 镜像仓库与面板重启，镜像推送短暂中断。 |
| 转发密钥 | `felis-forwarding-secret` 及其 `minecraft` 副本 | 游戏代理与所有运行中的游戏服务器重启，所有玩家被断开。正在备份、恢复或写入文件的服务器保持运行，任务日志列出这些服务器，须在其操作结束后于面板中停止再启动。自定义 jar 将密钥保存在平台不写入的文件中时，须自行更新，见[自定义 jar 的转发密钥](/guide/software#custom-jar-forwarding)。 |
| 数据库密码 | `felis-db-password`，以及两份 `felis.toml` | 数据库角色 `felis` 的密码更换后，面板重启。新密码未能写入 `felis.toml` 时，任务恢复原密码。 |

轮换绑定模组令牌后，在主控上读取新令牌，面板在轮换完成后显示同一命令：

```bash
sudo k3s kubectl -n felis get secret felis-mod-token -o jsonpath='{.data.token}' | base64 -d
```

将其写入各服务器 `felis-link.properties` 的 `service-token`，模组自动读取，无需重启。通过环境变量 `FELIS_SERVICE_TOKEN` 提供令牌的服务器，须更新该变量并重启。

轮换以 `platform.host.rotate-token` 记入审计日志。chart 在升级时沿用 Secret 中的现值，因此轮换后的凭据在升级与重新运行安装器后保持不变。

### 数据卷 {#volumes}

持久卷由集群默认的 StorageClass 创建，k3s 的 `local-path` 将其保存在 `/var/lib/rancher/k3s/storage` 下。

| 卷 | 命名空间 | 内容 |
| --- | --- | --- |
| `felis-postgres-data` | `felis` | 数据库集群。 |
| `felis-backups` | `felis` | 数据库备份包。 |
| `felis-registry-data` | `felis` | 镜像仓库。 |
| `felis-uploads` | `felis` | 上传的构建上下文。 |
| `felis-artifacts` | `felis` | 服务端软件的下载缓存。 |
| `felis-watchdog` | `felis` | 看门狗在各次运行之间保存的告警状态。 |
| `felis-backups` | `minecraft` | 世界备份与归档。 |
| 各服务器的世界卷 | `minecraft` | 游戏服务器的世界与配置文件。 |

各卷的大小与扩容方法见[存储与磁盘](/operations/storage#disk-layout)。

## 面板设置与优先级 {#panel-settings-precedence}

所有者可在面板中修改若干平台设置。以下规则决定实际生效的值。

### 面板值优先于配置文件 {#panel-overrides}

在面板中保存的设置优先于 `felis.toml` 中的同一设置。所有使用该设置的组件都从数据库读取面板中的值。移除面板中的值后，`felis.toml` 中的值重新生效。

| 设置 | 面板位置 | 覆盖的内容 | 恢复为配置文件的值 |
| --- | --- | --- | --- |
| 邮件中继 | 「平台设置 → 通知与保留 → 邮件服务」 | `[smtp]` | 「恢复为安装时的设置」 |
| 心跳 | 「平台设置 → 通知与保留 → 监控心跳」 | — | 「移除心跳地址」 |
| 备份与审计保留 | 「平台设置 → 通知与保留 → 备份与审计保留」 | `[archive]` 的 `retention`、`max_local_bytes`、`manual_*`、`scheduled_*`；`[audit] retention` | 「恢复为安装时设置」 |
| 认证源 | 「平台 → 认证源」 | `[[auth_source]]` | — |

- 邮件中继立即生效，无需重启，适用于 felis-api、看门狗、reaper 的提醒邮件和应急控制台的验证码。
- 保留设置在 felis-api 中立即生效，在备份任务和 reaper 中于下次运行时生效。
- 心跳在看门狗下次运行时生效。
- 认证源在下次游戏登录和角色查询时生效，无需重启。

### 面板写入配置的操作 {#panel-host-writes}

以下面板操作直接修改 `felis-config` 及相关资源，以最近一次修改为准：

- 访问方式（`[auth]`、面板 Service 的类型与 Cloudflare Tunnel 连接器）；
- 上传存储（`[registry]`、`[registry.s3]` 和 Secret `felis-uploads-s3`）；
- 根域名（`[server] root_domain` 与采用默认名称的主机名）。

部分设置只存在于面板中，没有对应的配置项：玩家进入策略、启动与唤醒策略和故障切换。另见[平台设置](/guide/platform-settings#platform-settings)。

### 优先级顺序 {#precedence-order}

对于[面板值优先于配置文件](#panel-overrides)中列出的设置，优先级从高到低为：

1. 面板中保存的值。
2. `felis.toml` 中的值。
3. 内置默认值。
