---
title: 监控与告警
description: 平台状态与健康检查、看门狗及其告警邮件、邮件中继、外部心跳、指标与告警规则，以及审计日志导出。
---

# 监控与告警 {#monitoring}

本页面向运维人员，说明如何查看 Felis 的运行状态、看门狗检查哪些内容并如何发送告警、如何配置邮件中继和外部心跳、如何将 Felis 接入已有的 Prometheus，以及如何导出审计日志。按症状排查问题见[故障排查](/operations/troubleshooting#first-steps)。

每个安装都部署看门狗 CronJob `felis-watchdog`，无需额外的监控系统即可在出现问题时邮件通知所有者。下文的指标和告警规则供另行运行 Prometheus 的部署使用。

## 服务器资源采样 {#server-resource-metrics}

k3s 自带的 metrics-server 为控制台与服务器列表提供每台服务器的 CPU 和内存数据。采样仅查询 Minecraft 命名空间中的 PodMetrics，不需要为 felis-api 添加节点指标的集群级权限。界面说明见[资源占用](/guide/servers#resource-usage)。

指标不可用时，检查 metrics-server 是否运行：

```bash
sudo k3s kubectl -n kube-system get deployment metrics-server
sudo k3s kubectl top pods -n minecraft
```

## 状态与健康检查 {#diagnostics}

以下两个命令在主控主机上以 root 运行，只读取状态，不修改任何内容，也不发送邮件，可随时执行。

**`sudo felis status`** 列出 `felis` 命名空间中的 Pod、Service 与 CronJob，用于确认控制面组件是否就绪、各定时任务最近一次的调度时间。

**`sudo felis doctor`** 在 felis-api 中按看门狗 CronJob 的参数运行看门狗的全部检查，并额外检查 CronJob 本身是否被暂停或最近一次运行失败、告警能否送达（是否有邮件中继和已验证邮箱的所有者）以及心跳地址是否可用。它按领域逐行输出：`✓` 正常、`!` 警告、`✗` 严重、`-` 未检查及原因，每项发现都给出下一步排查位置：

```text
felis doctor on felis-api-6f8d9c7b5-x2k4p at 2026-12-12 12:00 UTC
checks run as the felis-watchdog CronJob runs them (config /etc/felis/felis.toml)

✓  configuration
✓  Kubernetes cluster
✗  PostgreSQL
     critical postgres: PostgreSQL is unreachable: sign-in, the panel and server management fail
              → k3s kubectl -n felis get pods -l app.kubernetes.io/component=postgres; k3s kubectl -n felis logs deploy/felis-postgres --tail=100 (...)
✓  database backups
...
1 problem(s): 1 critical, 0 warning(s)
```

发现问题时退出码为 1，否则为 0，可用于脚本。`felis doctor` 不发送邮件、不发送心跳，也不改变看门狗的状态；它显示的告警由看门狗下一次正式运行按其延迟发送。

面板中的「维护与备份 → 诊断」→「健康检查」以平台任务执行同样的检查，按领域列出结果与排查方向，无需登录主机。

数据库备份的状态另见「维护与备份 → 备份」中的「控制面数据库备份」卡片（见[检查时效](/operations/backup#verify-bundle)）。

## 看门狗 {#watchdog}

看门狗由 CronJob `felis-watchdog` 默认每 5 分钟运行一次，运行时间由 Helm 参数 `cronjobs.watchdog.schedule` 决定。各次运行之间的状态保存在卷 `felis-watchdog` 中，条件持续达到下表中的时长后发送告警邮件：

| 检查 | 持续多久后发送 | 严重度 |
| --- | --- | --- |
| 控制面 Deployment `felis-postgres`、`felis-api`、`felis-operator` 或 `registry` 不存在或没有可用的 Pod | 5 分钟 | 严重 |
| 游戏代理 `felis-velocity` 没有可用的 Pod；高可用安装中部分控制节点上的代理不可用时为警告 | 5 分钟 | 严重 |
| Kubernetes API 不可达；此时下列集群检查视为未知，保持原有状态 | 5 分钟 | 严重 |
| 登录空间应运行而未处于 `Running` | 10 分钟 | 严重 |
| 其他系统服务器（大厅）应运行而未处于 `Running` | 10 分钟 | 警告 |
| 用户服务器处于 `Failed` | 5 分钟 | 警告 |
| 运行中的服务器没有近期成功的磁盘用量扫描，其磁盘配额暂不生效（例如所在节点暂无资源运行扫描；见[磁盘用量与配额](/guide/servers#disk-quota)） | 15 分钟 | 警告 |
| 最近 24 小时内有备份、恢复或世界清理任务失败 | 立即，仅一次 | 警告 |
| 世界清理 CronJob 超过 26 小时没有成功运行 | 立即 | 警告 |
| 节点 `NotReady`，或 kubelet 报告磁盘、内存或 PID 压力 | 5 分钟（压力为 2 分钟） | 严重 |
| 某个就绪节点上 kubelet 的证书，或控制节点上 API 服务器的证书，将在 30 天内过期（7 天内或已过期时为严重；见 [k3s 证书即将过期](/operations/troubleshooting#k3s-certificates)） | 立即 | 警告 |
| 网络策略 `felis-server-egress` 没有拒绝某个节点自身的地址，新的服务器暂不启动（见[主机地址发生变化](/operations/troubleshooting#host-address-changed)） | 5 分钟 | 严重 |
| PostgreSQL 不可达 | 3 分钟 | 严重 |
| 数据库中记录的最新每日数据库备份包超过 26 小时或不存在；之后的手动备份包不会解除此告警 | 10 分钟 | 严重 |
| 镜像仓库中的构建扫描漏洞库超过 72 小时没有刷新 | 10 分钟 | 警告 |
| 看门狗所在节点上 k3s 数据目录所在的文件系统可用空间低于 15%（低于 5% 时为严重） | 15 分钟（严重时 5 分钟） | 警告 |
| 看门狗所在节点的可用内存低于 10% | 15 分钟 | 警告 |
| 系统时钟未经 NTP 同步 | 30 分钟 | 警告 |
| 看门狗状态文件无法解析并被移到一旁（`watchdog/state`） | 立即，仅一次 | 警告 |

由于以 5 分钟为间隔运行，实际发送时间最多比表中时长晚一个间隔。地址、时钟和磁盘问题的处理见[故障排查](/operations/troubleshooting#host-address-changed)。

```bash
sudo k3s kubectl -n felis get cronjob felis-watchdog                                   # 最近一次调度与成功时间
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=watchdog --tail=40       # 最近几次运行的每项检查
sudo k3s kubectl -n felis create job felis-watchdog-$(date +%s) --from=cronjob/felis-watchdog   # 立即运行一次
```

运行正常时日志为 `every check passed`；否则每项发现一行，发送邮件时记录邮件主题。CronJob 保留最近 3 次成功和 3 次失败的运行。

### 看门狗自身故障 {#watchdog-failures}

看门狗运行失败（`felis.toml` 无法加载、邮件发送失败或状态无法保存）时，对应的 Job 以失败结束，看门狗无法就此发送邮件。`sudo felis doctor` 会报告被暂停的 CronJob、从未运行过的 CronJob，以及最近一次未成功的运行（`watchdog/cronjob`）。配置外部心跳后，邮件发送失败或状态未能保存的运行向心跳的 `/fail` 地址报告；运行在发送心跳前就已失败或不再调度时，心跳停止，由监控服务在宽限期结束后告警（见[外部心跳](#heartbeat)）。

状态文件无法解析时，被重命名为 `state.json.unreadable-<Unix 时间>`，运行从新的状态开始并发送一次 `watchdog/state`。新状态不含未解除告警的历史，因此仍然存在的问题会作为新问题再次发送。

## 告警邮件 {#alerts}

看门狗按以下规则发送邮件：

- **收件人**为所有已启用的所有者账号的已验证邮箱。所有者在「账户 → 邮箱验证」中验证邮箱。
- **中继**与登录验证码相同，使用所有者在面板中保存的中继，每次运行时从数据库读取，见[邮件中继](#mail-relay)。
- **每次运行最多一封邮件**，汇总所有到期的内容：新问题、每个未解除问题的每日提醒，以及问题消失满 10 分钟后的解除通知。在延迟时间内自行恢复的问题不会发送；升级为严重的问题立即再次发送。
- **数据库不可用时**仍能发送：看门狗将当前使用的中继、密码和收件人列表缓存在其状态中，无法读取数据库的运行继续使用上次成功运行缓存的中继和收件人。

没有中继或没有已验证邮箱的所有者时，告警只写入日志；配置了心跳时，有未送达的告警期间每次运行都报告心跳的 `/fail`。新安装默认处于此状态，`sudo felis doctor` 的 `alerting` 一项会指出缺少的条件。安装后应在面板中配置中继并验证所有者的邮箱。

### 在面板中查看、暂停与忽略告警 {#alerts-in-panel}

「维护与备份 → 状态」中的「看门狗告警」列出看门狗最近一次运行时仍未解除的告警，以及每项告警首次出现和发送邮件的时间。所有者可在此执行：

- **暂停告警邮件**：选择暂停 1、4 或 24 小时。暂停期间看门狗不发送告警邮件，检查照常进行，告警仍在面板中列出，适用于计划内维护。「恢复告警邮件」提前结束暂停。
- **忽略**单项告警：被忽略的检查照常运行，但不发送邮件，也不计入未解除的告警。「恢复提醒」后，仍未解除的告警按正常规则发送。

这些设置保存在 ConfigMap `felis-watchdog` 中，看门狗每次运行时读取，并将未解除的告警写回同一 ConfigMap 供面板显示，因此面板中的告警最多比实际情况晚一个运行间隔。两项操作的审计记录为 `platform.host.quiet`、`platform.host.alert-ignore` 与 `platform.host.alert-restore`。以 Helm 参数 `cronjobs.watchdog.enabled=false` 安装时不提供这些操作。

## 邮件中继 {#mail-relay}

邮件中继用于发送登录验证码、邮箱验证与身份确认验证码、通知、世界清理前的提醒、看门狗告警和应急控制台的验证码。中继在面板「平台设置 → 通知与保留」→「邮件服务」卡片中配置，保存在数据库中，所有发送方无需重启即可使用：felis-api 最多每 15 秒读取一次，世界清理、看门狗和应急控制台在下次运行时读取。卡片显示当前生效的来源。

在面板中配置中继：

1. 打开「平台设置 → 通知与保留」→「邮件服务」。
2. 填写「服务器地址」「端口」「发件地址」「用户名」「密码」和「每小时发信上限」，确认「要求加密连接」的设置。
3. 可选：选择「发送测试邮件」，通过当前填写的中继向所有者的已验证邮箱（没有时发往发件地址）发送一封邮件。
4. 选择「检查并保存」。Felis 先向发件地址发送一封测试邮件，中继接受后才保存；该检查不可跳过。

| 设置 | 规则 |
| --- | --- |
| 端口 | 仅限 25、465、587（STARTTLS，推荐）和 2525。felis-api 从集群内部连接中继，其他端口会被拒绝 |
| 发件地址 | 纯邮箱地址，不含显示名称；须为邮件服务商授权的发件身份，否则服务商会在投递时拒收 |
| 要求加密连接 | 默认开启。开启时，465 以外的端口上不提供 STARTTLS 的中继，以及证书无法验证的中继，均会被拒绝。关闭时仍在中继支持时加密连接，并接受自签名证书。仅在通过可信内网连接邮件服务器时关闭 |
| 每小时发信上限 | 全安装共用的发信额度；0 表示默认值 120，最多四分之一可以集中发送。应不高于邮件服务商的限额 |
| 密码 | 不会返回面板，也不写入审计日志；卡片只显示已保存，留空则保留原值；服务器、端口或用户名改变时须重新填写。密码保存在数据库中，随数据库备份包一并保存 |

检查失败时，错误指明所处阶段：`smtp_unreachable`、`smtp_tls`、`smtp_auth`、`smtp_sender_refused`、`smtp_recipient_refused`，其余为 `smtp_failed`。中继返回的原文只写入 felis-api 日志。felis-api 拒绝连接链路本地、未指定和组播地址（在 DNS 解析后检查），这类中继返回 `smtp_unreachable`。

「恢复为安装时的设置」清除面板中的中继；Helm 安装不包含安装时的中继，清除后将无法发送邮件。卡片加载后中继已被他人修改时，保存返回 `409 mail_settings_changed`。审计记录为 `smtp.updated` 和 `smtp.cleared`。

::: warning 注意
没有任何中继时，邮件登录、管理控制台登录与邮箱验证都返回 `503 mail_unavailable`，用户只能用 Passkey 登录，看门狗告警只写入日志。安装后应尽快配置中继。
:::

发信问题的排查见[邮件与告警问题](/operations/troubleshooting#mail-problems)。

## 外部心跳 {#heartbeat}

主控主机关机、看门狗 CronJob 停止调度、看门狗在发信前失败，这些情况 Felis 都无法自行报告。外部心跳弥补这一点：看门狗每次运行都访问外部监控服务（Healthchecks.io 或兼容其接口的服务）上的一个检查，心跳停止时由该服务发出通知。

1. 在监控服务上创建一个检查，周期 5 分钟，宽限期 15 分钟。
2. 在面板「平台设置 → 通知与保留」→「监控心跳」中填写「心跳地址」，选择「保存心跳地址」。看门狗下一次运行时生效。

地址中的路径就是检查的密钥，因此面板和日志只显示协议和主机名。地址保存在数据库中，每次运行读取并缓存在看门狗状态中，因此数据库停止期间仍会访问它。「移除心跳地址」清除该地址；监控服务会因心跳停止而告警，应同时在该服务中暂停此检查。保存和移除的审计记录为 `platform.heartbeat` 和 `platform.heartbeat.clear`。

| 本次运行 | 心跳请求 |
| --- | --- |
| 告警已送达所有者（已发送，或没有到期告警） | `GET <地址>` |
| 有未解除的告警但无人可通知（没有中继或没有已验证邮箱）、邮件发送失败，或状态未能保存 | `POST <地址>/fail`，请求体包含原因和发现 |
| 上一行的情况发生在[暂停告警邮件](#alerts-in-panel)期间 | `GET <地址>` |

带查询字符串（`?`）的地址没有 `/fail` 端点，失败的运行不发送请求，由监控服务在宽限期结束后告警。请求超时（10 秒）或返回非 2xx 时，日志记录 `felis watchdog: heartbeat: ...`，运行的退出码仍由检查和邮件决定。

## 指标与告警规则 {#metrics}

### 指标 {#metric-list}

- `felis_servers_total`：受管服务器的数量。
- `felis_server_phase{server,role,phase,desired}`：每台服务器的当前阶段为 1。系统服务器的 `role` 为 `login` 或 `lobby`，用户服务器为空。`desired` 用于区分有意停止的服务器和启动失败的服务器。
- `felis_build_info{component,version}`：提供该指标的进程（`operator` 或 `api`）为 1；该指标缺失说明对应进程已停止。
- `felis_start_duration_seconds`：直方图，每次启动首次就绪时记录一次。永远无法完成的启动不产生样本，样本缺失本身就说明启动卡住。
- `felis_image_build_failures_total`：构建任务失败时递增。
- `felis_reaper_worlds_deleted_total`：世界卷在备份后被实际删除时递增；突然增长说明有世界超过了闲置期限，应确认玩家进服事件正常上报。
- `felis_db_backup_last_success_timestamp_seconds{label}` 和 `felis_db_backup_last_size_bytes{label}`：按备份包的标签（每日备份为 `daily`，手动备份为 `manual`，升级与恢复前自动生成的备份为 `pre-migrate`、`pre-restore`）给出最新一个控制面数据库备份包的完成时间（Unix 秒）和大小。felis-api 在每次采集时读取数据库中的备份记录，尚未记录任何备份时不提供这两个指标。
- `felis_http_requests_total{face,method,route,code}` 和 `felis_http_request_duration_seconds{face,route}`：按匹配的路由模式（例如 `/api/v1/servers/{name}/status`，没有匹配的路由时为 `unmatched`）统计每个 API 请求；`face` 为 `internal` 或 `external`。日志流计入请求数，但不计入延迟直方图。某一路由的 `code=~"5.."` 增加可将故障定位到单个处理器；`route="unmatched"` 增加通常是有人在扫描。
- felis-api 的 Go 运行时和进程指标（`go_*`、`process_*`）：goroutine、堆和打开的文件描述符。goroutine 只增不减通常意味着日志流或上传没有结束。
- `go_sql_*{db_name="felis"}`：API 的数据库连接池，上限 25 个连接，每个连接默认 `statement_timeout=15s`、`idle_in_transaction_session_timeout=60s`（`[database] url` 中已设置的值保留）。`go_sql_in_use_connections` 持续等于 `go_sql_max_open_connections` 且 `go_sql_wait_count_total` 增长，说明请求在排队等待连接，应检查慢查询或锁（`SELECT pid, state, wait_event, query FROM pg_stat_activity`）。被超时中止的语句记录 `canceling statement due to statement timeout`。
- 登录相关指标：`felis_mail_total`、`felis_rate_limited_total`、`felis_auth_otp_lockouts_total`、`felis_auth_failures_total`、`felis_sessions_revoked_total`、`felis_audit_write_failures_total`。

API 还为每个请求写一行 logfmt 访问日志，包含 `face`、`method`、`route`、`path`、`status`、`duration_ms`、`bytes`、`request_id`（每个错误响应中的 ID）和 `principal`（登录后的用户 ID）；成功的探测和指标采集不记录。

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'msg=request' | grep 'status=5'
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'request_id=<错误响应中的 ID>'
```

游戏插件的调用是 `face="internal"` 的指标，每种调用对应一个路由：

```text
sum by (route, code) (rate(felis_http_requests_total{face="internal", route="/api/v1/internal/servers/{name}/join-event"}[5m]))
sum by (route, code) (rate(felis_http_requests_total{face="internal", route="/api/v1/internal/servers/{name}/wake"}[5m]))
histogram_quantile(0.95, sum by (le, route) (rate(felis_http_request_duration_seconds_bucket{face="internal"}[5m])))
```

未到达 felis-api 的调用（被拒绝、重置或超时）不出现在上述指标中，由调用方计数。游戏代理每个活跃的 10 分钟输出一行统计，代理控制台的 `/felis` 命令显示启动以来的总数：

```bash
sudo k3s kubectl -n felis logs deploy/felis-velocity | grep 'Felis: last 10 min'
# Felis: last 10 min: felis-api calls=412 (no answer=0, 4xx=3, 5xx=0, retried=0), avg=18 ms, max=240 ms,
#   busy refusals=0, join-events failed=0, join-events dropped=0, transfers failed=0,
#   server-list refreshes failed=0, waiting now=0
sudo k3s kubectl -n felis logs deploy/felis-velocity | grep 'server list refresh'
sudo k3s kubectl -n minecraft logs login-0 | grep 'link status poll'
```

`no answer` 增加而 `felis_http_requests_total` 平稳，说明通往内部 API 的路径中断（网络策略、Service 或 API Pod）。`busy refusals` 或 `join-events dropped` 大于 0，说明 felis-api 的响应慢于代理 8 个线程的处理能力。服务器列表刷新或关联状态查询中断时，开始时记录警告，持续期间每 5 分钟报告一次失败次数，恢复时记录一条 info。

### 采集指标 {#scraping}

指标来自两个进程，Chart 为每个进程创建一个只提供 `/metrics` 的 ClusterIP Service：

| Service | 端口 | 指标 |
| --- | --- | --- |
| `felis-operator-metrics` | 8080 | `felis_servers_total`、`felis_server_phase`、`felis_start_duration_seconds`、`felis_build_info{component="operator"}`，以及 controller-runtime 的 `controller_runtime_reconcile_*` 和 `workqueue_*` |
| `felis-api-metrics` | 9090 | `felis_build_info{component="api"}`、`felis_http_*`、`go_*`/`process_*`、`go_sql_*`、`felis_image_build_failures_total`、数据库备份指标和上述登录相关指标 |

两个端口都无需认证。Chart 同时创建网络策略 `felis-operator-metrics-ingress` 和 `felis-api-metrics-ingress`，只允许标签匹配 `metrics.scraperNamespaceLabels` 的命名空间访问这两个端口；默认值 `kubernetes.io/metadata.name: monitoring` 对应名为 `monitoring` 的命名空间，Prometheus 运行在其他命名空间时应修改该值。两个 Service 带有 `prometheus.io/scrape`、`prometheus.io/port` 和 `prometheus.io/path` 注解，可由按注解发现的 Prometheus 直接采集。

使用 prometheus-operator（例如 kube-prometheus-stack）时，设置 `metrics.serviceMonitor.enabled=true`，Chart 创建同时选中两个 Service 的 ServiceMonitor `felis`；`metrics.serviceMonitor.labels` 为其添加标签，以匹配 Prometheus 的 `serviceMonitorSelector`（kube-prometheus-stack 默认要求 `release: <发布名>`），`metrics.serviceMonitor.interval` 设置采集间隔，默认 30 秒。集群中须已安装 prometheus-operator 的 CRD。参数的修改方法见 [Helm 参数](/reference/configuration#helm-values)，例如：

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  --version <当前 chart 版本> -n felis --reset-then-reuse-values \
  --set metrics.serviceMonitor.enabled=true --set metrics.serviceMonitor.labels.release=kube-prometheus-stack
```

`metrics.enabled=false` 不创建上述 Service、网络策略和 ServiceMonitor，felis-api 和 felis-operator 也不再监听指标端口。

`felis_reaper_worlds_deleted_total` 产生于一次性的世界清理 CronJob，它在采集间隔之前就已退出；没有 pushgateway 时无法采集，应改为查看清理 Pod 的日志或 `world_backups` 表。

### 告警规则 {#alert-rules}

Chart 附带现成的告警规则（源码仓库中的 `charts/felis/files/felis-alerts.yaml`），分为以下几组：

- **控制面**：`felis-operator` 或 `felis-api` 停止或未被采集（`FelisOperatorDown`、`FelisAPIDown`）。
- **服务器**：登录空间或其他系统服务器未运行（`FelisLoginGateDown`、`FelisSystemServerDown`），用户服务器处于 `Failed`（`FelisServerFailed`）。
- **operator 协调**：错误累积（`FelisReconcileErrors`），单次协调超过 3 分钟（`FelisReconcileStuck`）。协调超过 10 分钟时，operator 的存活探测会重启 Pod。
- **世界任务**（需要 kube-state-metrics）：备份、恢复或清理任务失败（`FelisWorldJobFailed`），世界清理 26 小时未成功（`FelisReaperStale`）。
- **构建与启动**：构建失败和启动缓慢。
- **节点**：磁盘和内存阈值，以及 kubelet 的 `DiskPressure` 状态。
- **数据库备份**：超过 26 小时没有新的每日备份包（`FelisDBBackupStale`），或从未记录、未采集到每日备份（`FelisDBBackupMetricMissing`）。
- **登录滥用**：邮件额度、中继失败、限流、账号验证码锁定、登录拒绝率，以及审计记录丢失。

加载规则：

- kube-prometheus-stack 或 prometheus-operator：设置 `metrics.prometheusRule.enabled=true`，Chart 以 PrometheusRule `felis-alerts` 部署规则；`metrics.prometheusRule.labels` 为其添加标签，以匹配 Prometheus 的 `ruleSelector`（kube-prometheus-stack 默认要求 `release: <发布名>`）。规则随 chart 升级而更新。
- 普通 Prometheus：将 `felis-alerts.yaml` 加入 `rule_files`，并可用 `promtool check rules felis-alerts.yaml` 检查规则。升级 Felis 后应换用新版本 chart 中的文件。

规则中的世界任务和节点两组分别依赖 kube-state-metrics 和 node-exporter，未部署时这些规则不会触发。

## 导出审计日志 {#audit-export}

审计记录在超过保留期后被删除，默认保留 365 天。所有者可在「平台设置 → 通知与保留」→「备份与审计保留」中以「审计记录保留天数」覆盖该值（0 表示永久保留，其余为 30 到 3650 天），felis-api 在下一次清理时应用。数据库备份包在其保留期内仍包含旧记录。审计日志的内容见[审计日志](/guide/administration#audit-log)。

在保留期结束前导出需要长期保存的记录。命令在 felis-api 中运行，记录写入标准输出，在主控主机上重定向到文件：

```bash
sudo felis db audit-export -until 2026-01-01 > audit-2025.jsonl
chmod 600 audit-2025.jsonl
```

`-since` 和 `-until` 接受日期（UTC 零点）或 RFC 3339 时间点，导出区间为 `[since, until)`。每行是一条以 JSON 表示的记录，按时间从旧到新排列。记录包含账户、IP 地址等信息，导出文件应妥善保管。

面板中的对应位置是「维护与备份 → 备份」→「导出审计日志」：选择「起始日期（含）」和「截止日期（不含）」（留空表示从最早或至最新的记录），然后选择「下载」。
