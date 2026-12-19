---
title: Installation
description: Install Felis on a Linux host, complete the web setup and create the first Owner.
---

# Installation {#deployment}

This page explains how to install Felis on a Linux host: choose a release channel, run the install command, complete the web setup, create the first Owner and check the result. It is written for the operators who deploy the host.

::: danger Development snapshots only
Only development snapshots are available; public releases have been withdrawn. Install them only on isolated test hosts, never in production.
:::

## Before you begin {#before-you-begin}

Make sure that:

- The host runs a supported Linux distribution and architecture (amd64 or arm64) and meets the resource requirements. See [Supported hosts](/en/guide/requirements#supported-hosts) and [Sizing](/en/guide/requirements#sizing).
- You have root access or can run `sudo`.
- The host has a fixed IPv4 address (a static address or a DHCP reservation) and can reach the download sources over HTTPS. See [Restricted networks](#offline-install).
- If you plan to use your own domain, `<root>`, `console.<root>`, `op.console.<root>` and `*.<root>` all resolve to the host. The wildcard record does not cover the third-level name `op.console.<root>`, so give it its own record. The domain is set during the web setup; until then, the panel is reached through the host address.

## Release channels {#channels}

An argument to the install command selects the source:

| Argument | Source |
| --- | --- |
| None (default) | The newest stable release. The installer downloads the Helm chart published for that release and installs it after checking that the chart names that release and pins its images by digest. |
| `--version vX.Y.Z` | The given release, for example an earlier one. |
| `--dev` | The development snapshot: the chart published by the latest build of the `main` branch, with the images it pins by digest. |

::: info
Only development snapshots exist at present, so pass `--dev` explicitly.
:::

## Install {#install}

1. Sign in to the host as a user with sudo rights.
2. Run the install command (development snapshot):

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
   ```

3. Wait for the installation to finish. The installer checks the ports, installs Helm, configures the firewall, installs k3s, deploys Felis with Helm and waits for felis-api to become ready. For hosts that already have k3s, Helm or similar software, see [Hosts with existing software](#existing-software).
4. The installer ends by printing a one-time setup link. Open it in a browser and complete the [web setup](#setup-wizard).

The install command can be run again. A rerun converges the cluster on the target version with `helm upgrade --install`, keeping the generated secrets, the data volumes and the Helm values set earlier; settings saved in the web setup and the panel are unaffected. For upgrades, see [Upgrade](/en/operations/upgrade#update).

### Install options {#installer-variables}

| Argument or variable | Default | Description |
| --- | --- | --- |
| `--dev`, `--version vX.Y.Z` | Newest stable release | The release channel; see [Release channels](#channels). The environment variable `FELIS_CHANNEL` sets it too, as `dev` or a release tag. |
| `--worker` | None | Installs the software of a worker node; see [Distributed deployment](/en/guide/distributed). |
| `--cli-sha256 <checksum>` | None | Used with `--worker` and `--version`; verifies the `felis` command against the checksum the controller printed. |
| `--ha` | None | Installs the first controller of a fresh installation with controller high availability; see [Controller high availability](/en/guide/distributed#controller-ha). |
| `--join-controller --server <address> --token-file <file>` | None | Joins this host to a highly available cluster as another controller; see [Installing the controllers](/en/guide/distributed#controller-ha-install). |
| `--peer <address>` | None | Used with `--join-controller` or `--worker`, and repeatable. Allows that controller in this host's firewalld. |
| `FELIS_NAMESPACE` | `felis` | The namespace of the control plane. |
| `INSTALL_K3S_VERSION` | Built into the installer | The k3s version to install. When you change it, also give the checksum of that version's k3s install script in `FELIS_K3S_INSTALL_SHA256`. |
| `HELM_VERSION` | Built into the installer | The Helm version to install. When you change it, also give the checksum of that archive in `FELIS_HELM_SHA256`. |

`sudo` resets the environment. Put environment variables between `sudo` and `bash`:

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo FELIS_NAMESPACE=felis bash -s -- --dev
```

### What gets installed {#what-gets-installed}

The installation deploys these components on the host:

- A single-node k3s cluster (with Traefik and ServiceLB disabled) and the administrator command `felis` (at `/usr/local/bin/felis`).
- The control plane in the `felis` namespace: PostgreSQL (`felis-postgres`), the Felis API, the operator, the in-cluster image registry and the Velocity game proxy (`felis-velocity`, listening on game port 25565 on the node).
- Two system servers, the login space (`login`) and the lobby (`lobby`), which felis-api creates once it starts.
- The archive service (`felis-archive`) in the `minecraft` namespace, which holds world backups and cleanup archives.
- A disk sampler on every node (the DaemonSet `felis-node-io`), from which the panel shows disk latency.
- Scheduled tasks (Kubernetes CronJobs): the daily database backup (`felis-db-backup`), the watchdog (`felis-watchdog`, every 5 minutes), the version check (`felis-update-check`, daily), the build tools copy (`felis-build-tools`, daily) and world cleanup (`felis-reaper`, every 15 minutes).
- Network policies that keep game servers away from the addresses of the host and of every node.
- When firewalld is active, rules that open panel port 30443/tcp and game port 25565/tcp.

Before it finishes, the installer runs the build tools copy, the database backup and the version check once, so the Java runtimes the servers need are available without waiting for the nightly runs. The administrator kubeconfig `/etc/rancher/k3s/k3s.yaml` is readable by root only; use `sudo k3s kubectl` to reach the cluster. For the role and data location of each component, see [Operations overview](/en/operations/#components).

### Hosts with existing software {#existing-software}

When the host already has related software, the installer handles it as follows:

| Already on the host | What the installer does |
| --- | --- |
| A k3s server (`k3s.service`) | A controller install uses that k3s, keeps its startup flags, environment and enabled components (such as Traefik and ServiceLB), and deploys Felis into it. A stopped k3s is started first; a missing k3s binary is downloaded again at the pinned version. For updates, see [Updating k3s](/en/operations/upgrade#k3s). A `--worker` install stops, since a worker needs a host of its own. |
| A k3s worker (`k3s-agent.service`) | A controller install stops; remove the worker first with `sudo /usr/local/bin/k3s-agent-uninstall.sh`. |
| Helm | Helm 3.14 or newer, including Helm 4, is used as it is. An older Helm stops the installer before it changes the host; update Helm, or remove it so the installer installs its pinned version. |
| A program listening on 30443/tcp or 25565/tcp | A first install stops and names the program and its process ID. Felis serves these ports through a NodePort and a hostPort, which do not listen on the host and would take over the connections sent to them. Reruns after Felis is installed skip this check. |
| `/etc/rancher/k3s/registries.yaml` with other mirrors | The file stays as it is, and the installer asks you to add a `registry.felis.svc:5000` entry and restart k3s; until then, game servers cannot start. |
| Docker | Runs alongside Felis. Docker networks must lie outside the k3s ranges; see [Firewall and network ranges](/en/guide/requirements#firewall). |

When k3s cannot start, for example because `/etc/rancher/k3s/config.yaml` is invalid, the installer stops once the wait for the node times out and prints the last fatal error in the k3s log.

## Web setup {#setup-wizard}

The one-time setup link the installer prints creates the first Owner. If the link expires or is lost, generate a new one:

```bash
sudo felis setup-link
```

Once an Owner exists, the command prints only the panel address. While the Owner has no sign-in method yet, run `sudo felis setup-link -new-link` for a new setup link; once the Owner has a sign-in method that no longer works, the command creates no link, and [Break-glass access](/en/operations/access#break-glass) recovers the account.

The setup wizard shows these steps in order. Every step except administrator sign-in can be skipped and changed at any time under **Platform settings** in the panel:

| Step | Contents |
| --- | --- |
| Access | The panel's network entry (direct, reverse proxy or Cloudflare Tunnel) and the root domain. Passkeys and external access depend on the domain set here; see [Access methods](/en/operations/access#access-methods). |
| Upload storage | Where persistent data such as build contexts is stored: the local disk or an S3-compatible bucket. Changing the storage type does not migrate existing data; see [Upload storage](/en/operations/storage#upload-storage). |
| Mode | In team mode the administrators operate the platform, and regular users can sign in to the panel only once added as collaborators; community mode opens panel sign-in, quota claims and image submissions to players. This step also turns optional platform components on or off; see [Runtime mode and optional components](/en/guide/administration#runtime-mode). |
| Mail | The SMTP relay that sends sign-in codes, email verification and watchdog alerts. Without mail, the Owner signs in with a password, a passkey or a TOTP code. |
| Administrator sign-in | At least one sign-in credential for the Owner: a passkey, email codes, a TOTP code or a sign-in password (at least 12 characters). Completing it opens the operations console; credentials can be added or removed at any time on the **Account** page. |

::: tip
Passkeys are bound to the panel's domain, and browsers create them only under a trusted certificate. When you reach the panel by IP address or through the default self-signed certificate, no passkey can be created: complete the setup with email codes or a TOTP code instead, or provide a trusted certificate through a reverse proxy or Cloudflare Tunnel. See [Access methods](/en/operations/access#access-methods).
:::

A Minecraft profile can be linked later on the **Account** page; see [Account linking](/en/guide/players#account-linking).

## Restricted networks {#offline-install}

Offline installation is not supported at present. The installation reaches these addresses over HTTPS; on a host with restricted outbound access, allow them or set `https_proxy`:

- `github.com` and `raw.githubusercontent.com`: the `felis` command, the k3s install script and the k3s binaries;
- `get.helm.sh`: Helm;
- `ghcr.io`: the Felis chart and images;
- `docker.io`: the PostgreSQL, registry and cloudflared images.

For the full list, see [Network](/en/guide/requirements#network).

## Check the installation {#verify-install}

After installation and setup, confirm that Felis is running:

1. List the control plane's Pods, Services and scheduled tasks, and check that every Pod is `Running`:

   ```bash
   sudo felis status
   ```

2. Follow the felis-api log (or name `operator` or `postgres`):

   ```bash
   sudo felis logs
   ```

3. Open the operations console in a browser and sign in as the Owner.
4. Connect to the game address with Minecraft Java Edition and confirm that you arrive in the login space.

After installation, Felis is reached at these addresses:

| Purpose | Address |
| --- | --- |
| Operations console (Owners, administrators) | `https://op.console.<root>`; with direct access, `https://op.console.<root>:30443` |
| Player console | `https://console.<root>`; with direct access, `https://console.<root>:30443` |
| Direct access by IP | `https://<host-address>:30443`, with a self-signed certificate the browser asks you to accept on the first visit; passkeys cannot be used this way |
| Game address | `<host-address>:25565`; point `mc.<root>` at it. Each server is reached at `<subdomain>.<root>` |

If something is wrong, see [Troubleshooting](/en/operations/troubleshooting#first-steps).

## Next steps {#next-steps}

- If you skipped the Mail step, configure mail delivery under **Platform settings → Notifications and retention → Mail delivery** to send sign-in codes and alerts. See [Platform settings](/en/guide/administration#platform-settings).
- Add worker nodes for more capacity; see [Distributed deployment](/en/guide/distributed).
- Set up authentication sources and the player entry policy. See [Authentication sources](/en/guide/players#auth-sources) and [Player entry policy](/en/guide/players#entry-policy).
- Create your first server. See [Create a server](/en/guide/servers#create-server).
