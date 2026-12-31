---
title: Frequently asked questions
description: Frequently asked questions about hardware, domains, accounts, server management, backups, sign-in and moving hosts.
searchWords:
  no-public-ip: frp ngrok
  rename: rename
  move-host: new machine
---

# Frequently asked questions {#faq}

For error messages, see [Cannot connect to a server](/en/guide/join-problems), [Server does not start](/en/guide/server-problems) and [Installation and platform problems](/en/operations/troubleshooting).

## Installation {#before-install}

### What is Felis? {#what-is-felis}

Felis is a Minecraft server management platform installed on your own Linux host. After installation, several Minecraft Java Edition servers can be created, started, backed up and managed in a browser. Felis is free and open source under AGPL-3.0, and does not include a host.

### What hardware is required? {#hardware}

A 64-bit Linux host with at least 4 GB of memory and 40 GB of disk. The platform itself uses about 1 GB of memory; the rest is available to game servers. 4 GB is enough for one small server. For several servers or for mods, 8 GB or more is recommended; see [Recommended sizes](/en/guide/requirements#recommendations).

### Can it be installed on Windows? {#windows}

No. Felis supports Linux only. It can be installed on a Linux cloud server or in a Linux virtual machine. The computers that run the Minecraft client are not affected.

### Can it be installed on a host that already runs Docker or another panel? {#coexist}

Docker can run next to Felis. If another program uses port 25565 or 30443, the installer stops and names that program; see [Hosts with existing software](/en/guide/deployment#existing-software).

### Can it be used without a domain? {#no-domain}

Yes. Players connect with the public IP address of the host. If the platform has only one server, they enter it directly; if it has several, they enter the [default server](/en/guide/player-entry#single-server). If the [lobby](/en/guide/player-entry#lobby) is enabled and no default server has been chosen, they enter the lobby. Without a domain, passkeys are unavailable and browsers warn about the certificate when opening the panel.

### Can it be used without a public IP? {#no-public-ip}

Yes. Devices on the same local network connect with the local IP address of the host. For connections from the internet, prepare an frp server and [create an frp client](/en/guide/programs#frp) on the platform, which forwards the connections of the players. The panel can be reached through [Cloudflare Tunnel](/en/operations/access#cloudflare), which does not carry game connections.

To check whether an internet connection has a public IP, look up the IPv4 address of the WAN port on the status page of the device that dials in (the router or the modem), and compare it with the address shown by an IP lookup website. Turn off proxies and VPNs for the lookup.

| WAN address | Result |
| --- | --- |
| Same as the lookup result | The connection has a public IP |
| Starts with `192.168.` | The modem usually dials in. Check the WAN address on the modem, and forward the ports there as well |
| Any other address, for example starting with `100.64`–`100.127` | There is usually no public IP, and port forwarding has no effect. A public IP can be requested from the internet provider |

## Connections and accounts {#playing}

### Can phones, consoles or Bedrock Edition connect? {#bedrock}

No. Felis supports Minecraft Java Edition only and does not include Geyser or other Bedrock bridges. The panel can be used in a phone browser.

### Can offline ("cracked") accounts connect? {#offline-accounts}

Offline accounts cannot connect. Without a Minecraft account, an account from a third-party authentication site such as LittleSkin can be used: [add the site to the platform](/en/guide/player-entry#add-auth-source), then set up the launcher as described in [Accounts from third-party authentication sites](/en/guide/players#no-premium-account).

### What does "This address leads to no server" mean? {#no-destination}

The connection used an IP address or an unknown domain, and the platform has a root domain and several servers, so the destination is not clear. Connect with the server's own address, or have the platform Owner [choose a default server](/en/guide/player-entry#single-server).

### Do players need to register an account? {#need-account}

In Team operations mode (the default), no: players connect directly. If the platform [requires panel account linking](/en/guide/player-entry#web-login), a binding code must be entered in a browser on the first connection, which creates the account automatically.

### How many players can a server have? {#max-players}

Felis sets no limit. The limit is the **Maximum players** setting of the server; see [server.properties](/en/guide/game-settings#common-settings). The number a server can actually handle depends on memory and CPU.

## Server management {#managing}

### Why does a server stop by itself? {#stopped-by-itself}

By default, a server hibernates after 10 minutes with nobody online, and starts when a player connects again if its [autostart policy](/en/guide/server-power#autostart) allows it. A server created through self-service uses the **Owner only** policy by default and starts only when its owner, a collaborator or an admin connects. To keep it running, turn off [idle handling](/en/guide/server-power#idle). If it stopped because of a crash or a full disk, see [The server stops by itself](/en/guide/server-problems#stopped-by-itself).

### How are plugins, mods and modpacks installed? {#plugins}

Upload the JAR on the **Plugins and mods** tab of the server, then restart it. Plugins are for Paper and Purpur; mods are for Fabric, Quilt, Forge and NeoForge. For a modpack, use the server pack provided by its author; see [Modpacks](/en/guide/plugins#modpacks).

### How is a single-player world used on a server? {#single-player-world}

Stop the server, upload the folder of the world, and rename it to `world` in place of the existing world; see [Importing a world](/en/guide/import-world).

### How is a player made an operator? {#op}

Run `op <player name>` on the **Console** tab of the server; see [Operators](/en/guide/server-players#op).

### Can a damaged world be rolled back? {#rollback}

Yes. Choose a backup on the **Backups** tab of the server and restore it; see [Backups and restore](/en/guide/server-backups#restore). By default, the platform creates a daily backup of every server that someone has joined.

### Is SFTP or FTP available? {#sftp}

Felis does not provide SFTP or FTP. The **Files** tab can upload files and folders, download from a URL, extract and create archives, and edit files online; see [File manager](/en/guide/files).

### Can the name or address of a server be changed? {#rename}

To rename a server, change its **Display name** on the **Settings** tab. The server ID and subdomain are fixed at creation. For a new address, create another server and [move the world](/en/guide/import-world#move-server).

### Can each server have a different domain? {#domain-per-server}

No. The platform uses one root domain, and the address of each server is `<subdomain>.<root domain>`.

### Can the icon and description (MOTD) in the server list be customised? {#motd}

No. The server list shows the name and status provided by Felis. The `motd` and `server-icon.png` of the server are not shown. When the address matches no server, the list shows the general description of the platform.

### How is a resource pack used? {#resource-pack}

Felis does not host resource packs. Upload the pack to a URL that allows direct downloads, then fill in **Resource pack URL** and **Resource pack SHA-1**; see [server.properties](/en/guide/game-settings#change-settings).

### Can several people manage one server? {#shared-management}

Yes. Each server has one owner, and other accounts join as [collaborators](/en/guide/collaborators), who are added by an admin or the platform Owner.

### Can an AI tool manage the servers? {#ai-tools}

Yes. Tools that support MCP, such as Claude Code, Codex and ChatGPT, can connect to Felis and read logs, change configuration files and manage servers within the selected permissions; see [AI tools (MCP)](/en/guide/mcp).

### Can the server status be sent to Discord or another chat app? {#notifications}

Felis supports [e-mail notifications](/en/guide/server-settings#notifications) only. For chat apps, install a suitable plugin on the game server, or write a script against the [API](/en/reference/api#api-keys).

## Platform {#platform}

### What if a password is forgotten or sign-in fails? {#sign-in}

**Can't sign in?** at the bottom of the sign-in page gives the same instructions.

| Account | Solution |
| --- | --- |
| Ordinary account | There is no password. Run `/link` in the game to get a binding code and [sign in with it](/en/guide/account#sign-in-with-code). |
| Admin | The platform Owner [creates a sign-in link](/en/guide/administration#user-details) in the user details. |
| Platform Owner | Run `sudo felis break-glass` on the host; see [Recovering Owner access](/en/operations/owner-recovery). |

### What if the panel does not open after installation? {#panel-unreachable}

The most common cause is a security group of the cloud provider that does not allow 30443/tcp. Check the items in [The panel does not open](/en/operations/troubleshooting#panel-unreachable).

### How is Felis updated? {#update}

Run the upgrade command on the host. Worlds, settings and accounts are kept. Players are disconnected during the upgrade; see [Upgrading](/en/operations/upgrade#update).

### Can a second machine be added? {#second-machine}

Other Linux hosts can be added as worker nodes and managed in the same panel. This feature is experimental; see [Multi-node and high availability](/en/guide/distributed).

### How is the platform moved to another host? {#move-host}

To keep the accounts, servers and worlds, copy the backups to an S3-compatible bucket, then rebuild on the new host; see [Moving to another host](/en/operations/offsite#move-host). With only a few servers and no bucket, the worlds can be moved one by one; see [Moving without a bucket](/en/operations/offsite#move-without-bucket). Accounts, collaborators, scheduled tasks and all settings must then be set up again.

### How is Felis uninstalled? {#uninstall}

Download the world backups to be kept first; see [Uninstall and reinstall](/en/operations/uninstall).
