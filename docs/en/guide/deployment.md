---
title: Installation
description: Install Felis on a Linux host, complete the setup through the setup link, check the result, and look up the options of the installer.
searchWords:
  proxy: mainland China mirror slow download failed timeout blocked GitHub Docker Hub
---

# Installation {#deployment}

Felis is installed on a Linux host with one command and then set up in a browser. This page covers all steps and options of the installation. For a complete example from preparing the host to joining the first server, see [Quick start](/en/guide/quick-start).

::: danger For testing only
Felis is in early development, and an update may bring incompatible changes or data loss. Install it on a host that holds no other important data, and do not use it in production.
:::

## Before you begin {#before-you-begin}

- The host meets the [requirements](/en/guide/requirements): 64-bit Linux, at least 4 GB of memory and 40 GB of disk, and a static IPv4 address.
- Root access or the use of `sudo` is available.
- The security group of the cloud provider allows 25565/tcp and 30443/tcp; see [Ports](/en/guide/requirements#ports).
- If the firewall on the host itself is firewalld or ufw, the installer opens the ports and no preparation is needed. For any other firewall, see [Host firewall](/en/guide/requirements#firewall).
- For a domain of your own, the DNS records have been added; see [Domain](/en/guide/requirements#dns). The domain can also be set after installation.
- If k3s, Helm or a program that uses these ports is already on the host, read [Hosts with existing software](#existing-software) first.

## Running the installer {#install}

1. Sign in to the host over SSH and run the install command:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
   ```

   If the message `sudo: command not found` or `curl: command not found` appears, [install `sudo` and `curl`](/en/guide/requirements#debian) first. If the host cannot reach GitHub or Docker Hub directly, see [Install through a proxy](#proxy).

2. Wait for the installation to finish. The installer shows its progress from `[1/5]` to `[5/5]`: it checks the host, prepares the firewall and swap space, installs k3s, deploys Felis, and waits until the panel is ready. On a fast connection this takes about 3 minutes.
3. Near the end of the output, find the line that contains `open to the internet`, and make sure that the ports it lists are allowed in the security group and the firewall.
4. Copy the setup link, which is the last line of the output.

If the installer stops partway, solve the error it reports and run the same command again. Running it again does not lose data or saved settings. If the Owner account already exists, the panel address is shown at the end of the output. Only one run of the installer or the uninstall script is possible on a host at a time. For each error message, see [The installer stops](/en/operations/troubleshooting#installer-stops).

## Opening the setup link {#setup-link}

The setup link looks like `https://<host address>:30443/setup#token=……`. It is valid for 30 minutes and can be used once.

1. Check the host address in the link. On hosts of the major cloud providers it is the public IP address; see [Public address](/en/guide/requirements#public-address). If it is a private address starting with `10.`, `172.16`–`172.31` or `192.168.` and the panel is opened from the internet, replace it with the public IP address of the host and keep the `:30443/setup#token=……` part. On the same local network as the host, keep the address.
2. Open the link in a browser. Felis uses a self-signed certificate by default. When the browser warns that the certificate is not trusted, choose **Advanced** and continue.

If the link has expired, was lost or has been used, create a new one:

```bash
sudo felis setup-link
```

Without a domain, `-public-host <public IP>` can be added to set the address of the new link. Creating a link invalidates earlier unused ones. Once the Owner has a sign-in method, this command prints only the panel address; if sign-in is impossible, see [Recovering Owner access](/en/operations/owner-recovery).

If the link is no longer valid and the browser is already signed in to an account, the page reports that the link was refused and offers to continue as that account. The existing sign-in is not affected.

If the page does not open, see [The panel does not open](/en/operations/troubleshooting#panel-unreachable).

## Completing the setup {#setup-wizard}

The **Instance initialization** page has five steps. The first one, **Sign-in method**, is required. The other steps are optional, and their settings can also be changed after installation in **Platform settings**:

| Step | Content | If in doubt |
| --- | --- | --- |
| Sign-in method | How the Owner signs in; see [below](#owner-credentials) | Choose Authenticator app (TOTP) |
| Access & domain | How the panel is reached, and the root domain; see [Domains and HTTPS](/en/operations/access) | Nothing to do; use the IP address |
| Upload storage | Where files uploaded with image submissions are kept: on the local disk or in an S3-compatible bucket. Server worlds and backups are not affected; see [Upload storage](/en/operations/storage#upload-storage) | Keep the local disk |
| Deployment mode | Team operations or Community hosting; see [Runtime mode](/en/guide/platform-settings#runtime-mode) | Keep Team operations |
| Mail delivery | Sends sign-in codes and alert e-mails; see [Mail service](/en/guide/platform-settings#mail-relay) | Keep **Configure later** |

Once any sign-in method is set, select **Open dashboard** at the bottom of the page to complete the setup. To change the other settings, select **Continue with optional settings**.

::: warning Save each step separately
Moving to another step does not save the changes of the current one. After changing a setting, first select the save button of that step: **Apply access method**, **Set domain**, **Apply storage**, **Save mode & components** or **Check and save**. If there are unsaved changes, a confirmation dialog appears before the step is left.
:::

When a changed runtime mode is saved in the **Deployment mode** step, a dialog lists the settings that change with it and asks for confirmation; see [Runtime mode](/en/guide/platform-settings#runtime-mode).

After a domain has been set or the access method changed, the panel restarts and may use a new address. In that case, open the new address as shown on the page, sign in with the authenticator app or password set in the first step, and continue with the other settings in **Platform settings**. A passkey registered at the old address does not work at the new one, so set an authenticator app or a password before the change.

### Sign-in methods of the Owner {#owner-credentials}

| Sign-in method | Requirement |
| --- | --- |
| Authenticator app (TOTP) | An authenticator app on a phone |
| Password sign-in | At least 12 characters |
| Email verification code | A configured mail service |
| Passkey | A domain, and a certificate that the browser trusts. When the page is opened with an IP address, it is marked **Requires domain** and cannot be registered |

At least two methods are recommended, so that sign-in remains possible if one is lost. They can be added or changed later on the **Account** page; see [Sign-in for the Owner and admins](/en/guide/administration#staff-sign-in).

## Checking the installation {#verify-install}

1. On the host, check the state of the components. The Pods of the components should be `Running`. Pods of one-off jobs, such as the database backup and the version check, show `Completed`:

   ```bash
   sudo felis status
   ```

2. Open the admin console from the table below in a browser and sign in as the Owner.
3. Connect to `<host address>:25565` with Minecraft Java Edition. As long as no server has been created, the connection is refused with a reason, which shows that the game port can be reached.

| Purpose | With the IP address | With a domain |
| --- | --- | --- |
| Admin console (Owner, admins) | `https://<host address>:30443` | `https://op.console.<root domain>:30443` |
| Panel (other accounts) | `https://<host address>:30443` | `https://console.<root domain>:30443` |
| Joining the game | `<host address>` | `<subdomain>.<root domain>`, shown at the top of the server page |

With a reverse proxy or Cloudflare Tunnel, the panel addresses with a domain have no `:30443`. If something does not work, see [Installation and platform problems](/en/operations/troubleshooting#first-steps).

## Next steps {#next-steps}

1. [Create a server](/en/guide/create-server#create-server).
2. Without a domain and with several servers, [choose a default server](/en/guide/player-entry#single-server), which players enter when they connect with the IP address.
3. [Set up the mail service](/en/guide/platform-settings#mail-relay) and verify the e-mail address of the Owner to receive alerts.
4. [Set up off-site copies](/en/operations/offsite) to be able to recover the data if the host is damaged.
5. [Set a domain and a trusted certificate](/en/operations/access).
6. [Add worker nodes](/en/guide/distributed) for more capacity.

## Installation reference {#install-reference}

### Release channels {#channels}

| Option | Version installed |
| --- | --- |
| `--dev` | Development snapshot: the latest build of the `main` branch |
| None | The latest stable release |
| `--version vX.Y.Z` | The given release |

This documentation describes the features and interface of the latest development snapshot. In an older release, some features, screens and commands may differ.

Use the same channel for upgrades; see [Upgrade steps](/en/operations/upgrade#update).

### Installer options {#installer-variables}

Options are written after `bash -s --`:

| Option | Description |
| --- | --- |
| `--dev`, `--version vX.Y.Z` | See [Release channels](#channels) |
| `--accept-eula` | Accepts the Minecraft EULA and enables the lobby during installation. Without it, the lobby is off and can be enabled in the panel. |
| `--public-ip <IPv4 address>` | Sets the public IP address used in the setup link and the panel address; kept by upgrades. With `none`, the address of the network interface is used. Without this option, the address is read automatically on hosts of the major cloud providers; see [Public address](/en/guide/requirements#public-address). It is not used once a domain has been set. |
| `--docker-mirror <address>` | Downloads the images of Docker Hub from this mirror first; kept by upgrades. `none` stops the use of a mirror; see [Use a registry mirror](#registry-mirrors). |
| `--no-swap` | Does not create a swap file; see [Swap space](/en/guide/requirements#swap) |
| `--worker` | Installs the software on a worker node; see [Multi-node and high availability](/en/guide/distributed) |
| `--cli-sha256 <checksum>` | Used with `--worker` and `--version`; verifies the `felis` command against the checksum given by the controller |
| `--ha` | Installs the first controller with controller high availability; see [Controller high availability](/en/guide/distributed#controller-ha) |
| `--join-controller --server <address> --token-file <file>` | Adds this host as another controller to a high-availability cluster; see [Installing the controllers](/en/guide/distributed#controller-ha-install) |
| `--peer <address>` | Used with `--join-controller` or `--worker`, and can be repeated. Allows the given controller in firewalld or ufw on the host |
| `--help` | Shows the usage |

Environment variables are written between `sudo` and `bash`, for example `sudo FELIS_NAMESPACE=felis bash -s -- --dev`:

| Environment variable | Default | Description |
| --- | --- | --- |
| `FELIS_CHANNEL` | The latest stable release | `dev` or a release tag; same as `--dev` and `--version` |
| `FELIS_ACCEPT_EULA` | `false` | `true` is the same as `--accept-eula` |
| `FELIS_PUBLIC_IP` | None | Same as `--public-ip` |
| `FELIS_DOCKER_MIRROR` | None | Same as `--docker-mirror` |
| `FELIS_NO_SWAP` | `false` | `true` is the same as `--no-swap` |
| `FELIS_CLI_SHA256` | None | Same as `--cli-sha256` |
| `FELIS_NAMESPACE` | `felis` | Namespace of the control plane. It is recorded on the host at installation and need not be given for upgrades. Give the same value when reinstalling after an [uninstall that kept the data](/en/operations/uninstall#reinstall), and when the install command first runs on another controller. With another name, replace `-n felis` with it in the commands of this documentation. |
| `FELIS_IGNORE_MAINTENANCE_WINDOW` | `0` | `1` runs the install command even before the maintenance window set in the panel has started; see [Maintenance window](/en/operations/upgrade#update-window) |
| `FELIS_SKIP_VERSION_CHECK` | `0` | `1` continues the installation when GitHub does not tell whether the release is newer than the installed development snapshot. A version known to be older is still refused |
| `INSTALL_K3S_VERSION` | Version built into the installer | When changing it, also provide the checksum of the k3s install script in `FELIS_K3S_INSTALL_SHA256` |
| `HELM_VERSION` | Version built into the installer | When changing it, also provide the checksum of the archive in `FELIS_HELM_SHA256` |
| `FELIS_CHART_OCI` | `oci://ghcr.io/felismc/charts/felis` | Address of the Helm chart, for a self-hosted mirror |
| `FELIS_REPO` | `FelisMC/Felis` | GitHub repository of the releases, for forks |

### Hosts with existing software {#existing-software}

| Already on the host | What the installer does |
| --- | --- |
| Docker | Runs alongside Felis. Docker networks must not overlap with those of k3s; see [Host firewall](/en/guide/requirements#firewall). |
| A program that listens on 30443/tcp or 25565/tcp | A first installation stops and prints the name and process ID of the program. Stop the program or change its port, then install again. |
| A k3s server (`k3s.service`) | Uses the existing k3s, keeps its start options and enabled components, and deploys Felis in it. If k3s is stopped, it is started first; if its program files are missing, they are downloaded again. With `--worker`, the installer stops, because a worker node must be another host. With `--ha` or `--join-controller`, it stops if this k3s was not installed with controller high availability. |
| A namespace named `minecraft` or `felis-build` in k3s | A first installation stops and leaves the namespace unchanged. Move its contents to another namespace, delete it, then install again. |
| Workloads or volumes of other software in the `felis` namespace of k3s | A first installation stops and leaves the namespace unchanged. Choose another name with `FELIS_NAMESPACE`; see [Installer options](#installer-variables). |
| A k3s worker node (`k3s-agent.service`) | Installing a controller stops. Remove the worker node first with `sudo /usr/local/bin/k3s-agent-uninstall.sh`. |
| Helm | Version 3.14 or later, including Helm 4, is used as it is. With an older version, the installer stops before it changes the host; upgrade or remove that Helm. |
| `/etc/rancher/k3s/registries.yaml` with other registries, accounts or certificates | Keeps the file unchanged and prints the lines to add at the end of the installation; see [Maintain registries.yaml yourself](#own-registries-yaml). Until they have been added and k3s restarted, game servers cannot start. |

For the rules that apply to k3s upgrades, see [Upgrading k3s](/en/operations/upgrade#k3s).

### What is installed {#what-gets-installed}

- A single-node k3s cluster, and the management command `felis` at `/usr/local/bin/felis`. Links to `felis`, `k3s` and `helm` in `/usr/bin` let `sudo` find these commands on every distribution.
- In the `felis` namespace: the panel, the database, the image registry and the game proxy.
- In the `minecraft` namespace: the login space, the lobby (if enabled), the archive service and the game servers created by users.
- Scheduled jobs for the daily database backup, the watchdog, version checks and others.
- Network policies that prevent game servers from reaching the host and other nodes.
- If firewalld or ufw is enabled, rules that allow 30443/tcp, 25565/tcp and the internal networks of k3s.
- If the host has no swap space, a swap file in `/var/lib/felis/swap`; see [Swap space](/en/guide/requirements#swap).

Before it finishes, the installer runs a database backup, a version check and the copy of the Java runtimes once. A first installation waits up to 10 minutes for the Java runtimes; if they are not complete by then, it prints a notice and the copy continues in the background. For what each component does and where the data is stored, see [Components](/en/operations/#components).

### Offline environments {#offline-install}

Offline installation is not supported. A host with restricted outbound access must be able to reach the following addresses over HTTPS:

| Address | Purpose |
| --- | --- |
| `github.com`, `raw.githubusercontent.com`, `release-assets.githubusercontent.com` | The `felis` command, k3s |
| `get.helm.sh` | Helm |
| `rpm.rancher.io` and the package repositories of the distribution | k3s-selinux and its dependencies on hosts of the Red Hat family with SELinux enabled. With controller high availability, the iSCSI tools come from the package repositories on every distribution |
| `ghcr.io`, `pkg-containers.githubusercontent.com` | Chart and images of Felis |
| `registry-1.docker.io`, `auth.docker.io`, `production.cloudflare.docker.com` | PostgreSQL, image registry, cloudflared, Java runtimes and k3s components |
| `sessionserver.mojang.com`, `api.mojang.com` | Verifying the Minecraft accounts of players |
| `textures.minecraft.net` | Avatars of players in the panel |
| `launcher.mojang.com`, `piston-meta.mojang.com`, `piston-data.mojang.com`, `libraries.minecraft.net` | Vanilla Minecraft server |
| `fill.papermc.io`, `fill-data.papermc.io`, `api.purpurmc.org` | Paper and Purpur |
| `meta.fabricmc.net`, `maven.fabricmc.net`, `meta.quiltmc.org`, `maven.quiltmc.org` | Fabric and Quilt |
| `files.minecraftforge.net`, `maven.minecraftforge.net`, `maven.creeperhost.net`, `maven.neoforged.net` | Forge and NeoForge |
| `api.modrinth.com`, `cdn.modrinth.com` | Mods needed to connect to the game proxy |
| `repo1.maven.org`, `repo.maven.apache.org` | Libraries needed by the server software |
| `api.github.com` | Checking for new versions of Felis, and comparing a development snapshot with a release |
| `www.postgresql.org` | Checking for new versions of the database |
| `mirror.gcr.io` | Vulnerability databases for image scans, needed only if custom images are enabled |

These services may redirect downloads to other content delivery hostnames, which must be allowed as well. Addresses of server software that is not used need not be allowed.

### Install through a proxy {#proxy}

If the host cannot reach GitHub or Docker Hub directly, Felis can be installed through an HTTP proxy. If only Docker Hub is out of reach, a [registry mirror](#registry-mirrors) is enough. The proxy address has the form `<host>:<port>` and is written in two places: the first is used to download the install script, the second during the installation.

```bash
curl -x http://<proxy address> -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo https_proxy=http://<proxy address> bash -s -- --dev
```

k3s and the downloads of server software, mods and Java runtimes use this proxy as well, and keep it after the installation. While the proxy cannot be reached, server software and mods are downloaded directly. Write the install command of a worker node in the same way.

- If the proxy program runs on the same host, let it listen on the network address of the host and accept connections from `10.42.0.0/16`, and enter that address, for example `192.168.1.10:7890`. Pods in the cluster cannot reach a proxy at `127.0.0.1`, so with that address server software, mods and Java runtimes are downloaded directly.
- Special characters in a user name or password are percent-encoded; `#`, for example, is written as `%23`.
- Private networks and the known cluster nodes are reached without the proxy. If the nodes connect to each other at public addresses, add `no_proxy=` after `https_proxy=…` with a comma-separated list of these networks and node addresses.
- k3s keeps its proxy settings in `/etc/systemd/system/k3s.service.env`, or `k3s-agent.service.env` on a worker node. If k3s is already on the host, the installer updates this file and restarts k3s; running servers are not affected. If the file does not exist, the installer prints a warning; set the proxy where that service keeps its environment variables.

If Felis was first installed without a proxy, run the same command to switch to one. When Felis is upgraded, the proxy address must again be entered in both places of the install command. Without the second one, the installer downloads directly, while k3s and the downloads in the cluster keep the earlier proxy. To change the proxy, enter the new address. To stop using a proxy, run:

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo https_proxy= bash -s -- --dev
```

The verification of player logins, player avatars, mail and object storage always connect directly. The host must still be able to reach `sessionserver.mojang.com` and `api.mojang.com` directly, as well as the address of a third-party authentication site if one is used. If `textures.minecraft.net` cannot be reached directly, the panel shows a generic icon in place of the avatars of official accounts; everything else keeps working.

### Use a registry mirror {#registry-mirrors}

If a mirror of Docker Hub is available, add `--docker-mirror` to the install command:

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev --docker-mirror https://<mirror address>
```

k3s and the copy of the Java runtimes download the images of Docker Hub from this address first, and from Docker Hub if the mirror cannot supply an image. The images of Felis itself are on `ghcr.io` and do not go through the mirror.

- The address has no path. Without `https://`, it is reached over HTTPS.
- The installer checks the address before it changes the host, and stops if the mirror does not work.
- The setting is kept by upgrades and need not be repeated. To change it, enter the new address; to stop using a mirror, enter `none`.
- Each host has its own setting. With several hosts, add the option to the install command of every controller and worker node.
- If the mirror runs on the controller itself, let it listen on the network address of the host and enter that address. Pods in the cluster cannot reach a mirror at `127.0.0.1`, so with that address the Java runtimes are still downloaded from Docker Hub.

The address is stored in `/etc/rancher/k3s/registries.yaml`. If Felis is already installed, changing the address restarts k3s; running servers are not affected.

#### Maintain registries.yaml yourself {#own-registries-yaml}

The installer maintains `/etc/rancher/k3s/registries.yaml` while the file holds only addresses for `docker.io` and the image registry of the platform. If the file has other settings, such as other registries, accounts or certificates, the installer leaves it unchanged, and an installation with `--docker-mirror` stops. In this case, set the mirror in the file yourself. After the installation, add the entry printed by the installer under `mirrors:`, with the IP address from that output:

```yaml
mirrors:
  docker.io:
    endpoint:
      - "https://<mirror address>"
  "registry.felis.svc:5000":
    endpoint:
      - "http://<IP address of the registry>:5000"
```

Save the file and restart k3s. On a worker node, the service is `k3s-agent`:

```bash
sudo systemctl restart k3s
```

Each run of the installer also uses the first mirror of Docker Hub in this file for the copy of the Java runtimes. If that mirror requires an account, the Java runtimes are still downloaded from Docker Hub.
