---
title: Quick start
description: Install Felis on a Linux host, create the first Minecraft server and join the game by IP address.
searchWords:
  quick-start: tutorial getting started beginner setup host
---

# Quick start {#quick-start}

This page starts with a new Linux host and covers installation, initial setup, creating a server and joining the game. It uses IP addresses throughout; no domain is needed.

::: danger For testing only
Felis is in early development, and an update may bring incompatible changes or data loss. Use a host that holds no other important data, and [download world backups](/en/guide/server-backups#download) regularly.
:::

## Prepare a host {#prepare}

| Item | Minimum | Notes |
| --- | --- | --- |
| System | 64-bit Linux with systemd | Ubuntu 24.04 LTS is recommended. Rocky Linux, AlmaLinux, CentOS and RHEL must be version 9 or later; install the [packages they need](/en/guide/requirements#red-hat-family) first |
| CPU | 2 cores | |
| Memory | 4 GB | Enough for one small server; 8 GB or more is recommended for modded servers |
| Disk | 40 GB | |
| Network | A public IPv4 address | Not needed for use within a local network |

### Open the ports {#ports}

In the security group (or firewall) of the cloud provider's console, allow these inbound ports:

| Port | Purpose |
| --- | --- |
| 25565/tcp | Game connections |
| 30443/tcp | Panel |

For a host on a home network that is to be reached from the internet, forward both ports to it in the router, and [confirm that the internet connection has a public IPv4 address](/en/guide/faq#no-public-ip).

The firewall on the host itself depends on the system:

| System | Firewall | What to do |
| --- | --- | --- |
| Rocky Linux, AlmaLinux, CentOS, RHEL, Fedora | firewalld | Nothing; the installer opens the ports |
| Ubuntu, Debian | ufw | Run `sudo ufw status`. If the output is `Status: active`, run the following commands; otherwise nothing |

::: code-group

```bash [Ubuntu and Debian only (ufw)]
sudo ufw allow 25565/tcp
sudo ufw allow 30443/tcp
sudo ufw allow from 10.42.0.0/16
sudo ufw allow from 10.43.0.0/16
```

:::

For any other firewall, see [Host firewall](/en/guide/requirements#firewall).

### Swap space {#swap}

If the host has no swap space, the installer creates a swap file that holds hibernated servers. No manual steps are needed. For the size and for adding swap space manually, see [Swap space](/en/guide/requirements#swap).

## Install Felis {#install}

Sign in to the host over SSH and run:

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
```

If the command reports `sudo: command not found` or `curl: command not found`, [install `sudo` and `curl`](/en/guide/requirements#debian) first, then run it again.

The installer downloads components from GitHub, `get.helm.sh`, `ghcr.io` and Docker Hub. This takes about 3 minutes with a fast connection and longer with a slow one. If a slow network causes a timeout, run the same command again to continue. If the host cannot reach GitHub or Docker Hub directly, see [Install through a proxy](/en/guide/deployment#proxy).

When the installation finishes, the last line of the output is the setup link:

```text
https://203.0.113.10:30443/setup#token=……
```

If the installer stops partway, look up the line that starts with `[felis] ERROR:` in [The installer stops](/en/operations/troubleshooting#installer-stops), solve the problem, then run the same command again.

## Initial setup {#owner}

The setup link is valid for 30 minutes and can be used once.

1. Check the address in the link. On hosts of the major cloud providers it is the public IP. Addresses starting with `10.`, `172.16`–`172.31` or `192.168.` are private addresses of the host. To open such a link from the internet, replace the address with the public IP and keep the rest. On the same local network as the host, keep the address.
2. Open the link in a browser. Felis uses a self-signed certificate by default. When the browser warns that the connection is not private, choose **Advanced** and continue.
3. The first step of the **Instance initialization** page is **Sign-in method**. Set up one of the following:
   - **Authenticator app (TOTP)**: select **Set up authenticator app**, then **QR code**, scan it with an authenticator app on a phone, enter the 6-digit code and select **Verify & enable**.
   - **Password sign-in**: enter a password of at least 12 characters twice and select **Set password**.
4. Select **Open dashboard** at the bottom of the page. The remaining steps are optional; see [Completing the setup](/en/guide/deployment#setup-wizard).

From then on, sign in at `https://<public IP>:30443`, or with the local IP address of the host on the same local network. Select **Sign in with the owner password** or **Sign in with authenticator (TOTP)**. The username is `owner`.

After a root domain has been set, administration moves to `https://op.console.<root domain>:30443`. At any other address, the panel shows **Open the admin console**; see [The two addresses of the panel](/en/operations/access#panel-hostnames).

::: tip When the setup link no longer works
If the link has expired or has been used before a sign-in method was set, create a new one on the host:

```bash
sudo felis setup-link
```

Check the address in the link as in step 1.
:::

If the page does not open, see [The panel does not open](/en/operations/troubleshooting#panel-unreachable).

## Create a server {#create}

1. On the **Dashboard**, select **Create first server**.
2. Enter a **Server name**, for example `survival`. If the name is entirely in Chinese, the platform assigns an ID such as `server-1`; to choose one yourself, select **Edit ID & address**.
3. For **Server software** and **Game version**, keep the defaults, **Paper** and the newest release. Mods require Fabric, Forge or NeoForge; see [Server software](/en/guide/software#types).
4. For **Memory**, enter `2` on a 4 GB host, or `4` on a host with 8 GB or more.
5. For **Autostart policy**, choose **Public — any player join wakes it**.
6. Keep **Start after creation** ticked, accept the Minecraft EULA and select **Create**.
7. The panel opens the page of the server, which begins to start. Wait until the status changes to **Running**. The first start downloads the server software and generates the world, which usually takes a few minutes; the current stage and the elapsed time are shown on the **Console** tab.

If a message says that the required Java runtime is not ready yet, the platform is still downloading Java. Wait a few minutes and select **Create** again. If the message persists, see [The Java runtime is unavailable](/en/operations/troubleshooting#runtime-unavailable).

On a slow network, raise the **Start time limit** in the **Settings** of the server (5 minutes by default). The change also applies to a start that is in progress.

If the status changes to **Failed to start**, see [Server does not start](/en/guide/server-problems).

## Join the game {#join}

1. Start Minecraft Java Edition in the same version as the server.
2. Select **Multiplayer → Add Server**, enter the address shown at the top of the server page as the server address, and select **Done**. It is the IP address used to open the panel.
3. Select the server and join.

While the platform has only one server, connections by IP address enter that server. With several servers, they enter the one created first. [Another default server](/en/guide/player-entry#single-server) can be chosen, or [a domain](/en/operations/access#change-domain) gives each server an address of its own.

Other players join with the same version. From the internet, they enter the public IP of the host; on the same local network as the host, its local IP address (for example `192.168.1.10`). Felis accepts Minecraft accounts. Accounts from LittleSkin and other third-party authentication sites require an [authentication source](/en/guide/player-entry#add-auth-source).

After 10 minutes with nobody online, the server hibernates, and it resumes when a player connects. To keep it running, turn off [idle handling](/en/guide/server-power#idle).

If joining fails, look up the message shown in the game in [Cannot connect to a server](/en/guide/join-problems).

## Further configuration {#next}

- [Install plugins and mods](/en/guide/plugins)
- [Grant operator status and turn on the whitelist](/en/guide/server-players)
- [Change the difficulty, player limit and other `server.properties` settings](/en/guide/game-settings)
- [Import a single-player or existing world](/en/guide/import-world)
- [Backups and restore](/en/guide/server-backups)

With several servers, a domain gives each server its own address, such as `survival.example.com`; see [Domains and HTTPS](/en/operations/access). Without a domain, [nip.io addresses](/en/operations/access#no-domain) can be used.
