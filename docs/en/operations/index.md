---
title: Operations overview
description: The components and scheduled tasks that run in a Felis cluster, routine operating tasks, and how operations run from the panel and the command line.
---

# Operations overview {#operations}

This page is for the operators who run a Felis host. It describes what runs in the cluster, where the data lives, which tasks need doing regularly, and which operations are available in the panel and which run on the command line. For installation, see [Installation](/en/guide/deployment#install); for host sizing, see [Requirements](/en/guide/requirements#sizing).

## Components {#components}

The default installation is a single node: the installer installs k3s on the host, then deploys every Felis component into the cluster with Helm. For multi-node deployments, see [Multi-node deployment](/en/guide/distributed#overview); for the overall design, see [Architecture](/en/reference/architecture#components).

| Component | Runs as | Purpose |
| --- | --- | --- |
| k3s | `k3s.service` on the host | The Kubernetes cluster that hosts every component below |
| felis-api | Deployment `felis-api` in the `felis` namespace | The web panel, the public API, and the internal API the game plugins use |
| felis-operator | Deployment `felis-operator` | Starts, stops and watches game servers (MinecraftServer resources) |
| PostgreSQL | Deployment `felis-postgres` | The control-plane database; its data is on the volume `felis-postgres-data` |
| Image registry | Deployment `registry` | The in-cluster registry for platform images, game images and user-built images |
| Game proxy (Velocity) | Deployment `felis-velocity` | Accepts player connections on the node's game port and forwards them to the servers |
| Login space and lobby | MinecraftServer `login` (Limbo) and `lobby` (Paper) in the `minecraft` namespace | Where players arrive after joining |
| Archive service | Deployment `felis-archive` in the `minecraft` namespace | Keeps world backups and cleanup archives |
| Node disk sampler | DaemonSet `felis-node-io` on every node | Serves each node's disk read and write counters to felis-api, from which the panel shows disk latency |
| Game servers | MinecraftServer resources in the `minecraft` namespace | The servers users create |
| Build jobs | Jobs in the `felis-build` namespace | Build server images from submissions |
| Cloudflare connector | Deployment `felis-cloudflared` | Present only when the access method is Cloudflare Tunnel |

The main data locations on the host are listed below. For the size and growth of each volume, see [Storage and disks](/en/operations/storage#disk-layout); for their contents, see [Volumes](/en/reference/configuration#volumes).

| Path | Contents |
| --- | --- |
| `/var/lib/rancher/k3s` | k3s data, container images, and every persistent volume (`storage/`): the database, database bundles, the image registry, uploads, worlds and world archives |
| `/etc/rancher/k3s` | k3s's admin kubeconfig `k3s.yaml` and the registry mirror settings `registries.yaml` |
| `/usr/local/bin/felis` | The administrator command `felis`; see [Command-line reference](/en/reference/cli#wrapper) |

Platform configuration and secrets are kept in Kubernetes Secrets; see [Secrets](/en/reference/configuration#secrets). The admin kubeconfig is readable by root only, so run kubectl commands on the host as `sudo k3s kubectl`.

## Scheduled tasks {#scheduled-tasks}

Besides the long-running components above, the chart creates these CronJobs. Times follow the host's time zone and can be changed with the Helm values `cronjobs.<task>.schedule`; see [Helm values](/en/reference/configuration#helm-values). The time of the daily database backup can also be changed in the panel; see [Daily backup schedule](/en/operations/backup#daily-schedule).

| CronJob | Namespace | Default schedule | Purpose |
| --- | --- | --- | --- |
| `felis-watchdog` | `felis` | Every 5 minutes | Health checks, alert mail and the external heartbeat; see [Watchdog](/en/operations/monitoring#watchdog) |
| `felis-db-backup` | `felis` | Daily at 03:00 | Creates a database bundle; see [Database backups](/en/operations/backup#database-backups) |
| `felis-update-check` | `felis` | Daily at 04:15 | Records a component version check; see [Component versions](/en/operations/upgrade#component-versions) |
| `felis-build-tools` | `felis` | Daily at 03:45 | Copies the Java runtimes servers need into the in-cluster registry; while [Custom container images](/en/guide/administration#runtime-mode) is enabled it also copies BuildKit, Trivy and its vulnerability database, and it copies them once immediately when the feature is turned on |
| `felis-reaper` | `minecraft` | Every 15 minutes | Deletes expired world backups and archives and deletes idle worlds; see [World cleanup](/en/operations/backup#world-cleanup) |

The installer runs `felis-build-tools`, `felis-db-backup` and `felis-update-check` once before the installation ends. Before an upgrade, the chart also runs a database backup (labelled `pre-migrate`), and the upgrade stops when it fails.

To check the components and scheduled tasks:

```bash
sudo felis status
sudo k3s kubectl -n minecraft get pods,cronjobs
```

To run a scheduled task once by hand and read its log:

```bash
sudo k3s kubectl -n felis create job felis-db-backup-manual-$(date +%s) --from=cronjob/felis-db-backup
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
```

### While the control plane restarts {#api-restarts}

felis-api runs as a single replica with the Recreate strategy: the old pod stops before the new one starts. During an upgrade, a node restart or a pod crash, the API is unavailable until the new pod is ready, normally for a few seconds. During that time:

- Players already on a server stay there, and game servers keep running.
- A player leaving the login space or joining a server by its address is admitted when felis-api confirmed their account link within the last 10 minutes; everyone else is told that login verification is temporarily unavailable.
- The login space retries a new login for up to 60 seconds and tells the player it is retrying, so a short restart only delays the login.
- Wakes, server stops, `/link` and panel actions wait for the API.
- If the game proxy restarts in that window, it routes by its cached server list until a refresh succeeds (every 15 seconds).

During a longer outage the proxy logs `server list refresh failed ... keeping current registrations`, then `still failing: ...`, and `server list refresh recovered after ...` once the API is back. The watchdog sends an alert once `deployment/felis-api` has been unavailable for 5 minutes.

## Routine tasks {#routine-tasks}

| Task | How often | Where |
| --- | --- | --- |
| Check the platform status, open alerts and disk usage | Daily | The **Platform status** bar on the Dashboard; **Maintenance & Backups → Status** |
| Confirm that alert mail is delivered: a mail relay is configured and the Owner's address is verified | Once after installation, then whenever the mail settings change | [Alert mail](/en/operations/monitoring#alerts), [Mail relay](/en/operations/monitoring#mail-relay) |
| Set up the external heartbeat, so that you hear when the whole host goes down | Once after installation | [External heartbeat](/en/operations/monitoring#heartbeat) |
| Copy the database bundles off the host | Weekly | [Database backups](/en/operations/backup#database-backups) |
| Review available updates and upgrade | Monthly or per release | [Upgrading](/en/operations/upgrade#update) |
| Export audit records before they pass their retention | According to the retention | [Exporting the audit log](/en/operations/monitoring#audit-export) |

## Operations run from the panel {#panel-host-operations}

The Owner can run the following operations on the operator console, under **Maintenance & Backups** (`/admin/updates`) and **Platform settings** (`/admin/platform`). felis-api runs unprivileged and changes the cluster only through the Kubernetes permissions granted to its ServiceAccount.

### Task rules {#task-rules}

- One platform task runs at a time. Until it finishes, a new request is answered with `409 node_operation_busy`, and the panel shows "Another host task is running. This action becomes available when it finishes."
- Platform tasks accept a fixed list of operations and validate every parameter. They offer no general command execution.
- Every task is recorded in the audit log under `platform.host.*`; node operations are recorded under `platform.node.*`.
- Some tasks can also be started on the controller host with `sudo felis`. Root on the host authorizes them, and the audit log records `command-line` as the actor; see the [CLI reference](/en/reference/cli#wrapper).
- Keys and tokens entered in the panel (bucket keys, the Cloudflare Tunnel token) are written only to the matching Secret. They never appear in the task log or an API response.
- The stage, log and result of each task stay readable in the panel. Losing the panel connection does not stop a task.

### Operation table {#operation-table}

| Operation | Panel location | Command line |
| --- | --- | --- |
| Cluster status: nodes, memory, control-plane components and the game proxy | **Maintenance & Backups → Status** | `felis status` |
| Read watchdog alerts, hold alert mail or ignore a single alert | **Maintenance & Backups → Status** → **Watchdog alerts** | See [Watchdog](/en/operations/monitoring#watchdog) |
| Back up the database now | **Maintenance & Backups → Backups** → **Control-plane database backup** → **Back up now** | See [Database backups](/en/operations/backup#bundle-schedule) |
| Verify, restore and delete database bundles | **Maintenance & Backups → Backups** → **Database backups on this host** | See [Managing bundles in the panel](/en/operations/backup#manage-bundles) |
| Time and number kept of the daily database backup | **Maintenance & Backups → Backups** → **Database backups on this host** → **Daily backup schedule** | Helm value `cronjobs.dbBackup.schedule` |
| Back up all or selected worlds | **Maintenance & Backups → Backups** → **Back up worlds now** | See [Back up every world](/en/operations/backup#backup-now) |
| Health check | **Maintenance & Backups → Diagnostics** → **Health check** | `felis doctor` |
| Create a support bundle | **Maintenance & Backups → Diagnostics** → **Support bundle** | — |
| Audit log export | **Maintenance & Backups → Backups** → **Export audit log** | — |
| Component versions | **Maintenance & Backups → Updates** → **Component versions** | `felis update` |
| Access method: direct, own reverse proxy, Cloudflare Tunnel | **Platform settings → Access and security** → **Access and domain** → **Apply access method** | — |
| Checking and changing the root domain | **Platform settings → Access and security** → **Access and domain** → **Root domain**: **Check current domain**, **Change domain** | `felis domain check`, `felis domain set` |
| Upload storage: the upload volume or an S3-compatible bucket | **Platform settings → Access and security** → **Upload storage** → **Apply storage** | — |
| Rotating the generated tokens, the forwarding secret and the database password | **Platform settings → Access and security** → **Credential rotation** | See [Rotating credentials](/en/reference/configuration#rotate-credentials) |
| The game proxy's heap ceiling | **Platform settings → Access and security** → **Game proxy** | Helm value `velocity.xmx` |
| System server completion | **Platform settings → Access and security** → **System server completion** → **Run completion** | `felis converge` |
| Mail relay | **Platform settings → Notifications and retention** → **Mail delivery** | `[smtp]` in `felis.toml` |
| External heartbeat URL | **Platform settings → Notifications and retention** → **Monitoring heartbeat** | — |
| Backup and audit retention | **Platform settings → Notifications and retention** → **Backup and audit retention** | `[archive]` and `[audit]` in `felis.toml` |
| Approving and fencing worker nodes | **Platform settings → Distributed** → **Nodes** | `felis node approve`, `felis node fence` |
| A server's forwarding mode | The server's **Settings** → **Forwarding mode** → **Change forwarding** | See [Forwarding mode](/en/guide/servers#forwarding-mode) |

::: warning
Changing the access method, the domain or the upload storage restarts the panel; changing the game proxy's heap ceiling restarts the proxy and disconnects every player; restoring the database stops the panel and the operator until the restore ends. Read the matching page first, for example [Changing the root domain](/en/operations/access#change-domain) and [Restoring the database](/en/operations/backup#restore-database).
:::

The Dashboard shows the Owner a **Platform status** bar: open alerts, the newest database backup and the disk with the least free space, each linking to the matching tab.

## Command-line-only operations {#command-line-only}

The panel does not offer the following:

- **Installation and upgrades**: the first installation, rerunning the install command, and upgrading to a new version; see [Upgrading](/en/operations/upgrade#update).
- **Helm values**: storage sizes, scheduled tasks other than the daily database backup, and network policies; see [Helm values](/en/reference/configuration#helm-values).
- **`felis setup-link`**, which issues the setup link that creates the first Owner. Until then nobody can sign in to the panel.
- **`felis break-glass`**, which restores access when no Owner can sign in and therefore does not depend on the panel; see [Emergency access](/en/operations/access#break-glass).
- **Joining worker nodes**: create a join token on the controller and run `felis node join` on the worker; see [Adding worker nodes](/en/guide/distributed#add-workers).
- **Uninstalling**; see [Uninstall and reinstall](/en/operations/uninstall#uninstall).

For the full usage of each command, see [Command-line reference](/en/reference/cli#wrapper).
