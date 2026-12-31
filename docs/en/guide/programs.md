---
title: Programs
description: Run frp clients, Java programs and container images on the platform, make servers reachable from the internet through frp, and set what a program can reach.
searchWords:
  programs: container app proxy bot Docker
  frp: tunnel tunnelling frpc frps port forwarding no public IP ngrok
  jar: Java proxy java -jar
  reach: local network LAN permissions
---

# Programs {#programs}

**Programs** run software that belongs with the game servers, such as an frp client, a Java proxy or a bot. They are listed under **Programs** in the sidebar of the panel, separately from the servers, and each has its own files, memory limit and storage.

## Kinds of programs {#kinds}

| Kind | What it runs | Who can create it |
| --- | --- | --- |
| frp client | The frpc provided by the platform; its connection and forwarding rules are set in the panel | Admins and regular users |
| Java program | An uploaded jar, on Java 8, 17, 21 or 25 | Admins and regular users |
| Container image | Any image from a registry | Admins |

Regular users can create programs under the same conditions as [servers](/en/guide/create-server#self-service): the platform is in Community hosting, and the account has linked a Minecraft account and has a quota. Their programs count towards the [quota](/en/guide/server-resources#quotas) together with their servers. Programs created by admins belong to the platform and use no quota.

## Making servers reachable through frp {#frp}

If the host has no public IP, an frp server can forward the connections of the players. This requires a host with a public IP that runs frps, or a server from an frp provider, and its address, port and token.

The following steps are carried out by an admin:

1. Open **Programs** and select **New program**. Choose **frp client** as the program to run, and enter a name.
2. Fill in **frp server address**, **Port** and **Token**. They match `bindPort` and `auth.token` of frps.
3. Select **Forward to the game entry** and enter the **External port**, the port of the frp server players connect to. With 25565, players do not need to enter a port.
4. Select **Create**. Once the program has started, `start proxy success` on the **Log** tab shows that the tunnel has been established.
5. Open the external port in the firewall and the security group of the frp server.

Players connect with the address of the frp server and then enter a server according to the [player entry policy](/en/guide/player-entry). The platform still sees the real IP address of each player. Players who connect to the host directly are not affected.

### Domain {#frp-domain}

If the platform has a root domain, point the DNS records of `<root domain>` and `*.<root domain>` to the IP address of the frp server. Players can then connect with the address of each server.

- Leave the records of `console.<root domain>` and `op.console.<root domain>` unchanged. A program cannot forward the panel. To reach the panel from the internet, [Cloudflare Tunnel](/en/operations/access#cloudflare) can be used.
- When [checking the current domain](/en/operations/access#after-change-domain), the DNS line reports that the records do not point to the host. This is expected.

### Forwarding rules {#tunnels}

The **Tunnels** tab of the program lists its forwarding rules. Each rule forwards one port of the frp server to one of these targets:

| Forward to | Purpose | Who can set it |
| --- | --- | --- |
| Game entry | Player connections, TCP only | Admins |
| Server | An [extra port](/en/guide/server-settings#extra-ports) of a server, for example for voice chat or a web map | Admins, and the owner and **Manager** collaborators of that server |
| Local network address | A port of another device in the local network | Admins |

Select **Add rule**, fill in the rule, and select **Save tunnels**. If the program is running, select **Restart program** to apply the new rules. The restart interrupts the connections through the tunnels.

- If **External port** is empty, the frp server assigns a port, which is shown in the log.
- Before forwarding to a server, add the extra port in the settings of that server.
- A program can have up to 64 rules. If several clients share one frp server, filling in **User (optional)** keeps the names of their rules apart.

### Editing frpc.toml directly {#frpc-toml}

The tunnel settings are stored in `frpc.toml` in the files of the program. To use an option the panel does not offer, edit this file on the **Files** tab and restart the program.

- Rules the panel cannot edit, such as those of type `http`, are shown on the **Tunnels** tab by name only and are kept when saving.
- Saving on the **Tunnels** tab removes the comments in the file.
- If a rule written directly needs to reach the platform or the local network, change the [reachable targets](#reach) by hand.

If a provider requires its own client, an admin can run that client as a [container image](#image).

## Running a Java program {#jar}

1. Select **New program** and choose **Java program**.
2. Choose the jar to upload and the Java version. Follow the instructions of the program; if the version is too low, the program exits right after it starts.
3. Fill in **Memory** and **Storage**, and select **Create**.

The program runs in the root folder of its files, where its configuration and data are kept. They can be managed on the **Files** tab. JVM arguments, startup arguments and environment variables are set under **Advanced startup settings** on the **Settings** tab; see [JVM and startup arguments](/en/guide/server-settings#startup-settings). To change the jar or the Java version, select **Change** under **What it runs** on the **Settings** tab.

## Running a container image {#image}

After choosing **Container image**, an admin fills in:

| Setting | Description |
| --- | --- |
| Image address | The full address with registry and tag, for example `docker.io/nginxinc/nginx-unprivileged:1.29`. The registry must allow anonymous access. |
| Start command | Optional. One argument per entry; it is not parsed as a shell command. If empty, the command of the image is used. |

- The program runs as an ordinary user without any rights on the host. An image that requires root cannot start; use a rootless image of the same software.
- Data to be kept must be written to `/data`. Changes in other folders are lost at a restart.
- The program stays on the build the tag pointed to when it was created. To update it, select **Change** under **What it runs** on the **Settings** tab, and select **Use the build this tag points to now**.

## Reachable targets {#reach}

By default, a program can reach only the internet. To let it reach other targets, select **Change** next to **Reachable targets** on the **Settings** tab. The change takes effect within seconds of saving:

| Target | Address used by the program | Who can open it |
| --- | --- | --- |
| Game entry | `felis-velocity.felis:25565` | Admins |
| Extra ports of a server | `<server ID>:<internal port>` | Admins, and the owner and **Manager** collaborators of that server |
| Local network addresses | The IP address of the device | Admins |

For an frp client, the reachable targets are set from the forwarding rules when the tunnels are saved.

These targets can never be reached:

- **The game port of a server.** Players join through the game entry, where the platform verifies their identity. A Velocity or BungeeCord of your own therefore cannot use the servers of the platform as backends.
- **The host and the components of the platform**, including the panel, the database and the image registry.

If other devices need to connect to a program, add an [extra port](/en/guide/server-settings#extra-ports) under **Settings → Network**. The platform assigns the external port.

## Managing programs {#manage}

Starting, stopping, files, schedules, collaborators and resources work as they do for servers, with the same [permission levels](/en/guide/servers#permissions). The differences are:

| Item | Rule for programs |
| --- | --- |
| Autostart and hibernation | Not available. A program runs until it is stopped. |
| Process exit | With exit code 0, the program stops. Any other exit is treated as a [crash](/en/guide/server-power#crash-restart), and the program is restarted. |
| Log | Shown only while the program is running. To keep a log, let the program write it to a file. |
| Backups | Not included in the daily automatic backups. Stop the program and back it up by hand, or use a [scheduled task](/en/guide/schedules), which stops a running program and starts it again after the backup. |
| Deletion | The owner of the program and admins can delete it. The platform archives its files first and keeps the archive for 90 days by default. |

## Common problems {#problems}

| Symptom | Solution |
| --- | --- |
| The panel shows "The required runtime is not ready yet" | The platform is still copying the frp client or the Java runtimes; see [The runtime is unavailable](/en/operations/troubleshooting#runtime-unavailable). |
| The log shows `token in login doesn't match` | **Token** differs from the token of the frp server. |
| The log shows `port already used` or `port not allowed` | The external port is taken, or outside the range the frp server allows. Use another port. |
| The log shows that the tunnel is established, but players cannot connect | Check that the firewall and the security group of the frp server allow the external port. |
| The log shows `connect to local service … timeout` | The target has not been opened to the program, or is not running. Check the [reachable targets](#reach) and the status of the server. |
| A container image exits right after it starts, with `Permission denied` | The image requires root. Use a rootless image. |
