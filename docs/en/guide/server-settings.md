---
title: Server settings
description: The settings on the Settings tab of a server and when they take effect, extra ports, e-mail notifications, JVM and startup options, and the forwarding mode.
---

# Server settings {#edit-server}

The **Settings** tab manages the name, resources, server software and operation of a server. Settings inside the game, such as difficulty and player limit, are in [server.properties](/en/guide/game-settings).

## Changing settings {#change-settings}

After changing a setting, select **Save Config** at the bottom of the page. **Discard changes** restores the previous values.

| Setting | Description | Takes effect |
| --- | --- | --- |
| Display name | The name shown in the panel and in the server list. The ID and subdomain are fixed at creation. | Immediately |
| Server software | Software, game version and Java version; see [Server software](/en/guide/software#change) | After a restart |
| Memory | The memory limit of the whole server process, from which the Java heap is sized; see [Memory](/en/guide/server-resources#memory) | After a restart |
| CPU Limit | In cores (`1.5`) or millicores (`500m`); empty for no limit | After a restart |
| Storage | The disk quota, at least 1 GiB; see [Disk quota](/en/guide/server-resources#disk-quota) | Immediately |
| Start and run | Idle handling, restart after a crash and resume after a host restart; see [Starting, stopping and hibernation](/en/guide/server-power#idle) | Immediately; a change of the idle action to hibernation, after a restart |
| Start time limit | The longest time from the start until the server is ready, 1–60 minutes, 5 by default. It includes installing the server software and loading the world. Raise it for large modpacks that start slowly | Immediately, including for a start in progress |
| Autostart policy | See [Autostart policy](/en/guide/server-power#autostart) | Immediately |
| Tags | See [Tags](/en/guide/servers#tags) | Immediately |
| Email notifications | See [E-mail notifications](#notifications) | Immediately |
| Network → Extra ports | See [Extra ports](#extra-ports) | Immediately |
| Advanced startup settings | See [JVM and startup options](#startup-settings) | At the next start |
| Access control and protection | See [Collaborators](/en/guide/collaborators) and [Permissions](/en/guide/servers#permissions) | Immediately |

Saving alone does not restart a running server. If a setting that requires a restart is saved while the server is starting, the server starts again immediately with the new settings. If the same tags, extra ports or advanced startup settings have meanwhile been changed on another page or by another account, saving is refused; refresh the page and try again.

Increases of memory, CPU or storage cannot exceed the [quota](/en/guide/server-resources#quotas) of the server owner.

## Extra ports {#extra-ports}

All servers share port 25565. Plugins such as Simple Voice Chat, Dynmap and BlueMap need a port of their own, which is added as an extra port. Each server can have up to 5:

1. Open the **Settings** tab and select **Add port** under **Network → Extra ports**.
2. Choose the protocol, and enter the port that the plugin listens on as the internal port:

   | Plugin | Protocol | Default internal port |
   | --- | --- | --- |
   | [Simple Voice Chat](https://modrepo.de/minecraft/voicechat/wiki/server_config) | UDP | 24454 |
   | [Dynmap](https://github.com/webbukkit/dynmap/wiki/Configuration.txt#webserver-port) | TCP | 8123 |
   | [BlueMap](https://bluemap.bluecolored.de/wiki/FAQ.html) | TCP | 8100 |

3. Select **Save Config**. The platform assigns an external port between 30000 and 32767 and shows the full address next to the entry.
4. Allow the external port, with the same protocol, in the security group of the cloud provider and in the firewall of the host.
5. Configure the client or plugin with the address shown:
   - **Simple Voice Chat**: keep `port` in the plugin configuration set to the internal port, set `voice_host` to the full address shown, and restart the server.
   - **Web maps**: open `http://<address shown>/` in a browser.

The platform assigns the external port; it cannot be chosen. TCP 25565 and 25575 are used by the platform and cannot be internal ports. Saving and removing ports does not restart the server. With Cloudflare Tunnel, extra ports still connect directly to the host.

In a [multi-node deployment](/en/guide/distributed), the panel shows the external address of the node that runs the server. If the node has none, a server on a single controller shows the public address of the platform, and a server on any other node shows the internal address, which is reachable only from that network. After a server moves to another node, the address may change; the address shown in the panel is always current.

## E-mail notifications {#notifications}

Server events can be sent to the server owner by e-mail. This requires that the platform Owner has set up a [mail service](/en/guide/platform-settings#mail-relay) and that the server owner has [verified an e-mail address](/en/guide/account#email).

| Notification | Default | Events |
| --- | --- | --- |
| Problems | On | Crashes and the results of automatic restarts, failed starts, failed resumes, a lost hibernation state, host restarts, disk usage reaching 90% and 100% of the quota, and starts blocked because the usage cannot be measured |
| Server started | Off | The server has started |
| Server stopped | Off | The server has stopped, including when it was idle |

Collaborators do not receive notifications. For a server without an owner, they are sent to the platform Owner. Several crashes within 3 minutes are combined into one e-mail. If an e-mail cannot be sent or is held back by the hourly mail limit, the platform retries for up to one hour after the event. Felis does not support notifications through webhooks, Discord, QQ or Telegram.

## JVM and startup options {#startup-settings}

Select **Show startup settings** under **Advanced startup settings**:

| Setting | Format and limits |
| --- | --- |
| JVM options | One complete option per entry, without spaces; up to 128 entries of up to 1,024 bytes each. The heap size follows the memory setting, so `-Xmx`, `-Xms` and option files are not accepted. |
| Startup arguments | Each entry is passed to the server as one argument; up to 128 entries of up to 2,048 bytes each. |
| Environment variables | A name and a value per entry; up to 64 entries. Names may contain only letters, digits and underscores, must not start with a digit, and can have up to 128 bytes; values can have up to 4,096 bytes. `FELIS_*`, `JAVA_MEMORY`, `JAVA_FLAGS`, `JAVA_TOOL_OPTIONS`, `RCON_PASSWORD`, `PATH`, `HOME` and some others are used by the platform. |
| Stop commands | Run in order after the world has been saved, when the server is stopped or restarted normally. Up to 16 entries with one single-line command each; the platform waits up to 30 seconds in total. |

All entries together must not exceed 64 KiB. A stop command that fails does not prevent the server from stopping. Force stop and emergency stop do not run stop commands.

The advanced startup settings are cleared when the server is given up, and kept when it is assigned to another account.

## Forwarding mode {#forwarding-mode}

The forwarding mode determines how the game proxy passes the identity of a player to the server. Only the platform Owner can change it. Most servers should keep the default.

| Mode | Use |
| --- | --- |
| Modern forwarding (default) | Servers with version 1.13 or later |
| Legacy forwarding (BungeeCord) | Spigot and Paper servers older than 1.13 |

To turn on legacy forwarding:

1. On the **Files** tab, open `spigot.yml`, set `bungeecord` to `true` and save the file. The file is created when the server starts for the first time.
2. On the **Settings** tab, select **Change forwarding**, turn on **Use legacy forwarding** and select **Save**. New connections use the change after about 15 seconds.
3. Restart the server.

To return to modern forwarding, set `bungeecord` back to `false`, turn off **Use legacy forwarding** and restart the server.

::: warning
A server with legacy forwarding trusts any identity that reaches its port. Do not expose the game port of such a server through an extra port or in any other way.
:::
