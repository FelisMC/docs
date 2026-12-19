---
title: Monitoring and alerts
description: Platform status and health checks, the watchdog and its alert mail, the mail relay, the external heartbeat, metrics and alert rules, and audit log export.
---

# Monitoring and alerts {#monitoring}

This page is for operators. It explains how to read the state of Felis, what the watchdog checks and how it sends alerts, how to configure the mail relay and the external heartbeat, how to connect Felis to an existing Prometheus, and how to export the audit log. To troubleshoot by symptom, see [Troubleshooting](/en/operations/troubleshooting#first-steps).

Every installation deploys the watchdog CronJob `felis-watchdog`, which mails the Owners when something breaks, with no monitoring stack needed. The metrics and alert rules further down are for deployments that also run their own Prometheus.

## Server resource sampling {#server-resource-metrics}

The metrics-server bundled with k3s supplies per-server CPU and memory values to the console and server list. Sampling queries PodMetrics only in the Minecraft namespace; felis-api does not need cluster-scoped node metrics permissions. See [Resource usage](/en/guide/servers#resource-usage) for the interface.

When the values are missing, check that metrics-server is running:

```bash
sudo k3s kubectl -n kube-system get deployment metrics-server
sudo k3s kubectl top pods -n minecraft
```

## Status and health checks {#diagnostics}

The following two commands run as root on the controller host. They only read state, change nothing and send no mail, so they are safe to run at any time.

**`sudo felis status`** lists the Pods, Services and CronJobs of the `felis` namespace, to confirm that the control-plane components are ready and when each scheduled task last ran.

**`sudo felis doctor`** runs every watchdog check in felis-api with the parameters of the watchdog CronJob, and also checks whether that CronJob is suspended or its last run failed, whether alerts can be delivered (a mail relay and an Owner with a verified address) and whether the heartbeat URL works. It prints one line per area: `✓` fine, `!` warnings, `✗` something critical, `-` not checked and why, and each finding says where to look next:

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

It exits 1 when it found anything and 0 otherwise, so a script can run it. `felis doctor` sends no mail, pings no heartbeat and leaves the watchdog's state alone; an alert it shows is mailed by the watchdog's next regular run, on the watchdog's delays.

**Maintenance & Backups → Diagnostics** → **Health check** in the panel runs the same checks as a platform task and lists the results by area with where to look next, with no need to sign in to the host.

The state of the database backups is also shown on the **Control-plane database backup** card under **Maintenance & Backups → Backups** ([Checking freshness](/en/operations/backup#verify-bundle)).

## Watchdog {#watchdog}

The watchdog runs from the CronJob `felis-watchdog`, every 5 minutes by default; the schedule is the Helm value `cronjobs.watchdog.schedule`. Its state between runs is kept on the volume `felis-watchdog`, and it sends alert mail once a condition has lasted for the time in the table:

| Check | Mailed after | Severity |
| --- | --- | --- |
| The control-plane Deployment `felis-postgres`, `felis-api`, `felis-operator` or `registry` is missing or has no available pod | 5 min | Critical |
| The game proxy `felis-velocity` has no available pod; with controller high availability, a proxy unavailable on some controllers raises a warning | 5 min | Critical |
| The Kubernetes API is unreachable; the cluster checks below are then unknown and keep their state | 5 min | Critical |
| The login space should run and is not `Running` | 10 min | Critical |
| Another system server (the lobby) should run and is not `Running` | 10 min | Warning |
| A user server is in `Failed` | 5 min | Warning |
| A running server has no recent successful disk usage scan, so its disk quota is not enforced (for example because its node has no room to run a scan; see [Disk usage and quota](/en/guide/servers#disk-quota)) | 15 min | Warning |
| A backup, restore or world cleanup job failed in the last 24 hours | At once, once | Warning |
| The world cleanup CronJob last succeeded more than 26 hours ago | At once | Warning |
| A node is `NotReady`, or the kubelet reports disk, memory or PID pressure | 5 min (pressure: 2 min) | Critical |
| The kubelet certificate on a Ready node, or the API server certificate on a controller, expires within 30 days (critical within 7 days or once expired; see [k3s certificates are about to expire](/en/operations/troubleshooting#k3s-certificates)) | At once | Warning |
| The network policy `felis-server-egress` does not deny a node its own address, so servers are held back from starting (see [The host's address changed](/en/operations/troubleshooting#host-address-changed)) | 5 min | Critical |
| PostgreSQL is unreachable | 3 min | Critical |
| The newest daily database bundle recorded in the database is more than 26 hours old, or none exists; a later manual bundle does not clear it | 10 min | Critical |
| The build scan vulnerability database in the registry has not been refreshed for 72 hours | 10 min | Warning |
| The filesystem holding the k3s data directory on the watchdog's node has less than 15% free (less than 5%: critical) | 15 min (critical: 5 min) | Warning |
| Less than 10% of memory is available on the watchdog's node | 15 min | Warning |
| The system clock is not synchronized by NTP | 30 min | Warning |
| The watchdog's state file did not parse and was moved aside (`watchdog/state`) | At once, once | Warning |

Since the watchdog runs at 5-minute intervals, a mail can go out up to one interval later than the table says. For address, clock and disk problems, see [Troubleshooting](/en/operations/troubleshooting#host-address-changed).

```bash
sudo k3s kubectl -n felis get cronjob felis-watchdog                                   # last schedule and success
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=watchdog --tail=40       # every check of the latest runs
sudo k3s kubectl -n felis create job felis-watchdog-$(date +%s) --from=cronjob/felis-watchdog   # run once now
```

A healthy run logs `every check passed`. Otherwise it logs one line per finding, and the mail's subject once one is sent. The CronJob keeps its last 3 successful and 3 failed runs.

### When the watchdog itself fails {#watchdog-failures}

When a run fails (a `felis.toml` that no longer loads, a mail that could not be sent, or a state that could not be saved), its Job ends as failed, and the watchdog cannot mail about it. `sudo felis doctor` reports a suspended CronJob, a CronJob that never ran, and a last run that did not succeed (`watchdog/cronjob`). With an external heartbeat configured, a run whose mail failed or whose state did not save reports to the heartbeat's `/fail` endpoint; when a run fails before it pings, or stops being scheduled, the pings stop and the monitoring service alerts once the grace time runs out ([External heartbeat](#heartbeat)).

A state file that does not parse is renamed to `state.json.unreadable-<Unix time>`. The run starts from a fresh state and mails `watchdog/state` once. The fresh state has lost the open alerts' history, so each problem still present is mailed again as new.

## Alert mail {#alerts}

The watchdog mails by these rules:

- **Recipients** are the verified email addresses of all enabled Owner accounts. An Owner verifies their address under **Account → Email Verification**.
- **The relay** is the one sign-in codes use: the relay the Owner saved in the panel, read from the database on each run; see [Mail relay](#mail-relay).
- **One mail per run at most**, holding everything that came due: new problems, a daily reminder for each problem still open, and a resolved notice once a problem has stayed gone for 10 minutes. A condition that heals before its delay is never mailed; one that turns critical is mailed again at once.
- **Mail still goes out while the database is down**: the watchdog caches the relay in use, its password and the recipient list in its state, and a run that cannot read the database keeps mailing through the relay and recipients the last good run cached.

With no relay or no Owner with a verified address, each alert is written to the log only, and while an alert is undelivered each run reports to the heartbeat's `/fail` endpoint if a heartbeat is configured. A fresh installation starts in this state, and the `alerting` line of `sudo felis doctor` names what is missing. After installation, configure a relay in the panel and verify the Owner's address.

### Reading, holding and ignoring alerts in the panel {#alerts-in-panel}

**Watchdog alerts** on **Maintenance & Backups → Status** lists the alerts still open at the watchdog's latest run, with when each first appeared and when it was mailed. The Owner can:

- **Hold alert mail** for 1, 4 or 24 hours. While mail is held, the watchdog sends no alert mail, the checks keep running, and the alerts are still listed in the panel; this suits planned maintenance. **Resume alert mail** ends the hold early.
- **Ignore** a single alert: an ignored check keeps running but is not mailed and does not count as an open alert. After **Restore alerts**, an alert still open is mailed under the usual rules.

These settings are kept in the ConfigMap `felis-watchdog`, which the watchdog reads on every run and into which it writes the open alerts for the panel, so the alerts in the panel lag reality by at most one run interval. Both actions are recorded in the audit log as `platform.host.quiet`, `platform.host.alert-ignore` and `platform.host.alert-restore`. An installation with the Helm value `cronjobs.watchdog.enabled=false` does not offer them.

## Mail relay {#mail-relay}

The mail relay sends sign-in codes, email verification and identity confirmation codes, notices, the world cleanup's warnings, watchdog alerts and the emergency console's codes. The relay is configured on the **Mail delivery** card under **Platform settings → Notifications and retention** and stored in the database, and every sender picks it up without a restart: felis-api reads it at most every 15 seconds, and the world cleanup, the watchdog and the emergency console at their next run. The card shows which source is in force.

To configure the relay in the panel:

1. Open **Platform settings → Notifications and retention** → **Mail delivery**.
2. Enter the **Server host**, **Port**, **Sender address**, **User name**, **Password** and **Hourly mail cap**, and review **Require an encrypted connection**.
3. Optionally select **Send test message**, which sends one message through the relay as typed to the Owner's verified address (or to the sender address when there is none).
4. Select **Check and save**. Felis first sends a test message to the sender address and saves only once the relay has accepted it; the check cannot be skipped.

| Setting | Rules |
| --- | --- |
| Port | 25, 465, 587 (STARTTLS, recommended) and 2525 only. felis-api reaches the relay from inside the cluster, and any other port is refused |
| Sender address | A plain address without a display name. It must be a sending identity your mail provider has authorized, or the provider rejects the mail at delivery |
| Require an encrypted connection | On by default. When on, a relay on a port other than 465 that does not offer STARTTLS is refused, and so is a relay whose certificate does not verify. When off, the connection is still encrypted when the relay supports it, and a self-signed certificate is accepted. Turn it off only for a server reached over a trusted internal network |
| Hourly mail cap | The installation-wide mail budget; 0 means the default of 120, and up to a quarter of it may go out at once. Keep it at or below your mail provider's limit |
| Password | Never sent back to the panel and never written to the audit log; the card shows only that one is saved, and an empty field keeps it unless the server, port or user name changes, which requires entering it again. The password is stored in the database, so it travels in the database bundles |

A failed check names its stage: `smtp_unreachable`, `smtp_tls`, `smtp_auth`, `smtp_sender_refused`, `smtp_recipient_refused`, otherwise `smtp_failed`. The relay's own text is written to the felis-api log only. felis-api refuses to connect to link-local, unspecified and multicast addresses (checked after DNS resolution); such a relay answers `smtp_unreachable`.

**Revert to install-time settings** clears the panel relay; a Helm installation has no install-time relay, so no mail can be sent afterwards. A save made against a relay someone else changed since the card loaded answers `409 mail_settings_changed`. The audit actions are `smtp.updated` and `smtp.cleared`.

::: warning
With no relay at all, email sign-in, operator console sign-in and email verification answer `503 mail_unavailable`. Users can sign in with a passkey only, and watchdog alerts go to the log only. Configure a relay soon after installation.
:::

For mail delivery problems, see [Mail and alert problems](/en/operations/troubleshooting#mail-problems).

## External heartbeat {#heartbeat}

A controller host that is off, a watchdog CronJob that stopped being scheduled, a watchdog that fails before it can mail: Felis reports none of these about itself. An external heartbeat covers them. Every watchdog run pings a check at an outside monitoring service (Healthchecks.io, or one that follows its API), and that service notifies you when the pings stop.

1. Create a check at the monitoring service with a period of 5 minutes and a grace time of 15 minutes.
2. In the panel, under **Platform settings → Notifications and retention** → **Monitoring heartbeat**, enter the **Heartbeat URL** and select **Save heartbeat URL**. The next watchdog run uses it.

The URL's path is the check's key, so the panel and the log show only its scheme and host. The URL is stored in the database; each run reads it and caches it in the watchdog's state, so runs while the database is down still ping it. **Remove heartbeat URL** clears the URL; the monitoring service then alerts on the missing pings, so pause the check there as well. The audit actions for saving and removing are `platform.heartbeat` and `platform.heartbeat.clear`.

| The run | Ping |
| --- | --- |
| Its alerts reached the Owners (mailed, or nothing due) | `GET <url>` |
| An alert is open and reaches no one (no relay or no verified address), the mail failed, or the state did not save | `POST <url>/fail`, with the reason and the findings in the body |
| The previous row's case while [alert mail is paused](#alerts-in-panel) | `GET <url>` |

A URL with a query string (`?`) has no `/fail` endpoint, so a failing run sends no ping and the service alerts once the grace time runs out. A ping that times out (10 seconds) or gets a non-2xx answer logs `felis watchdog: heartbeat: ...`; the run's exit status stays that of its checks and its mail.

## Metrics and alert rules {#metrics}

### Metrics {#metric-list}

- `felis_servers_total`: the number of managed servers.
- `felis_server_phase{server,role,phase,desired}`: 1 for each server's current phase. `role` is `login` or `lobby` for system servers and empty for user servers. `desired` tells a server that is down on purpose from one that failed to come up.
- `felis_build_info{component,version}`: 1 on the process serving it (`operator` or `api`); its absence means that process is down.
- `felis_start_duration_seconds`: a histogram, observed once per start when readiness is first reached. A start that never completes contributes nothing, so missing observations are themselves the sign that starts are hanging.
- `felis_image_build_failures_total`: increments when a build job fails.
- `felis_reaper_worlds_deleted_total`: increments when a world volume is actually deleted after its backup; a spike means worlds crossed the idle limit, so check that player join events are being reported.
- `felis_db_backup_last_success_timestamp_seconds{label}` and `felis_db_backup_last_size_bytes{label}`: the completion time (Unix seconds) and size of the newest control-plane database bundle, by bundle label (`daily` for the daily backup, `manual` for a manual one, `pre-migrate` and `pre-restore` for the bundles taken before an upgrade or a restore). felis-api reads the backup record in the database on every scrape and offers neither series until a backup is recorded.
- `felis_http_requests_total{face,method,route,code}` and `felis_http_request_duration_seconds{face,route}`: every API request, by the route pattern it matched (such as `/api/v1/servers/{name}/status`; `unmatched` when no route serves the path). `face` is `internal` or `external`. Log streams count as requests but stay out of the latency histogram. A rise in `code=~"5.."` on one route narrows a failure to one handler; a rise in `route="unmatched"` usually means someone is scanning.
- felis-api's Go runtime and process series (`go_*`, `process_*`): goroutines, heap and open file descriptors. Goroutines that climb without falling back usually mean log streams or uploads that never end.
- `go_sql_*{db_name="felis"}`: the API's database connection pool. It is capped at 25 connections, and every connection runs with `statement_timeout=15s` and `idle_in_transaction_session_timeout=60s` unless the `[database] url` sets its own. `go_sql_in_use_connections` sitting at `go_sql_max_open_connections` while `go_sql_wait_count_total` climbs means requests are queueing for a connection; look for a slow query or a lock (`SELECT pid, state, wait_event, query FROM pg_stat_activity`). A statement cut off by the limit logs `canceling statement due to statement timeout`.
- Sign-in series: `felis_mail_total`, `felis_rate_limited_total`, `felis_auth_otp_lockouts_total`, `felis_auth_failures_total`, `felis_sessions_revoked_total` and `felis_audit_write_failures_total`.

The API also writes one logfmt access-log line per request, with `face`, `method`, `route`, `path`, `status`, `duration_ms`, `bytes`, `request_id` (the id in every error response) and `principal` (the user id, once signed in). Successful probes and scrapes are left out.

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'msg=request' | grep 'status=5'
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'request_id=<id from the error>'
```

The game plugins' calls are the `face="internal"` series, one route per kind of call:

```text
sum by (route, code) (rate(felis_http_requests_total{face="internal", route="/api/v1/internal/servers/{name}/join-event"}[5m]))
sum by (route, code) (rate(felis_http_requests_total{face="internal", route="/api/v1/internal/servers/{name}/wake"}[5m]))
histogram_quantile(0.95, sum by (le, route) (rate(felis_http_request_duration_seconds_bucket{face="internal"}[5m])))
```

A call that never reached felis-api (refused, reset or timed out) is missing from those series; the caller counts it. The game proxy logs one line per active 10 minutes, and `/felis` at the proxy console prints the totals since start:

```bash
sudo k3s kubectl -n felis logs deploy/felis-velocity | grep 'Felis: last 10 min'
# Felis: last 10 min: felis-api calls=412 (no answer=0, 4xx=3, 5xx=0, retried=0), avg=18 ms, max=240 ms,
#   busy refusals=0, join-events failed=0, join-events dropped=0, transfers failed=0,
#   server-list refreshes failed=0, waiting now=0
sudo k3s kubectl -n felis logs deploy/felis-velocity | grep 'server list refresh'
sudo k3s kubectl -n minecraft logs login-0 | grep 'link status poll'
```

`no answer` rising while `felis_http_requests_total` stays flat means the path to the internal API is broken (a network policy, the Service, or the API pod). `busy refusals` or `join-events dropped` above zero means felis-api answers more slowly than the proxy's pool of 8 threads can absorb. A server-list refresh or link-status outage logs a warning when it starts, the failure count every 5 minutes while it lasts, and an info line when it recovers.

### Scraping {#scraping}

The series come from two processes, and the chart gives each a ClusterIP Service that serves only `/metrics`:

| Service | Port | Series |
| --- | --- | --- |
| `felis-operator-metrics` | 8080 | `felis_servers_total`, `felis_server_phase`, `felis_start_duration_seconds`, `felis_build_info{component="operator"}`, and controller-runtime's `controller_runtime_reconcile_*` and `workqueue_*` series |
| `felis-api-metrics` | 9090 | `felis_build_info{component="api"}`, the `felis_http_*`, `go_*`/`process_*` and `go_sql_*` series, `felis_image_build_failures_total`, the database backup series and the sign-in series above |

Neither port requires authentication. The chart also creates the network policies `felis-operator-metrics-ingress` and `felis-api-metrics-ingress`, which admit to these ports only the namespaces whose labels match `metrics.scraperNamespaceLabels`; the default `kubernetes.io/metadata.name: monitoring` matches a namespace named `monitoring`, so change it when Prometheus runs elsewhere. Both Services carry the `prometheus.io/scrape`, `prometheus.io/port` and `prometheus.io/path` annotations for a Prometheus that discovers targets by annotation.

With prometheus-operator (for example kube-prometheus-stack), set `metrics.serviceMonitor.enabled=true` and the chart creates the ServiceMonitor `felis`, which selects both Services; `metrics.serviceMonitor.labels` adds labels to match Prometheus's `serviceMonitorSelector` (kube-prometheus-stack requires `release: <release name>` by default), and `metrics.serviceMonitor.interval` sets the scrape interval, 30 seconds by default. The prometheus-operator CRDs must already be installed. For how to change values, see [Helm values](/en/reference/configuration#helm-values), for example:

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  --version <current chart version> -n felis --reset-then-reuse-values \
  --set metrics.serviceMonitor.enabled=true --set metrics.serviceMonitor.labels.release=kube-prometheus-stack
```

With `metrics.enabled=false` the chart creates none of these Services, network policies or ServiceMonitor, and felis-api and felis-operator listen on no metrics port.

`felis_reaper_worlds_deleted_total` is produced inside the one-shot world cleanup CronJob, which exits long before any scrape interval; without a pushgateway it cannot be scraped. Read the cleanup pod's log or the `world_backups` table instead.

### Alert rules {#alert-rules}

The chart ships ready-made alert rules (`charts/felis/files/felis-alerts.yaml` in the source repository) in these groups:

- **Control plane**: `felis-operator` or `felis-api` down or not scraped (`FelisOperatorDown`, `FelisAPIDown`).
- **Servers**: the login space or another system server not running (`FelisLoginGateDown`, `FelisSystemServerDown`), and a user server in `Failed` (`FelisServerFailed`).
- **Operator reconcile**: errors piling up (`FelisReconcileErrors`), and a pass stuck past 3 minutes (`FelisReconcileStuck`). The operator's liveness probe restarts a pod whose pass runs past 10 minutes.
- **World jobs** (needs kube-state-metrics): a failed backup, restore or cleanup job (`FelisWorldJobFailed`), and a world cleanup that has not succeeded for 26 hours (`FelisReaperStale`).
- **Builds and starts**: build failures and slow starts.
- **Node**: disk and memory thresholds, and the kubelet `DiskPressure` condition.
- **Database backups**: no new daily bundle for 26 hours (`FelisDBBackupStale`), or no daily backup recorded or scraped at all (`FelisDBBackupMetricMissing`).
- **Sign-in abuse**: the mail budget, relay failures, throttled floods, account code locks and the refused sign-in rate, plus lost audit records.

To load the rules:

- kube-prometheus-stack or prometheus-operator: set `metrics.prometheusRule.enabled=true` and the chart deploys the rules as the PrometheusRule `felis-alerts`; `metrics.prometheusRule.labels` adds labels to match Prometheus's `ruleSelector` (kube-prometheus-stack requires `release: <release name>` by default). The rules follow each chart upgrade.
- Plain Prometheus: add `felis-alerts.yaml` to `rule_files`, and check it with `promtool check rules felis-alerts.yaml`. Take the file from the new chart after each Felis upgrade.

The world job and node groups depend on kube-state-metrics and node-exporter; without them those rules never fire.

## Exporting the audit log {#audit-export}

Audit records are deleted once they pass their retention, 365 days by default. The Owner can override it under **Platform settings → Notifications and retention** → **Backup and audit retention** with **Days audit rows are kept** (0 keeps every record, otherwise 30 to 3650 days), which felis-api applies at its next cleanup. Database bundles still hold older records for as long as the bundles are kept. For what the audit log contains, see [Audit log](/en/guide/administration#audit-log).

To keep records past the retention, export them before they go. The command runs in felis-api and writes the records to standard output; redirect them to a file on the controller host:

```bash
sudo felis db audit-export -until 2026-01-01 > audit-2025.jsonl
chmod 600 audit-2025.jsonl
```

`-since` and `-until` take a date (UTC midnight) or an RFC 3339 instant; the exported range is `[since, until)`. Each line is one record as JSON, oldest first. The records hold accounts, IP addresses and the like, so keep the file safe.

In the panel, use **Maintenance & Backups → Backups** → **Export audit log**: choose **From (inclusive)** and **To (exclusive)** (leave a date empty to export from the oldest or to the newest record), then select **Download**.
