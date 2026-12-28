---
title: Operations overview
description: Routine checks, components and data paths, scheduled jobs, rules for platform tasks, and a table of actions in the panel and on the command line.
---

# Operations overview {#operations}

All components of Felis run in k3s on the host. Routine maintenance is done in two places:

- **Admin console** (`https://op.console.<root domain>`, whose sign-in page shows **Operator console**): **Maintenance & Backups** is for status, backups and diagnostics, and **Platform settings** is for changing the configuration. Both are available only to the platform Owner; see [The two addresses of the panel](/en/operations/access#panel-hostnames).
- **Command line of the host**: `sudo felis <command>`, for installation, upgrades, uninstallation and recovery; see the [command line reference](/en/reference/cli).

## Routine checks {#routine-tasks}

After installation:

- set up the [mail service](/en/guide/platform-settings#mail-relay) and make sure that [alert e-mails](/en/operations/monitoring#alerts) arrive;
- set up an [external heartbeat](/en/operations/monitoring#heartbeat) to be notified when the whole host is down;
- set up an [off-site copy](/en/operations/offsite), or regularly [copy backups off the host](/en/operations/backup#copy-off-host).

During operation:

| Frequency | What to check | Location |
| --- | --- | --- |
| Daily | Platform status, alerts and free space | **Platform status** on the dashboard; **Maintenance & Backups → Status** |
| Weekly | Copy backups to another machine by hand (without an off-site copy) | [Copying backups off the host](/en/operations/backup#copy-off-host) |
| Monthly | Available updates | [Upgrading](/en/operations/upgrade#update) |

## Components {#components}

A default installation runs on a single machine: the installer installs k3s on the host and deploys all components of Felis in it. For the overall structure, see [Architecture](/en/reference/architecture#components).

| Component | Runs as | Purpose |
| --- | --- | --- |
| k3s | `k3s.service` on the host | Runs all of the components below |
| felis-api | Deployment `felis-api` | Panel and API |
| felis-operator | Deployment `felis-operator` | Starts, stops and monitors game servers |
| PostgreSQL | Deployment `felis-postgres` | Platform database |
| Image registry | Deployment `registry` | Stores platform images, Java runtimes and built images |
| Download cache | Deployment `felis-artifacts` | Caches the server software that servers download |
| Game proxy (Velocity) | Deployment `felis-velocity`; a DaemonSet with controller high availability | Accepts player connections and forwards them to the servers |
| Login space and lobby | Servers `login` and `lobby` in the `minecraft` namespace | Where players sign in and wait |
| Archive service | Deployment `felis-archive` in the `minecraft` namespace | Stores world backups and archives |
| Node disk sampling | DaemonSet `felis-node-io` | Provides the disk latency shown in the panel |
| Controller watch | DaemonSet `felis-controller-watch`, only with controller high availability | Releases the volumes held by a lost controller |
| Game servers | `minecraft` namespace | Servers created by users |
| Build jobs | `felis-build` namespace | Build server images |
| Cloudflare connector | Deployment `felis-cloudflared` | Exists only with Cloudflare Tunnel |

Components without a stated namespace are in the `felis` namespace.

### Data paths {#paths}

| Path | Content |
| --- | --- |
| `/var/lib/rancher/k3s` | k3s data, container images and all volumes: database, backups, image registry, uploads and worlds |
| `/etc/rancher/k3s` | Admin credentials of k3s, `k3s.yaml`, and the registry settings, `registries.yaml` |
| `/usr/local/bin/felis` | The management command `felis`; see the [command line reference](/en/reference/cli#wrapper) |

For the size of each volume, see [Storage and disks](/en/operations/storage#disk-layout). Configuration and keys are stored in Kubernetes Secrets; see [Secrets](/en/reference/configuration#secrets).

## Scheduled jobs {#scheduled-tasks}

| CronJob | Namespace | Default time | Purpose |
| --- | --- | --- | --- |
| `felis-watchdog` | `felis` | Every 5 minutes | Health checks, alert e-mails and the external heartbeat; see [What the watchdog checks](/en/operations/monitoring#watchdog) |
| `felis-db-backup` | `felis` | Daily at 03:00 | [Backs up the database](/en/operations/backup#database-backups) |
| `felis-build-tools` | `felis` | Daily at 03:45 | Copies the Java runtimes; with custom container images turned on, also copies the build tools and the vulnerability database |
| `felis-update-check` | `felis` | Daily at 04:15 | Checks the [component versions](/en/operations/upgrade#component-versions) |
| `felis-reaper` | `minecraft` | Every 15 minutes | [Cleans up worlds](/en/operations/backup#world-cleanup) and expired backups |
| `felis-offsite` | `felis` | Minute 17 of every hour | Copies backups to the [off-site copy](/en/operations/offsite); does nothing until a bucket has been configured |

Times are in the time zone of the host. The time of the database backup is changed in the panel; see [Time and number of backups](/en/operations/backup#daily-schedule). The times of the other jobs are changed with the [Helm values](/en/reference/configuration#helm-values) `cronjobs.<job>.schedule`, where `<job>` is `watchdog`, `buildTools`, `updateCheck`, `reaper` or `offsite`.

To run a scheduled job immediately and read its log:

```bash
sudo k3s kubectl -n felis create job felis-db-backup-manual-$(date +%s) --from=cronjob/felis-db-backup
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
```

## While the panel restarts {#api-restarts}

Operations such as changing the access method restart the panel, which is then unavailable for a few seconds. An upgrade takes several minutes and disconnects all online players; see [Upgrade steps](/en/operations/upgrade#update). A restart of the host stops all servers. While only the panel restarts:

- Running servers and the players on them are not affected.
- Players whose account was verified within the last 10 minutes can still join. Other players see "Login verification is temporarily unavailable. Please wait and try again."
- Players who are signing in within the login space are retried automatically for up to 60 seconds.
- Players who are waiting for a server to start stay in the queue and are moved in once the panel is back and the server is ready.
- Starting and stopping servers and `/link` have to wait until the panel is back.

If the panel is unavailable for 5 minutes, the watchdog sends an alert; see [A platform service is down](/en/operations/troubleshooting#services-down).

## Rules for platform tasks {#task-rules}

Host actions started under **Maintenance & Backups** and **Platform settings** are called platform tasks:

- Only one task runs at a time. Until it has finished, the panel shows `The host is running "<task>" (started <time>). This action becomes available when it finishes.` While a long task such as a backup of all worlds is running, a lost node can still be isolated.
- Closing the page or losing the connection does not interrupt a task. Open the page again to see its progress and result.
- A restart of the panel interrupts a running task. The interrupted task stays in the list as failed, with its log up to that point. An interrupted rotation of the database password is completed or undone automatically within a minute.
- A failed task may carry a mark. **Change saved** means that the new settings or credentials have been saved, but not every follow-up step finished; see the task log. **State unconfirmed** means that the task was interrupted or lost a connection; check the current state before running it again. Without a mark, the task description and the log tell what happened.
- Every task is recorded in the audit log, with an action starting with `platform.host.` or `platform.node.`. For tasks started on the command line, the actor is `command-line`. A restore of the database or a rebuild from the off-site copy is also recorded in the restored audit log.
- Keys and tokens entered in the panel are not shown in the task log.

The following actions affect users of the platform and are best done at a quiet time:

| Action | Effect |
| --- | --- |
| Changing the access method or the domain | The panel restarts; if the game proxy restarts with it, all players are disconnected |
| Changing the upload storage | The panel restarts |
| Changing the memory of the game proxy | All players are disconnected |
| Restoring the database | The panel is stopped until the restore has finished |

## Panel and command line {#operation-table}

<span id="panel-host-operations"></span>The following actions are carried out by the Owner:

| Action | In the panel | On the command line |
| --- | --- | --- |
| Platform status | **Maintenance & Backups → Status** | `felis status` |
| Alerts and ignored alerts | **Maintenance & Backups → Status → Watchdog alerts** | — |
| Back up, verify and restore the database | **Maintenance & Backups → Backups → Database backups on this host** | [If a restore did not finish](/en/operations/backup#restore-incomplete) |
| Back up all worlds | **Maintenance & Backups → Backups → Back up worlds now** | — |
| Off-site copy | **Maintenance & Backups → Off-site copy** | — |
| Health check | **Maintenance & Backups → Diagnostics → Health check** | `felis doctor` |
| Support bundle | **Maintenance & Backups → Diagnostics → Support bundle** | — |
| Component versions | **Maintenance & Backups → Updates → Component versions** | `felis update` |
| Access method | **Platform settings → Access and security → Access and domain** | — |
| Root domain | **Platform settings → Access and security → Access and domain** | `felis domain check`, `felis domain set` |
| Upload storage | **Platform settings → Access and security → Upload storage** | — |
| Credential rotation | **Platform settings → Access and security → Credential rotation** | [Rotate credentials](/en/reference/configuration#rotate-credentials) |
| Memory of the game proxy | **Platform settings → Access and security → Game proxy** | Helm value `velocity.xmx` |
| System server completion | **Platform settings → Access and security → System server completion** | `felis converge` |
| Mail | **Platform settings → Notifications and retention → Mail delivery** | `[smtp]` in `felis.toml` |
| External heartbeat | **Platform settings → Notifications and retention → Monitoring heartbeat** | — |
| Backup and audit retention | **Platform settings → Notifications and retention → Backup and audit retention** | `[archive]` and `[audit]` in `felis.toml` |
| Approve and isolate nodes | **Platform settings → Distributed** | `felis node approve`, `felis node fence` |

### Command line only {#command-line-only}

- [Installing](/en/guide/deployment#install), [upgrading](/en/operations/upgrade#update) and [uninstalling](/en/operations/uninstall#uninstall)
- Creating a setup link: `felis setup-link`; see [Opening the setup link](/en/guide/deployment#setup-link)
- Restoring access when the Owner cannot sign in: `felis break-glass`; see [Recovering Owner access](/en/operations/owner-recovery#break-glass)
- Adding worker nodes: `felis node token` and `felis node join`; see [Adding worker nodes](/en/guide/distributed#add-workers)
- Changing scheduled jobs and network policies; see [Helm values](/en/reference/configuration#helm-values)
