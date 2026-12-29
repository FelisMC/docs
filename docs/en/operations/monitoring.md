---
title: Monitoring and alerts
description: Check whether the platform works, receive alert e-mails and external heartbeat notifications, connect Felis to Prometheus, and export the audit log.
---

# Monitoring and alerts {#monitoring}

Felis has a built-in watchdog that checks the platform every 5 minutes and sends an e-mail to the Owner when something is wrong. No separate monitoring system is needed. An existing Prometheus can also collect the [metrics](#metrics) of the platform.

## Checking the platform status {#diagnostics}

**If the panel opens:**

- **Platform status** on the dashboard shows the number of open alerts, the latest database backup and the free disk space.
- **Maintenance & Backups → Status** shows the memory and disk of the host, the state of each component, and the **Watchdog alerts**.
- Under **Maintenance & Backups → Diagnostics → Health check**, select **Run health check** to run all checks immediately. It lists problems and where to look next.

**If the panel does not open**, run this on the host:

```bash
sudo felis status    # State of the components and servers
sudo felis logs      # Log of the panel backend
```

If the panel backend (`felis-api`) is shown as `Running`, also run all checks:

```bash
sudo felis doctor    # Lists problems and where to look next
```

These commands only read the state. They change nothing and send no e-mail. In the output of `felis doctor`, `✓` means normal, `!` a warning, `✗` critical, and `-` not checked; the last line gives the number of problems. If it finds a problem, the exit code is 1, which can be used in scripts. Without a mail service, alerting is listed as not checked and does not affect the exit code.

## Receiving alert e-mails {#alerts}

::: warning No alerts are sent after installation by default
Until the two steps below are complete, alerts are only written to the log and shown in the panel, and no e-mails are sent.
:::

1. Set up the [mail service](/en/guide/platform-settings#mail-relay).
2. The Owner verifies their e-mail address under **Account → Email Verification**.

Then select **Send test message** under **Platform settings → Notifications and retention → Mail delivery**, and make sure that it arrives. Problems that are still open are sent at the next check. Problems that ended before that, and failed jobs whose records have been removed, are not sent.

Alerts are sent only to an Owner with a verified e-mail address. Admins do not receive them. Each check sends at most one e-mail, which contains new problems, daily reminders of open problems, and problems that have been solved. Problems that disappear by themselves within the [waiting time](#watchdog) below are not sent. Problems and advice are given in Chinese and in English.

Repeated failures of the same scheduled job form one alert. Failed backups or restores of the world of one server are mailed at most once a day and stay listed in the panel for a day.

Notifications about crashes and failed starts are set for each server separately; see [E-mail notifications](/en/guide/server-settings#notifications).

### Holding or ignoring alerts {#alerts-in-panel}

Open **Maintenance & Backups → Status → Watchdog alerts**. If the mail service is not configured or the e-mail address of the Owner is not verified, a notice says so, and alerts are only listed here.

- **Planned maintenance**: hold alert e-mails for 1, 4 or 24 hours. Checks continue, and alerts are still shown in the panel. Select **Resume alert mail** to end the hold early. After the hold, an e-mail reports the problems that are still open and the jobs that failed during the hold.
- **Known problem**: select **Ignore** to stop the e-mails for this alert, also when the same scheduled job fails again later. Select **Restore alerts** to undo this.

## External heartbeat {#heartbeat}

If the host is shut down or loses its network connection, Felis cannot send e-mails itself. The external heartbeat is watched by a service outside the host, which sends a notification when the heartbeat stops.

1. Create a check at [Healthchecks.io](https://healthchecks.io) or a compatible service, with a period of 5 minutes and a grace time of 15 minutes, and copy its address.
2. Open **Platform settings → Notifications and retention → Monitoring heartbeat**, enter the **Heartbeat URL**, and select **Save heartbeat URL**.
3. Wait 5 minutes and make sure that the monitoring service has received a heartbeat.

If an alert e-mail cannot be delivered, Felis also reports a failure to this service. Setting up both the heartbeat and the mail service is therefore recommended.

Before planned downtime, pause the check at the monitoring service. After selecting **Remove heartbeat URL**, also delete the check there.

### How the heartbeat reports {#heartbeat-requests}

| Case | Request |
| --- | --- |
| No alerts, or the alert e-mail has been delivered | `GET <address>` |
| There are alerts that could not be delivered | `POST <address>/fail`, with the reason in the body |
| Alert e-mails are on hold | `GET <address>` |

If the address contains query parameters (`?`), no failure is reported, and the monitoring service sends its notification after the grace time. Treat the address like a key. The panel and the logs show only its protocol and host name.

## Mail relay {#mail-relay}

The mail relay sends sign-in codes, alerts and notifications. For the steps, see [Mail service](/en/guide/platform-settings#mail-relay).

Without a mail relay, sign-in with e-mail codes, verification of e-mail addresses and all e-mail notifications are unavailable. Passkeys, TOTP and the password of the Owner still work.

If the check fails when the settings are saved, use the error code:

| Error code | Meaning | Solution |
| --- | --- | --- |
| `smtp_unreachable` | The mail server cannot be reached | Check the server host and port. Many cloud providers block port 25; use 587 or 465 |
| `smtp_tls` | The encrypted connection failed | Check the port and the certificate |
| `smtp_auth` | The username or password is wrong | Enter an authorization code (app password) and turn on SMTP in the settings of the mailbox |
| `smtp_auth_unencrypted` | The connection is not encrypted, so Felis does not send the username and password | Use port 465 or a server that supports STARTTLS. If the relay needs no sign-in, clear the username |
| `smtp_sender_refused` | The sender address is not authorised | Use a sender address that is allowed for this account |
| `smtp_recipient_refused` | The recipient of the test message was refused. When the settings are saved, the test message goes to the sender address | Make sure that the sender address belongs to the SMTP account and can receive mail |
| `smtp_failed` | Another error | Run `sudo felis logs` to see the answer of the mail server |

For other issues, see [E-mails do not arrive](/en/operations/troubleshooting#mail-problems).

## Exporting the audit log {#audit-export}

Audit records are kept for 365 days by default. To keep them longer, choose the dates under **Maintenance & Backups → Backups → Audit log export** and download them, or export them on the host:

```bash
sudo felis db audit-export -until 2026-01-01 > audit-2025.jsonl
chmod 600 audit-2025.jsonl
```

Dates are in UTC. The start date is included and the end date is excluded. The records contain accounts and IP addresses, so store them safely. For details, see [Audit log](/en/guide/platform-settings#audit-log).

## What the watchdog checks {#watchdog}

An e-mail is sent when a problem has lasted for the waiting time in the table:

| Check | Waiting time | Severity |
| --- | --- | --- |
| The database is unavailable | 3 minutes | Critical |
| The panel, database, operator or image registry is not running | 5 minutes | Critical |
| The game proxy is not running (with [controller high availability](/en/guide/distributed#controller-ha), not running on some of the controllers) | 5 minutes | Critical (warning) |
| The Kubernetes API is unavailable | 5 minutes | Critical |
| The login space is not running | 10 minutes | Critical |
| The lobby is not running | 10 minutes | Warning |
| A server of a user has failed to start | 5 minutes | Warning |
| The disk usage of a running server has not been measured completely for more than 15 minutes, so its [disk quota](/en/guide/server-resources#disk-quota) cannot be checked | 10 minutes | Warning |
| A backup, restore or world cleanup job has failed. This includes an automatic backup, task backup or [failover replica](/en/guide/distributed#world-replicas) of a running server that was given up because copying the world took longer than 5 minutes, or because it could not be confirmed that saving stayed off during the copy. The alert ends when a later run of the same scheduled job succeeds | Immediately | Warning |
| World cleanup has not succeeded for more than 26 hours | 10 minutes | Warning |
| The last run of a scheduled job is dated ahead of the [system clock](/en/operations/troubleshooting#clock), and the job does not run again before that time | 15 minutes | Critical |
| There are [damaged world backups](/en/operations/backup#store-maintenance) | Immediately | Warning |
| The world backups have reached the [backup store cap](/en/operations/backup#retention) | 10 minutes | Warning |
| The daily database backup has not succeeded for more than 26 hours (checked from 26 hours after the installation) | 10 minutes | Critical |
| The [off-site copy](/en/operations/offsite#offsite-status) has not succeeded for more than 12 hours | 10 minutes | Warning |
| Free disk space is below 15% (below 10%) | 15 minutes (5 minutes) | Warning (critical) |
| Less than 15% (less than 10%) of the inodes are free | 15 minutes (5 minutes) | Warning (critical) |
| Available memory is below 10% | 15 minutes | Warning |
| A node is not ready, or is short of disk space, memory or process IDs | 2–5 minutes | Critical |
| A k3s certificate expires within 30 days (7 days) | Immediately | Warning (critical) |
| [The address of the host has changed](/en/operations/troubleshooting#host-address-changed), and new servers are not started | 5 minutes | Critical |
| The vulnerability database for images has not been updated for more than 72 hours | 10 minutes | Warning |
| The system clock is not synchronised | 30 minutes | Warning |
| The clocks of two nodes differ by 90 seconds or more | 5 minutes | Critical |

No e-mail is sent when the login space has been stopped by hand. If the player entry policy needs it, `felis doctor` and the health check in the panel show the warning "the login space is stopped: players who have to sign in or wait there cannot join". Start it under **Admin → Login & lobby** (**Login space** when the lobby is off).

As the checks run every 5 minutes, an e-mail can arrive up to 5 minutes after the waiting time. Disk and memory are checked only on the host where the watchdog runs. The disks checked are the system disk and the disk that holds the platform data. Where `/var` is a partition of its own, the entry named `/` shows the usage of the partition that holds `/var`, and the root partition is not checked.

To see how the watchdog runs, or to run it immediately:

```bash
sudo k3s kubectl -n felis get cronjob felis-watchdog
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=watchdog --tail=40
sudo k3s kubectl -n felis create job felis-watchdog-$(date +%s) --from=cronjob/felis-watchdog
```

The interval is set by the Helm value `cronjobs.watchdog.schedule`. The host memory and disk figures in the panel come from the last run of the watchdog, are shown with the time of the measurement, and are hidden once that run is more than 2 hours old.

### If the watchdog itself fails {#watchdog-failures}

If the watchdog cannot run, it cannot send e-mails. With an [external heartbeat](#heartbeat), the heartbeat stops and the monitoring service sends a notification. `sudo felis doctor` reports whether the watchdog is suspended, has never run, or failed the last time.

If the database is unavailable, the watchdog uses the mail settings and recipients saved during its last successful run, and can still send alerts. With [controller high availability](/en/guide/distributed#controller-ha), the watchdog keeps running on the other controllers after any one of them is lost.

## Metrics and alert rules {#metrics}

This section is for environments in which Prometheus is already deployed.

### Collecting metrics {#scraping}

| Service | Port | Content |
| --- | --- | --- |
| `felis-api-metrics` | 9090 | Panel and API, database connections, database backups, sign-ins and mail |
| `felis-operator-metrics` | 8080 | Server states and start times |

Both are in the `felis` namespace, use the path `/metrics` and need no authentication. Only the namespace called `monitoring` can reach them. If Prometheus is in another namespace, change the Helm value `metrics.scraperNamespaceLabels`.

- **Prometheus with discovery by annotations**: both Services already have `prometheus.io/*` annotations. No other settings are needed.
- **prometheus-operator and kube-prometheus-stack**: enable the ServiceMonitor and the alert rules:

  ```bash
  sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
    --version <current chart version> -n felis --reset-then-reuse-values \
    --set metrics.serviceMonitor.enabled=true \
    --set metrics.serviceMonitor.labels.release=kube-prometheus-stack \
    --set metrics.prometheusRule.enabled=true \
    --set metrics.prometheusRule.labels.release=kube-prometheus-stack
  ```

  `labels.release` must match the selector of Prometheus, which is usually the release name of kube-prometheus-stack.

Set `metrics.enabled=false` to turn off all metrics. For how to change Helm values, see [Helm values](/en/reference/configuration#helm-values).

### Main metrics {#metric-list}

| Metric | Meaning |
| --- | --- |
| `felis_servers_total` | Number of servers |
| `felis_server_phase{server,role,phase,desired}` | Current state of each server. `desired` tells a server that was stopped on purpose from one that failed to start |
| `felis_start_duration_seconds` | Time a server takes to start. Servers that do not start produce no data |
| `felis_build_info{component,version}` | Version of a component. If it is missing, the component is not running |
| `felis_db_backup_last_success_timestamp_seconds{label}` | Time of the last successful database backup |
| `felis_db_backup_last_size_bytes{label}` | Size of the last database backup |
| `felis_image_build_failures_total` | Number of failed image builds |
| `felis_http_requests_total{face,method,route,code}` | Number of API requests. `face="internal"` are calls from the game plugins |
| `felis_http_request_duration_seconds{face,route}` | API response time |
| `felis_mail_total`, `felis_rate_limited_total`, `felis_auth_failures_total`, `felis_auth_otp_lockouts_total`, `felis_sessions_revoked_total`, `felis_audit_write_failures_total` | Mail, rate limiting, failed sign-ins, locked codes, revoked sessions and failed audit writes |
| `go_sql_*{db_name="felis"}` | Database connection pool, with up to 25 connections. If `go_sql_wait_count_total` keeps growing, there are too few connections |
| `go_*`, `process_*` | Runtime metrics of the panel process |

The label `result` of `felis_mail_total` has these values:

| Value | Meaning |
| --- | --- |
| `sent` | Accepted by the mail server |
| `failed` | Sending failed |
| `throttled` | The hourly sending limit of the platform is used up |
| `limited` | One network, server or account has reached its own limit, or the sending queue is full |

`felis_audit_write_failures_total` counts only audit records that are lost for good. While the database is unavailable, audit records are kept in memory and written once it is back; they are not counted. In the log of `felis-api`, records that are kept are marked `audit: kept`, and lost ones `audit: lost`.

`felis_reaper_worlds_deleted_total` comes from a one-time job and cannot be collected once the job has finished. Read the log of the cleanup job instead.

### Alert rules {#alert-rules}

The chart includes the alert rules `charts/felis/files/felis-alerts.yaml`. They cover a stopped panel or operator, problems with the login space and servers, failed world jobs, failed builds, slow starts, low disk space and memory, overdue database backups, scheduled jobs dated ahead of the clock, failed mail and audit writes, and sign-in abuse.

- **prometheus-operator**: set `metrics.prometheusRule.enabled=true`. The rules are updated with every upgrade.
- **Plain Prometheus**: add the file to `rule_files`, and replace it with the file of the new version after each upgrade of Felis.

The rules for world jobs and nodes need kube-state-metrics and node-exporter respectively.

### Request logs {#request-logs}

The API writes one log line for each request. To find a request by the request ID in an error message of the panel:

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'request_id=<request ID>'
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'msg=request' | grep 'status=5'
```

The game proxy logs statistics of its communication with the API every 10 minutes. If `no answer` increases, the connection between the proxy and the API is interrupted. If `busy refusals` is greater than 0, the API responds too slowly:

```bash
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=velocity --tail=-1 | grep 'Felis: last 10 min'
```

### CPU and memory data of servers {#server-resource-metrics}

The CPU and memory data shown in the panel for each server comes from the metrics-server included with k3s. If no data is shown, check whether it is running:

```bash
sudo k3s kubectl -n kube-system get deployment metrics-server
sudo k3s kubectl top pods -n minecraft
```

If it is not running, or stays not ready for a long time, restart it:

```bash
sudo k3s kubectl -n kube-system rollout restart deployment metrics-server
```

If only the servers on one worker node have no data, allow 10250/tcp from the controller in the security group and firewall of that worker node. On a worker node with firewalld or ufw, run its [install command](/en/guide/distributed#add-worker-steps) again and the installer adds the rule.
