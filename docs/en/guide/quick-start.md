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
| System | 64-bit Linux with systemd | Ubuntu 24.04 LTS is recommended |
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

For a host on a home network, forward both ports to it in the router, and confirm that the internet connection has a public IPv4 address.

Then check the firewall on the host itself:

```bash
sudo ufw status
```

If the output is `Status: active`, run the following commands. If it is `Status: inactive` or the command is not found, skip this step:

```bash
sudo ufw allow 25565/tcp
sudo ufw allow 30443/tcp
sudo ufw allow from 10.42.0.0/16
sudo ufw allow from 10.43.0.0/16
```

### Add swap space {#swap}

Swap space is recommended on a host with 4 GB of memory. Felis also uses it to hibernate servers with nobody online; without enough swap, servers are stopped instead. Check with `swapon --show`. If it prints nothing, run:

```bash
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

Sizes for other hosts are listed in [Swap space](/en/guide/requirements#swap).

## Install Felis {#install}

Sign in to the host over SSH and run:

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
```

The installer downloads components from GitHub, `get.helm.sh`, `ghcr.io` and Docker Hub, so the time it takes depends on the network speed. If a slow network causes a timeout, run the same command again to continue.

When the installation finishes, the terminal prints the setup link, followed by a list of useful commands:

```text
https://10.0.0.5:30443/setup#token=……
```

If the installer stops partway, look up the last error line in [The installer stops](/en/operations/troubleshooting#installer-stops).

## Initial setup {#owner}

The setup link is valid for 30 minutes and can be used once.

1. Check the address in the link. Addresses starting with `10.`, `172.16`–`172.31` or `192.168.` are private addresses of the host. To open the link from the internet, replace the address with the public IP and keep the rest, for example `https://203.0.113.10:30443/setup#token=……`.
2. Open the link in a browser. Felis uses a self-signed certificate by default. When the browser warns that the connection is not private, choose **Advanced** and continue.
3. The **Instance initialization** page has five steps. Leave the first four unchanged and select **Admin credentials**.
4. Set up a sign-in method for the Owner:
   - **TOTP authenticator**: select **Configure TOTP**, then **QR code**, scan it with an authenticator app on a phone, enter the 6-digit code and select **Verify & enable**.
   - **Password sign-in**: enter a password of at least 12 characters and select **Set password**.
5. Select **Finish & open dashboard**.

From then on, sign in at `https://<public IP>:30443` with **Sign in with password** or **Sign in with authenticator (TOTP)**. The username is `owner`.

::: tip When the setup link no longer works
If the link has expired or has been used, create a new one on the host:

```bash
sudo felis setup-link -new-link -public-host <public IP>
```
:::

If the page does not open, see [The panel does not open](/en/operations/troubleshooting#panel-unreachable).

## Create a server {#create}

1. On the **Dashboard**, select **Create first server**.
2. Enter a **Server name**, for example `survival`. If the name contains no Latin letters or digits, for example because it is entirely in Chinese, enter lowercase letters in the **Name** and **Subdomain** fields, which open automatically.
3. For **Server software**, choose **Paper**. For **Game version**, keep the default, which is the newest release. Mods require Fabric, Forge or NeoForge; see [Server software](/en/guide/software#types).
4. For **Memory**, enter `2` on a 4 GB host, or `4` on a host with 8 GB or more.
5. For **Autostart policy**, choose **Public — any player join wakes it**.
6. Accept the Minecraft EULA and select **Create**.
7. On the server page, select **Wake** and wait until the status changes to **Running**. The first start downloads the server software; progress is shown on the **Console** tab.

If the status changes to **Failed to start**, see [Server does not start](/en/guide/server-problems).

## Set the default server {#entry}

Felis sends players to a server according to the address they connect to. A connection by IP address carries no server name, so a default server must be chosen:

1. Open **Platform → Platform settings** and select the **Player entry** tab.
2. Under **Player entry policy**, set:

   | Setting | Value |
   | --- | --- |
   | Entry mode | **Direct to main server** |
   | Main server | The server created above |
   | When the destination is offline | **Start automatically and wait** |
   | Startup waiting space | **Login space (Limbo)** |
   | Require panel account linking | Off |

3. Select **Save entry policy**.

::: warning
Selecting **Direct to main server** changes **When the destination is offline** to **Reject with an explanation**. Change it back to **Start automatically and wait**; otherwise joining the game cannot wake a hibernated server.
:::

## Join the game {#join}

1. Start Minecraft Java Edition in the same version as the server.
2. Select **Multiplayer → Add Server**, enter the public IP of the host as the server address, and select **Done**.
3. Select the server and join.

Other players join with the same version and address. Felis accepts Minecraft accounts. Accounts from LittleSkin and other third-party authentication sites require an [authentication source](/en/guide/player-entry#add-auth-source).

After 10 minutes with nobody online, the server hibernates, and it resumes when a player connects. To keep it running, turn off [idle handling](/en/guide/server-power#idle).

If joining fails, look up the message shown in the game in [Cannot connect to a server](/en/guide/join-problems).

## Further configuration {#next}

- [Install plugins and mods](/en/guide/plugins)
- [Grant operator status and turn on the whitelist](/en/guide/server-players)
- [Change the difficulty, player limit and other `server.properties` settings](/en/guide/game-settings)
- [Import a single-player or existing world](/en/guide/import-world)
- [Backups and restore](/en/guide/server-backups)

With several servers, a domain gives each server its own address, such as `survival.example.com`; see [Domains and HTTPS](/en/operations/access). Without a domain, [nip.io addresses](/en/operations/access#no-domain) can be used.
