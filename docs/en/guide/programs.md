---
title: Programs
description: Run any container image, uploaded files and commands on the platform, such as frp clients, websites, databases and bots, and make servers reachable from the internet through frp.
searchWords:
  programs: container app proxy bot Docker custom command
  create: image start command jar java -jar root environment variables
  examples: nginx website database MySQL PostgreSQL Python Node.js
  files: mount volume persistent data
  frp: tunnel tunnelling frpc frps port forwarding no public IP ngrok
  network: local network LAN permissions database connection Velocity BungeeCord
---

# Programs {#programs}

A **program** runs any software in a container of its own, such as an frp client, a website, a database or a bot. The image, the start command, the files and the ports can be set freely. By default, a program runs as root inside its container.

Only the Owner and admins can view, create and manage programs. They are listed under **Programs** in the sidebar of the panel. A program belongs to no user and does not count towards any [quota](/en/guide/server-resources#quotas).

::: warning
Programs can reach the host, the local network and the servers of the platform. Run only images and files from sources you trust.
:::

## Creating a program {#create}

1. Open **Programs**, select **New program** and enter a name.
2. Fill in **Image** and **Start command (optional)**. Under **Fill in for**, **frp client** and **Java program** enter the matching image, command and resources, all of which can still be changed.
3. To run a program of your own, select its files under **Upload files (optional)**.
4. Fill in **Memory** and **Storage**, and select **Create**.

| Setting | Description |
| --- | --- |
| Image | The address in a registry, for example `nginx:1.29` or `ghcr.io/<user>/<image>:<tag>`. Without a registry, Docker Hub is used. The image must be available anonymously and support the processor architecture of the host. |
| Start command | Runs through `/bin/sh` in the folder `/data` and may span several lines. If empty, the command of the image is used. |
| Upload files | Stored in `/data`. Uploaded programs and scripts can be executed directly. |
| Startup arguments | Added after the command of the image. Each entry is one complete argument. Available only while the start command is empty. |
| Environment variables | A list of names and values; see the documentation of the image. |
| Extra ports | Ports that must be reachable from outside the platform. The platform assigns the external ports; see [Extra ports](/en/guide/server-settings#extra-ports). |
| Mounts | Show a file or folder from `/data` at another path of the container; see [Files and mounts](#files). |
| Run as | A numeric user in the form `uid` or `uid:gid`. If empty, the program runs as root. |
| Allow game servers to connect to this program | See [Network](#network). |

Startup arguments and the settings below them are under **More settings**. Every setting except the ID can be changed later. To change the image, the start command, the mounts or the user, select **Change** under **Settings → What it runs**; the change takes effect after a restart.

A program stays on the build its tag pointed to when the program was created. To update it, select **Use the build this tag points to now** in the same dialog.

### Examples {#examples}

| Purpose | Image | Start command | Other settings |
| --- | --- | --- | --- |
| Uploaded Linux program | `debian:13` | `./app` | Upload `app` |
| Uploaded jar | `eclipse-temurin:21-jre` | `java -jar app.jar` | Upload `app.jar` |
| Python script | `python:3.14-slim` | `pip install -r requirements.txt && exec python bot.py` | Upload `bot.py` and `requirements.txt` |
| Static website | `nginx:1.29` | Empty | Mount `html` at `/usr/share/nginx/html` and add the extra port TCP 80 |
| PostgreSQL | `postgres:18` | Empty | Environment variable `POSTGRES_PASSWORD`; mount `db` at `/var/lib/postgresql` |

- The start command can install packages, for example `apt-get update && apt-get install -y ffmpeg`. Packages are installed outside `/data` and are therefore installed again at every start.
- If the command has several steps, put `exec` before the last one, so that the program receives the signal to end when it is stopped and has 30 seconds to save its data. Without it, stopping kills the program right away.

## Files and mounts {#files}

The files of a program are stored in `/data` and managed on the **Files** tab. Changes outside this folder and the mounted paths are lost at a restart.

If an image keeps its data at another path, or reads its configuration from a fixed path, add a mount:

- **Source** is a relative path in `/data`, either a file or a folder. If it does not exist, it is created as a folder before the start.
- **Path in the container** is an absolute path, for example `/etc/nginx/conf.d`. The source hides whatever the image has at that path.

When a program runs as root, its files keep their owners, so images that switch users by themselves, such as databases, work without further settings. If **Run as** is filled in, all files are given to that user before every start.

## Network {#network}

Programs can reach the internet, the local network and the host, as well as these targets on the platform:

| Target | Address |
| --- | --- |
| Other programs | `<program ID>:<port>`, any port |
| Extra ports of a server | `<server ID>:<internal port>` |
| Game port of a server | `<server ID>:25565`, except for the login space, the lobby and protected servers |
| Game entry | `felis-velocity.felis:25565` |

How to connect to a program depends on where the connection comes from:

| From | How |
| --- | --- |
| Other programs | Use `<program ID>:<port>` directly. |
| Plugins and mods on the game servers | Turn on **Allow game servers to connect to this program**, then use `<program ID>:<port>`, for example `jdbc:postgresql://<program ID>:5432/postgres`. |
| Devices outside the platform | Add an [extra port](/en/guide/server-settings#extra-ports) under **Settings → Network** and use the address shown in the panel. |

Programs cannot reach the database, the internal interfaces and the image registry of the platform, the RCON ports of the servers, or the instance metadata address of cloud providers.

The servers of the platform admit only players who join through the game entry, so they cannot be backends of a Velocity or BungeeCord of your own. To build such a network, run both the proxy and its backend servers as programs.

## Making servers reachable through frp {#frp}

If the host has no public IP, an frp server can forward the connections of the players. This requires a host with a public IP that runs frps, or a server from an frp provider, and its address, port and token.

1. Open **Programs** and select **New program**. Select **frp client** under **Fill in for**, enter a name and select **Create**.
2. On the **Tunnels** tab, fill in **frp server address**, **Port** and **Token**. They match `bindPort` and `auth.token` of frps.
3. Select **Add rule**, choose **Game entry** under **Forward to**, and enter the **External port**, the port of the frp server players connect to. With 25565, players do not need to enter a port.
4. Select **Save tunnels**, then start the program. `start proxy success` on the **Log** tab shows that the tunnel has been established.
5. Open the external port in the firewall and the security group of the frp server.

Players connect with the address of the frp server and then enter a server according to the [player entry policy](/en/guide/player-entry). The platform still sees the real IP address of each player. Players who connect to the host directly are not affected.

### Domain {#frp-domain}

If the platform has a root domain, point the DNS records of `<root domain>` and `*.<root domain>` to the IP address of the frp server. Players can then connect with the address of each server.

- Leave the records of `console.<root domain>` and `op.console.<root domain>` unchanged. To reach the panel from the internet, [Cloudflare Tunnel](/en/operations/access#cloudflare) can be used.
- When [checking the current domain](/en/operations/access#after-change-domain), the DNS line reports that the records do not point to the host. This is expected.

### Forwarding rules {#tunnels}

Each rule on the **Tunnels** tab forwards one port of the frp server to one of these targets:

| Forward to | Purpose |
| --- | --- |
| Game entry | Player connections, TCP only |
| Server or program | An [extra port](/en/guide/server-settings#extra-ports) of a server, for example for voice chat or a web map; any port of a program |
| Another address | Any address on the host, in the local network or on the internet, for example port 22 of `192.168.1.10` |

Select **Add rule**, fill in the rule, and select **Save tunnels**. If the program is running, select **Restart program** to apply the new rules. The restart interrupts the connections through the tunnels.

- If **External port** is empty, the frp server assigns a port, which is shown in the log.
- Player connections must lead to the **Game entry**. Players who are forwarded to port 25565 of a server directly bypass the sign-in check of the platform, and most servers refuse them.
- Before forwarding to any other port of a server, add it as an extra port in the settings of that server.
- A program can have up to 64 rules. If several clients share one frp server, filling in **User (optional)** keeps the names of their rules apart.

### Editing frpc.toml directly {#frpc-toml}

The tunnel settings are stored in `frpc.toml` in the files of the program. To use an option the panel does not offer, edit this file on the **Files** tab and restart the program.

- Rules the panel cannot edit, such as those of type `http`, are shown on the **Tunnels** tab by name only and are kept when saving.
- Saving on the **Tunnels** tab removes the comments in the file.

If a provider requires its own client, upload that client or enter its image, and set the start command as the provider describes.

## Managing programs {#manage}

Starting, stopping, files, schedules and resources work as they do for servers. The differences are:

| Item | Rule for programs |
| --- | --- |
| Autostart and hibernation | Not available. A program runs until it is stopped. |
| Process exit | With exit code 0, the program stops. Any other exit is treated as a [crash](/en/guide/server-power#crash-restart), and the program is restarted. |
| Log | Shown only while the program is running; commands cannot be entered. To keep a log, let the program write it to a file. |
| Backups | Not included in the daily automatic backups. Stop the program and back it up by hand, or use a [scheduled task](/en/guide/schedules), which stops a running program and starts it again after the backup. A backup contains only the files in `/data`. |
| Protection | With **Program protection** on, only the Owner can operate, change or delete the program. |
| Deletion | The platform archives the files first and keeps the archive for 90 days by default. |

## Common problems {#problems}

| Symptom | Solution |
| --- | --- |
| The program does not start and shows `ErrImagePull` or `ImagePullBackOff` | Check the address and the tag of the image, and whether it is available anonymously. If the host cannot reach Docker Hub, see [Use a registry mirror](/en/guide/deployment#registry-mirrors). |
| The panel shows `/bin/sh: no such file or directory` | The image has no shell and cannot run a start command. Leave the start command empty and use **Startup arguments**. |
| The panel shows `no match for platform in manifest` or `exec format error` | The image, or the uploaded program respectively, does not support the processor architecture of the host. |
| The panel shows `not found` | The program named in the start command does not exist. Check the file name, and whether the image contains the command. |
| Other devices cannot connect to the program | Check that the extra port has been added, that the program listens on `0.0.0.0`, and that the firewall and the security group allow the external port. |
| The log shows `token in login doesn't match` | **Token** differs from the token of the frp server. |
| The log shows `port already used` or `port not allowed` | The external port is taken, or outside the range the frp server allows. Use another port. |
| The log shows that the tunnel is established, but players cannot connect | Check that the firewall and the security group of the frp server allow the external port. |
| The log shows `connect to local service … timeout` | The target of the rule is not running, or its port is not open. Check the [forwarding rules](#tunnels). |
