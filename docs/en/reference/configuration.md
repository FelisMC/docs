---
title: Configuration reference
description: Installer options, Helm values, the sections and keys of felis.toml, the Secrets and volumes Felis uses, and the precedence of panel settings.
---

# Configuration reference {#configuration}

This page lists the commonly used settings of Felis: the options of the install command, the Helm values, the sections and keys of `felis.toml`, the Secrets and volumes Felis uses, and the settings saved in the panel with their precedence. It is for operators who install, configure and maintain Felis.

## Where settings live {#overview}

Felis configuration has four layers:

- **Installer options**: the flags and environment variables of the install command, which choose the release channel and the k3s and Helm versions; see [Installer options](#installer-variables).
- **Helm values**: the values of the Felis chart, which decide the images, storage sizes, scheduled tasks and network policies; see [Helm values](#helm-values).
- **`felis.toml`**: the platform configuration file, kept in the Secret `felis-config`; see [felis.toml](#felis-toml).
- **Settings saved in the panel**: kept in the database. When the panel and `felis.toml` configure the same thing, the panel's value wins; see [Panel settings and precedence](#panel-settings-precedence).

## Installer options {#installer-variables}

The flags and environment variables of the install command are listed under [Installer options](/en/guide/deployment#installer-variables). Every run of the installer deploys the chart with `helm upgrade --install --reset-then-reuse-values`, keeping the Helm values set earlier, and passes only the public address of the host, the game servers' egress deny list, `velocity.lobbyEula=true` with `--accept-eula`, `downloads.httpsProxy` when the install command sets `https_proxy`, `downloads.dockerMirror` when the host has a mirror of Docker Hub, and the multi-node values once the cluster has a worker node or highly available controllers.

## Helm values {#helm-values}

| Value | Default | Description |
| --- | --- | --- |
| `domain` | Empty | The root domain at first install. When empty, the panel is reached by the host's address. After installation the panel manages it; see [Setting or changing the root domain](/en/operations/access#change-domain). |
| `access.mode` | `local` | The access method at first install: `local`, `reverse-proxy` or `cloudflare`. After installation the panel manages it; see [Access methods](/en/operations/access#access-methods). |
| `access.panelNodePort` | `30443` | The HTTPS NodePort of the panel and the API. |
| `access.publicAddress` | Empty | The public IPv4 address used in panel links when no domain is set. The installer option `--public-ip` sets it. With `none`, the node address is used. |
| `access.detectedAddress` | Empty | The public address that the installer reads from the cloud provider, used when `access.publicAddress` is empty; see [Public address](/en/guide/requirements#public-address). Every run of the installer updates it, so it is not set by hand. With highly available controllers, the installer leaves it unchanged. |
| `storageClassName` | Empty | The StorageClass of the persistent volumes; empty uses the cluster default (`local-path` on k3s). |
| `postgres.storageSize` | `10Gi` | The size the database volume requests. The volume sizes in this table take effect at the first installation; see [Volume sizes](/en/operations/storage#volume-sizes). |
| `postgres.upgradeFrom` | A PostgreSQL 17 image | An image of each older major version, keyed by major version. Before the database moves to a new major version, the matching image dumps the data; see [PostgreSQL major versions](/en/operations/upgrade#postgresql-major). |
| `registry.storageSize` | `20Gi` | The size the image registry volume requests. |
| `uploads.enabled`, `uploads.storageSize` | `true`, `5Gi` | Whether to create the upload volume, and the size it requests. |
| `backups.enabled`, `backups.storageSize` | `true`, `20Gi` | Whether to create the backup volumes. The database backup volume and the world archive volume each request this size. |
| `artifacts.enabled`, `artifacts.storageGi` | `true`, `10` | Whether to deploy the server software download cache `felis-artifacts`, and the size its volume requests, as a whole number of GiB without a unit. When the cache is unavailable, servers download from upstream directly. |
| `artifacts.cacheGi` | Empty | The space the download cache may use, as a whole number of GiB without a unit. Empty means the same as `artifacts.storageGi`; it can be changed at any time. Once the cache fills 90% of it, the least recently used files are evicted. |
| `velocity.enabled` | `true` | Whether to deploy the game proxy, the login space and the lobby. |
| `velocity.gamePort` | `25565` | The port the game proxy listens on at the node. |
| `velocity.image`, `velocity.loginImage`, `velocity.lobbyImage` | Empty | The images of the game proxy, the login space and the lobby. When empty, the official images matching the Felis version are used. When felis-api starts, it moves the login space and the lobby to the images set here while they still run a Felis image; one switched to another image in the panel keeps that image, and follows the value again once the value names the same image. |
| `velocity.xmx` | `512M` | The game proxy's heap ceiling. Once a ceiling is set in the panel, the panel's value applies; see [Game proxy memory](/en/guide/requirements#proxy-heap). |
| `velocity.lobbyEula` | `false` | Accepts the Minecraft EULA and starts the lobby at install time, the same as the install command's `--accept-eula`. |
| `cronjobs.<task>.enabled`, `cronjobs.<task>.schedule` | See [Scheduled tasks](/en/operations/#scheduled-tasks) | The switch and cron expression of the scheduled tasks `dbBackup`, `watchdog`, `updateCheck`, `buildTools`, `reaper` and `offsite`. `dbBackup` also needs `backups.enabled`. Once the daily database backup time is set in the panel, `cronjobs.dbBackup.schedule` no longer applies; see [Time and number of backups](/en/operations/backup#daily-schedule). |
| `downloads.httpsProxy` | Empty | The proxy used to download server software, mods, Java runtimes and build tools and to check for new versions, for example `http://192.168.1.10:7890`. Pods in the cluster must be able to reach it. The installer sets it when the install command sets `https_proxy`, and it is kept in the Secret `felis-download-proxy`; see [Install through a proxy](/en/guide/deployment#proxy). |
| `downloads.dockerMirror` | Empty | The mirror of Docker Hub asked first when the Java runtimes and build tools are copied, for example `https://mirror.example.com`. Pods in the cluster must be able to reach it. It is set with the installer option `--docker-mirror`; see [Use a registry mirror](/en/guide/deployment#registry-mirrors). |
| `networkPolicies.serverEgressAllowCIDRs` | Empty | Additional ranges game servers may reach; see [Network isolation](/en/reference/architecture#network-isolation). |
| `networkPolicies.clusterCIDRs` | `10.42.0.0/16`, `10.43.0.0/16` | The Pod and Service networks of the cluster, in which [programs](/en/guide/programs#network) cannot reach the components of the platform. Change them if k3s uses other networks. |
| `networkPolicies.velocityCIDRs` | Empty | Additional ranges that may reach game server port 25565, such as a proxy outside the cluster. |
| `networkPolicies.packageSourceCIDRs` | Empty | External package source ranges build Pods may reach. When empty, build Pods cannot reach the internet. |
| `networkPolicies.registryNodeCIDRs` | Empty | Node addresses that may pull images from the in-cluster image registry. The installer fills them in once the cluster has a worker node. |
| `metrics.enabled` | `true` | Opens the metrics ports of felis-api and felis-operator and creates the Services `felis-api-metrics` and `felis-operator-metrics`; see [Collecting metrics](/en/operations/monitoring#scraping). |
| `metrics.scraperNamespaceLabels` | `kubernetes.io/metadata.name: monitoring` | The labels of the namespaces that may reach the metrics ports. |
| `metrics.serviceMonitor.enabled`, `.labels`, `.interval` | `false`, Empty, `30s` | Whether to create a prometheus-operator ServiceMonitor, and its labels and scrape interval. |
| `metrics.prometheusRule.enabled`, `.labels` | `false`, Empty | Whether to deploy the alert rules as the PrometheusRule `felis-alerts`, and its labels; see [Alert rules](/en/operations/monitoring#alert-rules). |
| `distributed.enabled` | `false` | Turns on multi-node mode, which needs `backups.enabled`. The installer turns it on once the cluster has a worker node; see [Adding worker nodes](/en/guide/distributed#add-workers). |
| `distributed.controllerNode` | Empty | The name of the controller node. When empty, the node the control-plane Pods run on is used. |
| `controllerHA.enabled` | `false` | Turns on controller high availability; requires `distributed.enabled` and works only in a fresh installation. The installer turns it on for controllers installed with `--ha`; see [Controller high availability](/en/guide/distributed#controller-ha). |
| `controllerHA.storageClassName` | `felis-replicated` | The name of the replicated storage class the chart creates on Longhorn, used by the control-plane volumes and the worlds of the login space and the lobby. |
| `controlPlane.requireControlPlaneNode` | `true` | Pins the control-plane workloads to the controller node. |

For the remaining values, see [values.yaml](https://github.com/FelisMC/Felis/blob/main/charts/felis/values.yaml).

To change a value, look up the current chart version first, then change only the values you need with `--reset-then-reuse-values`:

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm list -n felis
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  --version <the version after felis- in the CHART column> -n felis --reset-then-reuse-values --set velocity.xmx=1G
```

Write list values in braces inside single quotes, separated by commas. Each change replaces the whole list, so include every address. For example, to let game servers reach a database in the local network:

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  --version <the version after felis- in the CHART column> -n felis --reset-then-reuse-values \
  --set 'networkPolicies.serverEgressAllowCIDRs={192.168.1.10/32}'
```

In this value, enter only the address of the target host (`/32`). If a range contains the address of the Felis host or a worker node, servers cannot start.

Changed values stay in effect when the install command runs again and after upgrades.

## felis.toml {#felis-toml}

The platform configuration is a TOML file kept in the Secret `felis-config` in the `felis` namespace (key `felis.toml`), mounted and read by felis-api, the operator and the scheduled tasks. At first install, the chart generates the file from the Helm values; after that the panel maintains it, and neither upgrades nor rollbacks change its contents.

The `minecraft` namespace holds another copy, read by the backup, restore and export jobs and the reaper in that namespace. This copy connects to the database as the narrowed role `felis_jobs`, which can reach only the tables those jobs use and cannot read account credentials or sessions. The chart and felis-api update this copy whenever they write the configuration.

### Editing rules {#editing-rules}

- Settings the panel can change (access method, root domain, upload storage, mail relay, authentication sources, retention) should be changed in the panel.
- Other settings must be edited by hand; see [Editing by hand](#manual-edit).
- Unknown keys are refused. A misspelt key stops every component that reads the file with `config: unknown keys in <file>: <key>`.
- Time spans are written `90d` (days), `3mo` (months of 30 days), or a duration such as `12h` or `10m`. Sizes are written with `Gi`, `Mi`, `Ki`, `G`, `M` or `K`, or as a number of bytes.
- `[database] url` contains the database password, so the file is kept only in a Secret. Every other credential is kept out of the file: a key ending in `_ref` names the environment variable that holds the value, which comes from the matching Secret.

### Editing by hand {#manual-edit}

1. Export the file on the controller:

   ```bash
   sudo k3s kubectl -n felis get secret felis-config -o jsonpath='{.data.felis\.toml}' | base64 -d > felis.toml
   ```

2. Edit `felis.toml` in the current directory.
3. Write the edited file back:

   ```bash
   sudo k3s kubectl -n felis create secret generic felis-config --from-file=felis.toml \
     --dry-run=client -o yaml | sudo k3s kubectl apply -f -
   ```

4. Run the [install command](/en/operations/upgrade#update) again to update the copy in the `minecraft` namespace. If there is a new version, this also upgrades Felis and disconnects all players.
5. Restart felis-api:

   ```bash
   sudo k3s kubectl -n felis rollout restart deploy/felis-api
   ```

6. Delete the exported `felis.toml`, which contains the database password.

### [auth] {#auth}

| Key | Default | Description |
| --- | --- | --- |
| `panel_hostname` | `console.<root domain>` | Hostname of the panel. |
| `admin_hostname` | `op.console.<root domain>` | Hostname of the admin console. When Cloudflare Tunnel is set up, the panel changes it to `op-console.<root domain>`; see [Cloudflare certificates](/en/operations/access#cloudflare-certificate). |
| `passkey_domain` | Same as `panel_hostname` | The domain for which passkeys are registered. The platform writes it when the domain changes. Changing this value invalidates existing passkeys. |
| `access_jwt_aud` | — | Audience of the Cloudflare Access application. When it is set, the visitor's address is read from `CF-Connecting-IP`. |
| `client_ip_header` | — | Header into which the edge writes the visitor's address: `CF-Connecting-IP` behind the Cloudflare tunnel, `X-Forwarded-For` behind your own reverse proxy. The per-client sign-in rate limit uses it. Empty means the connection's own address, or `CF-Connecting-IP` when `access_jwt_aud` is set. |
| `trusted_proxies` | Depends on the access method | The source addresses allowed to set the header above. |

The setup wizard and the panel's access method change write these keys. When the root domain changes, hostnames that follow the default names move with it, and hostnames set by hand stay unchanged.

### [smtp] {#smtp}

| Key | Default | Description |
| --- | --- | --- |
| `host` | — | Relay host. Without a relay, no sign-in code or alert is mailed. |
| `port` | `587` | `587` uses STARTTLS; `465` uses implicit TLS. |
| `from` | — | Sender address. Required when `host` is set. A display name before the address is ignored. |
| `username` | — | Authentication user. Empty means the relay needs no authentication. |
| `password_ref` | `FELIS_SMTP_PASSWORD` | Environment variable that holds the relay password. A cluster install provides only the default variable, whose value comes from the Secret `felis-smtp`; see [Relay password](#smtp-password). |
| `max_per_hour` | `120` | Install-wide cap on the mail felis-api sends per hour, counting codes, account notices and server notices together. Keep it at or below the relay's own limit. Sign-in codes requested without a session can use at most 40% of it. |
| `require_tls` | On | Refuse a relay on a port other than 465 that does not offer STARTTLS, and a relay whose certificate does not verify. When off, the connection is still encrypted when the relay supports it, and a self-signed certificate is accepted. |

A relay saved in the setup wizard or on **Platform settings → Notifications and retention → Mail delivery** takes precedence over `[smtp]`. See [Mail relay](/en/operations/monitoring#mail-relay).

#### Relay password {#smtp-password}

The password of a relay saved in the panel is kept in the database, and the following steps are not needed. When `[smtp]` configures a relay that requires authentication, create the Secret on the controller:

1. Write the password to a file readable by root only. The file contains only the password, without a line break at the end.
2. Create or update the Secret:

   ```bash
   sudo k3s kubectl -n felis create secret generic felis-smtp --from-file=password=<file> \
     --dry-run=client -o yaml | sudo k3s kubectl apply -f -
   ```

3. Run the [install command](/en/operations/upgrade#update) again to update the copy in the `minecraft` namespace, which the reminder mail uses. If there is a new version, this also upgrades Felis and disconnects all players. Then restart felis-api:

   ```bash
   sudo k3s kubectl -n felis rollout restart deploy/felis-api
   ```

4. Delete the file that holds the password.

After the Secret `felis-smtp` is deleted, the next run of the install command also deletes the copy in the `minecraft` namespace.

### [[auth_source]] {#auth-source}

Each `[[auth_source]]` table is a third-party Yggdrasil provider. Mojang is built in and always checked first; the tables follow in the order written.

| Key | Description |
| --- | --- |
| `tag` | Permanent namespace of the provider's player UUIDs. Must be unique, must not contain `:` and must not be `mojang`. Changing it, even its case, gives every player of the provider a new UUID. |
| `prefix` | 1–4 letters or digits, unique regardless of case. Added to a player's name when that name belongs to a Mojang account or to a profile of a provider listed earlier, as in `LS_steve`. It is also added when the profile name itself looks like a prefixed name; players who already use that name are exempt. When the prefixed name is taken, the name ends in characters of the player's UUID. |
| `url` | Full `hasJoined` URL. `https://` is required, except `http://` for localhost or a loopback or private IP address. No query string or fragment. |
| `api_url` | Optional API root, for a provider whose `hasJoined` path is nonstandard; used for name and UUID lookups. Without it, the profiles of such a provider cannot be looked up, and all players of the providers listed after it get the prefix. |

```toml
[[auth_source]]
tag = "littleskin"
prefix = "LS"
url = "https://littleskin.cn/api/yggdrasil/sessionserver/session/minecraft/hasJoined"
```

The panel's **Platform → Authentication sources** page imports this list on first use. Once the Owner saves a list there, the panel's list takes precedence. See [Authentication sources](/en/guide/player-entry#auth-sources).

### [archive] {#archive}

| Key | Default | Description |
| --- | --- | --- |
| `local_path` | `/backups` | Mount path of the world archive volume in backup jobs, written by the chart. The default also applies when the key is absent or empty. |
| `retention` | `90d` | How long the archive of a removed world (reclaimed for idleness, released or deleted) is kept. |
| `warn_before` | `["3d", "1d"]` | How long before an idle world is reclaimed its owner is warned by mail. Worlds are reclaimed after 15 days idle. At most two warnings are sent, and each entry must be shorter than 15 days; further or longer entries are ignored and named in the log. |
| `max_local_bytes` | No cap | Soft cap of the backup store, for example `"50Gi"`. At the cap, manual and task backups pause, an automatic backup is created only when it can replace an older one of the same server, and the reaper removes the oldest manual backups early. |
| `manual_retention` | `30d` | How long a manual backup is kept. |
| `manual_keep` | `5` | Manual backups kept per server; the oldest go first. |
| `manual_cooldown` | `10m` | Shortest interval between two manual backups of one server. Failed backups do not count, and administrators are exempt. |
| `scheduled_every` | `1d` | Interval of the automatic backups of servers that players joined since the last one. `"0s"` turns them off. |
| `scheduled_keep` | `7` | Automatic backups kept per server. |
| `task_keep` | Same as `scheduled_keep` | Backups made by scheduled tasks kept per server. |
| `scheduled_retention` | `90d` | How long each automatic or task backup is kept. |

`retention`, `manual_retention` and `scheduled_retention` must be greater than zero, and no time span can be negative. While `[archive]` is malformed or the retention settings of the panel cannot be read, the reaper removes nothing.

The **Backup and audit retention** card in the panel overrides every key in this table except `local_path` and `warn_before`. See [Types of world backups](/en/operations/backup#world-backups) and [Automatic daily backups](/en/operations/backup#restore-points).

### [audit] {#audit}

| Key | Default | Description |
| --- | --- | --- |
| `retention` | `365d` | How long audit rows are kept. `"forever"` keeps every row; the minimum is `30d`. |

The **Backup and audit retention** card in the panel overrides it. See [Audit log](/en/guide/platform-settings#audit-log).

### [registry] {#registry}

| Key | Default | Description |
| --- | --- | --- |
| `url`, `build_namespace` | `registry.felis.svc:5000`, `felis-build` | The in-cluster image registry and the namespace of build jobs, written by the chart. |
| `user_uploads_context` | `/var/lib/felis/uploads` | Where uploaded build contexts are stored: `/var/lib/felis/uploads` on the upload volume, or `s3://<bucket>[/<prefix>]`. Changed in the setup wizard or on the panel's **Upload storage** card. |
| `user_uploads_max_bytes` | `4Gi` | Total size of all users' uploaded contexts. Each user also has a budget of 2 GiB. |
| `context_max_bytes` | `1Gi` | Maximum size of one uploaded build context. |
| `max_concurrent_builds` | `2` | Builds that run at once, 1–6. Later builds queue. |
| `build_cpu_limit` | `2` | CPU limit of each build container. |
| `build_mem_limit` | `4Gi` | Memory limit of each build container. |
| `build_disk_limit` | `12Gi` | Ephemeral storage of a build Pod. |
| `build_user_namespaces` | `auto` | Run build Pods in a user namespace: `auto` turns it on when felis-api finds at startup that the node supports it, `on` always, `off` never. Builds without a user namespace run rootless BuildKit. |
| `build_runtime_class` | — | RuntimeClass for build Pods. The runtime must be able to run BuildKit inside a container, as Kata can. Empty uses the node's default runtime. |
| `scan_fail_on` | `["CRITICAL"]` | Severities that block a built image: `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `UNKNOWN`. |
| `scan_fail_unfixed` | `false` | Also block on vulnerabilities that have no fixed release. |
| `scan_accept` | — | Vulnerability IDs and secret rule IDs accepted as known risks. They are still listed in the scan and never block. |
| `buildkit_image`, `buildkit_rootless_image` | The copies in the in-cluster registry | BuildKit images, for builds in a user namespace and for rootless builds respectively. Set them only to use another version. |
| `trivy_image` | The copy in the in-cluster registry | Scan tool image. Set it only to use another version. |
| `trivy_db_repository` | `<registry>/mirror/trivy-db:2` | Repository of the vulnerability database. |
| `trivy_java_db_repository` | `<registry>/mirror/trivy-java-db:1` | Repository of the Java database. |

See [Upload storage](/en/operations/storage#upload-storage) and [Build pipeline and submissions](/en/guide/images#submissions).

### [registry.s3] {#registry-s3}

Used when `user_uploads_context` is an `s3://` location.

| Key | Default | Description |
| --- | --- | --- |
| `endpoint` | — | Address of the S3-compatible store. |
| `region` | — | Region of the store. |
| `access_key_ref` | Written by the panel | Environment variable that holds the access key. |
| `secret_key_ref` | Written by the panel | Environment variable that holds the secret key. |

The keys themselves are kept in the Secret `felis-uploads-s3`.

### Chart-owned keys {#chart-owned}

The chart writes the following keys at first install, or the matching panel operations maintain them:

| Section | Key | Value |
| --- | --- | --- |
| `[server]` | `listen` | `:8080`. |
| `[server]` | `root_domain` | The root domain. Change it in the panel; see [Setting or changing the root domain](/en/operations/access#change-domain). |
| `[database]` | `url` | The connection address, including the database password. The copy in the `minecraft` namespace signs in as the `felis_jobs` role. |
| `[k8s]` | `namespace` | `minecraft`, the namespace of the game servers. |
| `[velocity]` | `game_port` | The port the game proxy listens on. In a Helm deployment the Helm value `velocity.gamePort` takes precedence. |
| `[velocity]` | `lobby_enabled` | `true` when the EULA was accepted at install time, otherwise `false`: the lobby is then created stopped and can be enabled in the panel. |
| `[velocity]` | `login_image`, `lobby_image` | The file the chart generates does not contain them; the Helm values `velocity.loginImage` and `velocity.lobbyImage` decide the images of the login space and the lobby. |
| `[velocity]` | `game_version` | Optional. The Minecraft Java Edition version the login space and lobby images were built for, from which the panel shows the client version players need. When unset, the version of the current Felis release's login space and lobby images is used. There is no default when the Helm value `velocity.loginImage` names another image; the panel then shows the client version as not configured until this key is set. The official login space image of this version, referenced from another registry, still counts as official when its digest is the same, or when it is named `felis-login` and carries the tag of the Felis image. |

## Secrets and volumes {#secrets-and-data}

### Secrets {#secrets}

The following Secrets are in the `felis` namespace. Unless the table says otherwise, the chart generates them at first install and keeps them on upgrade:

| Secret | Contents |
| --- | --- |
| `felis-config` | `felis.toml`, including the database password. The `minecraft` namespace holds another copy that signs in as `felis_jobs`. |
| `felis-db-password`, `felis-postgres-superuser` | The passwords of the application database role `felis` and the PostgreSQL superuser. |
| `felis-db-jobs` | The user name and password of the database role `felis_jobs`. |
| `felis-factor-key` | The key that encrypts sign-in credentials. |
| `felis-service-token`, `felis-limbo-token`, `felis-build-token`, `felis-ops-token` | The tokens the game proxy, the login space, build jobs and operations tasks use to reach the internal API. |
| `felis-mod-token` | The token the [account link mods](/en/reference/plugins#deploying) of servers outside the cluster use to reach the internal API. |
| `felis-forwarding-secret` | The Velocity forwarding secret; the `minecraft` namespace holds another copy. |
| `felis-registry-auth` | The image registry's write, build and prune tokens. |
| `felis-api-tls` | The panel's TLS certificate and private key; see [Self-signed certificate](/en/operations/access#tls). |
| `felis-smtp` | The password of the relay in `[smtp]`, created by an operator; see [Relay password](#smtp-password). |
| `felis-uploads-s3` | The upload bucket credentials, written by the panel. |
| `felis-offsite` | The access key of the off-site bucket and the encryption key of the copies, written by the panel; see [Encryption key](/en/operations/offsite#offsite-key). |
| `felis-archive-key` | The key for the world archive service; the `minecraft` namespace holds another copy. |
| `felis-cloudflared` | The Cloudflare Tunnel token, written by the panel when that access method is used. |
| `felis-download-proxy` | The address of the proxy used to download server software, mods, Java runtimes and build tools, including any user name and password in it. It exists only while `downloads.httpsProxy` is set. |

::: danger
These Secrets, and every database bundle, give full control of the installation. Never copy them to an untrusted place, and never paste their contents into a request for help.
:::

### Rotating credentials {#rotate-credentials}

When a credential may have leaked, or someone with access to the host leaves, the Owner replaces the generated credentials under **Credential rotation** on **Platform settings → Access and security**. The task generates a new value, writes it to the matching Secret and its copies, and restarts the components that read it:

| Credential | Secrets written | Effect |
| --- | --- | --- |
| Operations token | `felis-ops-token` | The panel restarts briefly. |
| Proxy token | `felis-service-token` | The panel and the game proxy restart; players on the proxy are disconnected. |
| Login space token | `felis-limbo-token` and its `minecraft` copy | The panel and the login space restart; players in the login space are disconnected. |
| Build token | `felis-build-token` and its `felis-build` copy | The panel restarts briefly; a build fetching its context must be started again. |
| Link mod token | `felis-mod-token` | The panel restarts briefly. `/link` is unavailable on servers with the link mod until the new token is written to their `felis-link.properties`. |
| Registry credentials | `felis-registry-auth` | The registry and the panel restart; image pushes pause briefly. |
| Forwarding secret | `felis-forwarding-secret` and its `minecraft` copy | The game proxy and every running game server restart; all players are disconnected. Servers being backed up, restored or written to keep running; the task log lists them, and each must be stopped and started in the panel once that operation ends. A custom jar that keeps the secret in a file the platform does not write must be updated by hand; see [Forwarding secret of a custom jar](/en/guide/software#custom-jar-forwarding). |
| Database password | `felis-db-password` and both copies of `felis.toml` | The password of the database role `felis` changes, then the panel restarts. When the new password cannot be written to `felis.toml`, the task puts the old password back. |

After rotating the link mod token, read the new token on the controller; the panel shows the same command once the rotation is finished:

```bash
sudo k3s kubectl -n felis get secret felis-mod-token -o jsonpath='{.data.token}' | base64 -d
```

Write it to `service-token` in the `felis-link.properties` of each server; the mod reads it automatically, without a restart. On servers that receive the token through the environment variable `FELIS_SERVICE_TOKEN`, update the variable and restart the server.

A rotation is recorded in the audit log as `platform.host.rotate-token`. The chart keeps the current values of these Secrets on upgrade, so rotated credentials remain in place across upgrades and installer reruns.

### Volumes {#volumes}

Persistent volumes are created by the cluster's default StorageClass; k3s's `local-path` keeps them under `/var/lib/rancher/k3s/storage`.

| Volume | Namespace | Contents |
| --- | --- | --- |
| `felis-postgres-data` | `felis` | The database cluster. |
| `felis-backups` | `felis` | Database bundles. |
| `felis-registry-data` | `felis` | The image registry. |
| `felis-uploads` | `felis` | Uploaded build contexts. |
| `felis-artifacts` | `felis` | The download cache for server software. |
| `felis-watchdog` | `felis` | The alert state the watchdog keeps between runs. |
| `felis-backups` | `minecraft` | World backups and archives. |
| Each server's world volume | `minecraft` | The game server's world and configuration files. |

See [Storage and disks](/en/operations/storage#disk-layout) for the volume sizes and how to grow them.

## Panel settings and precedence {#panel-settings-precedence}

The Owner can change several platform settings in the panel. The following rules decide which value takes effect.

### Panel values over the configuration file {#panel-overrides}

A setting saved in the panel takes precedence over the same setting in `felis.toml`. Every component that uses the setting reads the panel's value from the database. Once the panel's value is removed, the value in `felis.toml` applies again.

| Setting | Panel location | What it overrides | Return to the file's value |
| --- | --- | --- | --- |
| Mail relay | **Platform settings → Notifications and retention → Mail delivery** | `[smtp]` | **Revert to install-time settings** |
| Heartbeat | **Platform settings → Notifications and retention → Monitoring heartbeat** | — | **Remove heartbeat URL** |
| Backup and audit retention | **Platform settings → Notifications and retention → Backup and audit retention** | `retention`, `max_local_bytes`, `manual_*` and `scheduled_*` of `[archive]`; `[audit] retention` | **Revert to install-time settings** |
| Authentication sources | **Platform → Authentication sources** | `[[auth_source]]` | — |

- The mail relay applies at once without a restart, to felis-api, the watchdog, the reaper's reminder mail and the emergency console's codes.
- Retention applies at once in felis-api, and at the next run in backup jobs and the reaper.
- The heartbeat applies at the next watchdog run.
- Authentication sources apply at the next game sign-in and profile lookup, without a restart.

### Panel operations that write the configuration {#panel-host-writes}

The following panel operations change `felis-config` and related resources directly; the latest change wins:

- The access method (`[auth]`, the type of the panel Service, and the Cloudflare Tunnel connector);
- Upload storage (`[registry]`, `[registry.s3]` and the Secret `felis-uploads-s3`);
- The root domain (`[server] root_domain` and the hostnames that follow the default names).

Some settings exist only in the panel and have no configuration key: the player entry policy, the start and wake policies, and failover. See [Platform settings](/en/guide/platform-settings#platform-settings).

### Order of precedence {#precedence-order}

For the settings listed under [Panel values over the configuration file](#panel-overrides), precedence from highest to lowest is:

1. The value saved in the panel.
2. The value in `felis.toml`.
3. The built-in default.
