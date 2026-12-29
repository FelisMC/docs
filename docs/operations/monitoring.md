---
title: 监控与告警
description: 查看平台是否正常、接收告警邮件与外部心跳通知、将 Felis 接入 Prometheus，以及导出审计日志。
---

# 监控与告警 {#monitoring}

Felis 自带看门狗，每 5 分钟检查一次平台，出现问题时向所有者发送邮件，无需另外部署监控系统。已有 Prometheus 时，也可以接入平台的[指标](#metrics)。

## 检查平台状态 {#diagnostics}

**面板可以打开时：**

- 仪表盘的「平台状态」栏显示未解除的告警数量、最近一次数据库备份与剩余磁盘空间。
- 「维护与备份 → 状态」显示主机的内存与磁盘、各组件的状态，以及「看门狗告警」。
- 「维护与备份 → 诊断 → 健康检查」选择「执行健康检查」，立即执行全部检查，并列出问题与排查方向。

**面板无法打开时**，在主机上执行：

```bash
sudo felis status    # 各组件与服务器的状态
sudo felis logs      # 面板后端服务的日志
```

面板的后端服务（`felis-api`）显示为 `Running` 时，再执行全部检查：

```bash
sudo felis doctor    # 列出问题与排查方向
```

以上命令只读取状态，不修改任何内容，也不发送邮件。`felis doctor` 的输出中，`✓` 表示正常，`!` 表示警告，`✗` 表示严重，`-` 表示未检查，最后一行为问题总数；发现问题时退出码为 1，可用于脚本。没有配置邮件服务时，告警一项显示为未检查，不影响退出码。

## 接收告警邮件 {#alerts}

::: warning 安装后默认不发送告警
完成以下两步之前，告警只写入日志并显示在面板中，不会发送邮件。
:::

1. [配置邮件服务](/guide/platform-settings#mail-relay)。
2. 所有者在「账户 → 邮箱验证」中验证自己的邮箱。

完成后，在「平台设置 → 通知与保留 → 邮件服务」中选择「发送测试邮件」，确认可以收到。尚未解决的问题在下一次检查时发送；此前已经恢复的问题与记录已清除的失败任务不会补发。

告警只发送给已验证邮箱的所有者，管理员不会收到。每次检查最多发送一封邮件，汇总新出现的问题、未解决问题的每日提醒，以及已解决的问题。在下文[等待时长](#watchdog)内自行恢复的问题不会发送。邮件中的问题说明与处理建议同时提供中文与英文。

同一定时任务多次失败时，合并为一项告警。同一服务器的世界备份或恢复任务失败时，每天最多发送一次邮件，并在面板中保留一天。

服务器崩溃、启动失败等通知由各服务器单独设置，见[邮件通知](/guide/server-settings#notifications)。

### 暂停或忽略告警 {#alerts-in-panel}

打开「维护与备份 → 状态 → 看门狗告警」。尚未配置邮件服务，或所有者的邮箱尚未验证时，此处显示提示，告警仅在面板中列出。

- **计划维护**：暂停告警邮件 1、4 或 24 小时。检查照常进行，告警仍显示在面板中。选择「恢复告警邮件」可提前结束。暂停结束后，尚未解决的问题与暂停期间失败的任务通过邮件发送。
- **已知问题**：选择「忽略」后，该项告警不再发送邮件，定时任务之后再次失败时同样不发送。选择「恢复提醒」可取消忽略。

## 外部心跳 {#heartbeat}

主机关机或断网时，Felis 无法自行发送邮件。外部心跳由主机之外的服务监测，心跳停止时由该服务发出通知。

1. 在 [Healthchecks.io](https://healthchecks.io) 或兼容的服务中创建检查，周期设为 5 分钟，宽限期设为 15 分钟，并复制其地址。
2. 打开「平台设置 → 通知与保留 → 监控心跳」，填写「心跳地址」，选择「保存心跳地址」。
3. 等待 5 分钟，确认监控服务已收到心跳。

告警邮件无法送达时，Felis 也会向该服务报告失败，因此建议同时设置心跳与邮件。

计划内停机前，在监控服务中暂停该检查。选择「移除心跳地址」后，同时在监控服务中删除该检查。

### 心跳的报告方式 {#heartbeat-requests}

| 情况 | 请求 |
| --- | --- |
| 没有告警，或告警邮件已送达 | `GET <地址>` |
| 存在未送达的告警 | `POST <地址>/fail`，内容包含原因 |
| 告警邮件处于暂停期间 | `GET <地址>` |

地址带有查询参数（`?`）时不发送失败报告，由监控服务在宽限期结束后告警。地址相当于密钥，面板与日志中只显示协议与主机名。

## 邮件中继 {#mail-relay}

邮件中继用于发送登录验证码、告警与各类通知，设置步骤见[配置邮件服务](/guide/platform-settings#mail-relay)。

没有配置邮件中继时，邮箱验证码登录、邮箱验证与所有邮件通知均不可用；Passkey、TOTP 与所有者密码仍可登录。

保存时提示检查失败，按错误码处理：

| 错误码 | 含义 | 处理方法 |
| --- | --- | --- |
| `smtp_unreachable` | 无法连接邮件服务器 | 核对服务器地址与端口。许多云服务商封锁 25 端口，改用 587 或 465 |
| `smtp_tls` | 加密连接失败 | 核对端口与证书 |
| `smtp_auth` | 用户名或密码错误 | 填写授权码（应用专用密码），并在邮箱设置中开启 SMTP 服务 |
| `smtp_auth_unencrypted` | 连接未加密，Felis 不发送用户名与密码 | 改用 465 端口或支持 STARTTLS 的服务器；中继无需登录时，清空用户名 |
| `smtp_sender_refused` | 发件地址未获授权 | 使用该账户允许的发件地址 |
| `smtp_recipient_refused` | 测试邮件的收件地址被拒绝。保存时，测试邮件发往发件地址 | 确认发件地址属于该 SMTP 账户，并且可以收信 |
| `smtp_failed` | 其他错误 | 执行 `sudo felis logs` 查看邮件服务器返回的内容 |

其他问题见[邮件无法送达](/operations/troubleshooting#mail-problems)。

## 导出审计日志 {#audit-export}

审计记录默认保留 365 天。需要长期保存时，在「维护与备份 → 备份 → 导出审计日志」中选择日期后下载，或在主机上导出：

```bash
sudo felis db audit-export -until 2026-01-01 > audit-2025.jsonl
chmod 600 audit-2025.jsonl
```

日期按 UTC 计算，包含起始日期，不包含截止日期。记录包含账户与 IP 地址，请妥善保管。详见[审计日志](/guide/platform-settings#audit-log)。

## 看门狗的检查项目 {#watchdog}

问题持续达到表中的等待时长后发送邮件：

| 检查 | 等待时长 | 级别 |
| --- | --- | --- |
| 数据库不可用 | 3 分钟 | 严重 |
| 面板、数据库、operator 或镜像仓库没有运行 | 5 分钟 | 严重 |
| 游戏代理没有运行（[主控高可用](/guide/distributed#controller-ha)下仅部分主控没有运行） | 5 分钟 | 严重（警告） |
| Kubernetes API 不可用 | 5 分钟 | 严重 |
| 登录空间没有运行 | 10 分钟 | 严重 |
| 大厅没有运行 | 10 分钟 | 警告 |
| 用户的服务器启动失败 | 5 分钟 | 警告 |
| 运行中的服务器的磁盘用量超过 15 分钟未能完整统计，无法核对[磁盘配额](/guide/server-resources#disk-quota) | 10 分钟 | 警告 |
| 备份、恢复或世界清理任务失败，包括运行中服务器的自动备份、计划任务备份或[故障切换副本](/guide/distributed#world-replicas)因复制世界超过 5 分钟，或无法确认复制期间自动保存始终关闭而放弃。同一定时任务之后执行成功时，告警解除 | 立即 | 警告 |
| 世界清理超过 26 小时没有成功 | 10 分钟 | 警告 |
| 定时任务上次运行的时间晚于[系统时间](/operations/troubleshooting#clock)，在该时间之前不会再次运行 | 15 分钟 | 严重 |
| 存在[已损坏的世界备份](/operations/backup#store-maintenance) | 立即 | 警告 |
| 世界备份达到[备份存储上限](/operations/backup#retention) | 10 分钟 | 警告 |
| 每日数据库备份超过 26 小时没有成功（平台安装满 26 小时后开始检查） | 10 分钟 | 严重 |
| [异地副本](/operations/offsite#offsite-status)超过 12 小时没有成功同步 | 10 分钟 | 警告 |
| 剩余磁盘空间低于 15%（低于 10%） | 15 分钟（5 分钟） | 警告（严重） |
| 剩余 inode 低于 15%（低于 10%） | 15 分钟（5 分钟） | 警告（严重） |
| 可用内存低于 10% | 15 分钟 | 警告 |
| 节点未就绪，或磁盘、内存、进程数量不足 | 2–5 分钟 | 严重 |
| k3s 证书将在 30 天内过期（7 天内） | 立即 | 警告（严重） |
| [主机地址发生变化](/operations/troubleshooting#host-address-changed)，新的服务器暂不启动 | 5 分钟 | 严重 |
| 镜像漏洞库超过 72 小时没有更新 | 10 分钟 | 警告 |
| 系统时钟未同步 | 30 分钟 | 警告 |
| 节点之间的系统时间相差 90 秒以上 | 5 分钟 | 严重 |

登录空间被手动停止时不发送邮件。玩家进入策略需要登录空间时，`felis doctor` 与面板的健康检查显示警告「登录空间已停止，需要登录或等待的玩家无法进入」，在「管理 → 登录与大厅」（未启用大厅时为「登录空间」）中将其启动。

由于每 5 分钟检查一次，邮件最多比等待时长晚 5 分钟。磁盘与内存只检查看门狗所在的主机，磁盘包括系统盘与保存平台数据的磁盘。`/var` 为独立分区时，名称为 `/` 的一项表示 `/var` 所在分区的用量，根分区不在检查范围内。

查看看门狗的运行情况，或立即运行一次：

```bash
sudo k3s kubectl -n felis get cronjob felis-watchdog
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=watchdog --tail=40
sudo k3s kubectl -n felis create job felis-watchdog-$(date +%s) --from=cronjob/felis-watchdog
```

运行间隔由 Helm 参数 `cronjobs.watchdog.schedule` 决定。面板显示的主机内存与磁盘数据来自看门狗最近一次运行，并注明测量时间；该次运行距今超过 2 小时时不再显示。

### 看门狗自身故障 {#watchdog-failures}

看门狗无法运行时不能发送邮件。设置[外部心跳](#heartbeat)后，心跳停止，由监控服务通知。`sudo felis doctor` 会报告看门狗被暂停、从未运行或最近一次运行失败。

数据库不可用时，看门狗使用上一次成功运行时保存的邮件设置与收件人，仍可发送告警。使用[主控高可用](/guide/distributed#controller-ha)时，任意一台主控失联后，看门狗在其他主控上继续运行。

## 指标与告警规则 {#metrics}

本节适用于已部署 Prometheus 的环境。

### 采集指标 {#scraping}

| Service | 端口 | 内容 |
| --- | --- | --- |
| `felis-api-metrics` | 9090 | 面板与 API、数据库连接、数据库备份、登录与邮件 |
| `felis-operator-metrics` | 8080 | 服务器状态与启动耗时 |

两者均位于 `felis` 命名空间，路径为 `/metrics`，无需认证，只允许名为 `monitoring` 的命名空间访问。Prometheus 位于其他命名空间时，修改 Helm 参数 `metrics.scraperNamespaceLabels`。

- **按注解发现的 Prometheus**：两个 Service 已带有 `prometheus.io/*` 注解，无需其他设置。
- **prometheus-operator 与 kube-prometheus-stack**：启用 ServiceMonitor 与告警规则：

  ```bash
  sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
    --version <当前 chart 版本> -n felis --reset-then-reuse-values \
    --set metrics.serviceMonitor.enabled=true \
    --set metrics.serviceMonitor.labels.release=kube-prometheus-stack \
    --set metrics.prometheusRule.enabled=true \
    --set metrics.prometheusRule.labels.release=kube-prometheus-stack
  ```

  `labels.release` 须与 Prometheus 的选择条件一致，通常为 kube-prometheus-stack 的发布名称。

设置 `metrics.enabled=false` 可停用全部指标。Helm 参数的修改方法见[Helm 参数](/reference/configuration#helm-values)。

### 主要指标 {#metric-list}

| 指标 | 含义 |
| --- | --- |
| `felis_servers_total` | 服务器数量 |
| `felis_server_phase{server,role,phase,desired}` | 每台服务器的当前状态。`desired` 用于区分主动停止与启动失败 |
| `felis_start_duration_seconds` | 服务器启动耗时。未能启动的服务器不产生数据 |
| `felis_build_info{component,version}` | 组件的版本。缺失表示该组件没有运行 |
| `felis_db_backup_last_success_timestamp_seconds{label}` | 最近一次数据库备份的完成时间 |
| `felis_db_backup_last_size_bytes{label}` | 最近一次数据库备份的大小 |
| `felis_image_build_failures_total` | 镜像构建失败次数 |
| `felis_http_requests_total{face,method,route,code}` | API 请求数。`face="internal"` 为游戏插件的调用 |
| `felis_http_request_duration_seconds{face,route}` | API 响应耗时 |
| `felis_mail_total`、`felis_rate_limited_total`、`felis_auth_failures_total`、`felis_auth_otp_lockouts_total`、`felis_sessions_revoked_total`、`felis_audit_write_failures_total` | 邮件、限流、登录失败、验证码锁定、会话撤销与审计写入失败 |
| `go_sql_*{db_name="felis"}` | 数据库连接池，上限 25 个连接。`go_sql_wait_count_total` 持续增长表示连接不足 |
| `go_*`、`process_*` | 面板进程的运行时指标 |

`felis_mail_total` 的标签 `result` 有以下取值：

| 取值 | 含义 |
| --- | --- |
| `sent` | 已由邮件服务器接收 |
| `failed` | 发送失败 |
| `throttled` | 平台每小时的发送上限已用尽 |
| `limited` | 同一网络、服务器或账户达到各自的上限，或发送队列已满 |

`felis_audit_write_failures_total` 只统计永久丢失的审计记录。数据库不可用期间，审计记录暂存在内存中，数据库恢复后写入，不计入该指标。在 `felis-api` 的日志中，暂存的记录标为 `audit: kept`，丢失的记录标为 `audit: lost`。

`felis_reaper_worlds_deleted_total` 由一次性任务产生，运行结束后即无法采集，应改为查看清理任务的日志。

### 告警规则 {#alert-rules}

chart 附带告警规则文件 `charts/felis/files/felis-alerts.yaml`，涵盖面板与 operator 停止、登录空间与服务器异常、世界任务失败、构建失败、启动缓慢、磁盘与内存不足、数据库备份过期、定时任务的时间晚于系统时间、邮件与审计写入失败，以及登录滥用。

- **prometheus-operator**：设置 `metrics.prometheusRule.enabled=true`，规则随升级自动更新。
- **普通 Prometheus**：将该文件加入 `rule_files`，升级 Felis 后换用新版本中的文件。

世界任务与节点相关的规则分别需要 kube-state-metrics 与 node-exporter。

### 请求日志 {#request-logs}

API 为每个请求记录一行日志。根据面板错误信息中的请求编号查找：

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'request_id=<请求编号>'
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'msg=request' | grep 'status=5'
```

游戏代理每 10 分钟记录一次与 API 通信的统计。`no answer` 增加，表示代理与 API 之间的连接中断；`busy refusals` 大于 0，表示 API 响应过慢：

```bash
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=velocity --tail=-1 | grep 'Felis: last 10 min'
```

### 服务器的 CPU 与内存数据 {#server-resource-metrics}

面板中各服务器的 CPU 与内存数据来自 k3s 自带的 metrics-server。数据不显示时，检查其是否运行：

```bash
sudo k3s kubectl -n kube-system get deployment metrics-server
sudo k3s kubectl top pods -n minecraft
```

没有运行或长时间未就绪时，将其重启：

```bash
sudo k3s kubectl -n kube-system rollout restart deployment metrics-server
```

只有某个工作节点上的服务器没有数据时，在该工作节点的安全组与防火墙中对主控放行 10250/tcp。启用了 firewalld 或 ufw 的工作节点可以重新运行其[安装命令](/guide/distributed#add-worker-steps)，由安装器添加规则。
