---
title: Player entry and authentication
description: Settings of the player entry policy, default server, web sign-in, third-party authentication sites, lobby and login space.
---

# Player entry and authentication {#player-entry}

When a player connects to the platform, the game proxy first verifies the game account through an **authentication source** and then uses the **player entry policy** to decide where the player goes. Both settings apply to all servers, and only the platform Owner can change them:

- The player entry policy is under **Platform → Platform settings → Player entry**. After it is saved, the proxy reads it within 15 seconds and applies it to new connections. Online players are not affected.
- The authentication sources are under **Platform → Authentication sources**.

## Route by hostname {#by-domain}

**Route by hostname** is the default entry mode. Once a root domain is set, each server has its own address, `<subdomain>.<root domain>`, and connecting to that address leads directly to the server:

1. [Set the root domain](/en/operations/access#change-domain) and add a `*.<root domain>` record that points to the host.
2. Copy the address at the top of the server page.

Without a domain of your own, `<public IP>.nip.io` can be used as the root domain; see [Addresses without a domain](/en/operations/access#no-domain).

## Default server {#single-server}

With an IP address, the platform cannot tell from the address which server is meant. Without a default server, such connections are refused with the message "No destination is configured for this entry. Contact the administrator."

If there is only one server, or if all players connect with the IP address, choose a default server as follows:

1. In the **Player entry policy**, set **Entry mode** to **Direct to main server**.
2. Choose the server under **Main server**.
3. Set **When the destination is offline** to **Start automatically and wait**.
4. Set **Startup waiting space** to **Login space (Limbo)**.
5. Make sure that **Require panel account linking** is off.
6. Select **Save entry policy**.
7. Open the **Settings** tab of the server, set **Autostart policy** to **Public — any player join wakes it**, and save.

After that, entering the public IP address of the host in Minecraft Java Edition is enough to connect. No port number is needed. On a cloud server, 25565/tcp must also be allowed in the security group; see [Ports](/en/guide/requirements#ports).

::: warning Check step 3 after choosing Direct to main server
Choosing **Direct to main server** changes **When the destination is offline** to **Reject with an explanation**. With that value, connecting does not wake a hibernated server.
:::

With several servers, use one of these methods:

- Keep **Route by hostname** and choose the server for connections by IP address under **Default destination (optional)**. The other servers are reached by domain name.
- Without a domain, use a [nip.io address](/en/operations/access#no-domain), which gives each server an address of its own.
- From the default server, run `/felis go <server>` in the game to go to another server.

## Web sign-in {#web-login}

**Require panel account linking** in the **Player entry policy** decides whether a game account must sign in with a browser on its first connection:

| Setting | Behaviour |
| --- | --- |
| Off (default in Team operations mode) | Players enter directly after the authentication source has verified them. If a panel account is needed, run `/link` in the game. |
| On (default in Community hosting) | On the first connection, players stay in the login space until they have entered a binding code in the browser, which also creates a panel account. Suitable for platforms where players create or claim servers in the panel. |

::: warning Keep this off in Team operations mode
In Team operations mode, only admins and the owners and collaborators of servers can sign in to the panel. If **Require panel account linking** is on in this mode, new players cannot complete the web sign-in and therefore cannot enter any server.
:::

With either setting, a game account must be verified by an authentication source. Offline accounts cannot connect.

## Authentication sources {#auth-sources}

Authentication sources decide which accounts the game proxy accepts. The built-in Mojang source accepts Minecraft accounts. Players without one can use an account from a third-party authentication site (Yggdrasil external login, such as LittleSkin) after that site has been added as an authentication source.

The proxy asks the enabled sources from top to bottom, and the first one that confirms the identity of a player is used. Change the order with the up and down buttons next to the names, then select **Save & apply**.

The built-in Mojang source cannot be deleted, but it can be disabled or moved. When it is disabled, players with Minecraft accounts cannot join, and the names of third-party players are no longer checked against theirs. When all sources are disabled, nobody can join.

### Adding a third-party authentication site {#add-auth-source}

With LittleSkin as an example:

1. Open **Platform → Authentication sources** and select **Add source**.
2. Fill in these fields:

   | Field | Value for LittleSkin | Description |
   | --- | --- | --- |
   | Permanent source ID | `littleskin` | Unique, without colons or spaces at either end. It is fixed once saved, and player UUIDs are calculated from it. |
   | Name collision prefix | `LS` | 1–4 letters or digits, different from other sources. |
   | Authentication endpoint (hasJoined) | `https://littleskin.cn/api/yggdrasil/sessionserver/session/minecraft/hasJoined` | HTTPS is required; HTTP is allowed only for localhost and private IP addresses. Query parameters are not allowed. |
   | Profile lookup API root (optional) | Leave empty | If the site uses a custom authentication path, enter the root address of its Yggdrasil API. |

3. Select **Test connection** and make sure that "Authentication endpoint passed" is shown. This does not save the configuration.
4. Select **Save & apply**.

The saved configuration is used from the next login on. No restart is needed, and online players are not disconnected. Up to 32 authentication sources can be configured. For the client side, see [Accounts from third-party authentication sites](/en/guide/players#no-premium-account).

If a third-party player has the same name as a player with a Minecraft account, the name in the game becomes `<prefix>_<name>`, for example `LS_Steve`. To add a third-party player to a whitelist, let the player connect once, then add them from **Players who joined this server**; see [Whitelist](/en/guide/server-players#whitelist-add).

### Disabling, deleting and player identities {#auth-identities}

- **Player identities**: players with Minecraft accounts keep their Mojang UUID. The UUID of a third-party player is calculated from the permanent source ID and the identity on the authentication site, so identities from different sources never collide.
- **Disabling**: after **Enabled** is turned off and saved, logins from this source are no longer accepted. Player identities are unchanged when it is enabled again.
- **Deleting**: players from this source can no longer log in. Account links, server data and bans are kept. Adding the source again with the same permanent source ID and authentication endpoint restores the identities of these players; the ID cannot be used for another site.
- **Changing the authentication endpoint**: the new endpoint will verify all identities under this ID. Enter only an address of the same site.

The configuration saved in the panel takes precedence over the `[[auth_source]]` list in the installation configuration. If saving is refused because somebody else has changed the configuration, select **Discard changes** and **Reload** before editing again. While the system cannot read the database, new logins are refused.

## Options of the player entry policy {#entry-policy}

### Entry mode {#entry-mode}

| Option | Destination after verification |
| --- | --- |
| Route by hostname | The server that the address belongs to. If the address belongs to no server, the **Default destination (optional)**. |
| Direct to main server | The **Main server**, whatever address was used to connect. |
| Lobby | The lobby, where players choose a server. Available only while the [lobby](#lobby) is enabled. |

Without a default destination, connections whose address belongs to no server are handled as follows. With the lobby enabled, they go to the lobby. With the lobby disabled, players who must sign in on the web are told after signing in to use a server address, and other players are refused.

### When the destination is offline {#entry-offline}

| Option | Behaviour |
| --- | --- |
| Start automatically and wait | Starts the server. Players wait in the **Startup waiting space** and are moved to the server when it is ready. Whether it may start still depends on its [autostart policy](/en/guide/server-power#autostart), on maintenance and on the [running server limit](/en/guide/platform-settings#wake-policy). |
| Enter a fallback server | Sends players to the **Fallback server**. It must already be running, as the proxy does not start it. If both servers are unavailable, the connection is refused. |
| Reject with an explanation | Disconnects players and shows the reason. |

The **Startup waiting space** can be the login space (Limbo) or the lobby. If web sign-in is required and the lobby is enabled, the lobby is always used.

### Disconnections during play {#entry-disconnect}

If a server becomes unavailable while players are on it, the proxy follows the same policy:

- While the server is recovering, **Start automatically and wait** sends players to the waiting space and back to the server when it is ready. **Enter a fallback server** sends them to the fallback server.
- If the server disconnected the player itself, has stopped or has given up starting, a platform with the lobby enabled sends players back to the lobby. Other platforms disconnect them and show the reason.

## Lobby {#lobby}

The lobby is a separate server where players choose the server to enter after signing in. It uses about 800 MB of additional memory.

1. Open **Platform → Platform settings → General**. Under **Runtime mode and optional components**, turn on **Dedicated lobby server**, accept the Minecraft EULA, and select **Save mode & components**.
2. Open the **Player entry** tab and set **Entry mode** to **Lobby**.
3. Select **Save entry policy**.

In the lobby, players run `/menu` to open the server menu; see [Lobby menu](/en/guide/players#lobby-menu). When the lobby is turned off, the **Lobby** option is hidden, and web sign-in and waiting for a start take place in the login space.

## Customising the login space and lobby {#customize-login-lobby}

The login space is used for web sign-in and for waiting until a server has started. Admins and the platform Owner set the scene, prompts and rules of the login space and the lobby under **Admin → Login & lobby**. If the lobby is not enabled, the menu item is called **Login space**.

1. Under **Choose a space**, choose **Login space** or **Lobby**.
2. Change the settings and select **Save settings**.
3. Select **Restart & apply** to use the settings immediately. The restart disconnects players in that space. Without it, the settings take effect at the next start.

### Login space settings {#space-settings}

| Setting | Default | Description |
| --- | --- | --- |
| Open the login book automatically | On | Opens the login book when a player enters the login space. |
| Login timeout | 600 seconds | 30–3600 seconds. Players are disconnected after this time. |
| Login book title, Login book author, Login page heading, Login link text, Login instructions | Built-in texts | The texts in the login book, up to 512 characters each. |

The binding code and the sign-in link are generated by the system and cannot be changed.

### Lobby settings {#lobby-settings}

The menu titles and welcome messages in Chinese and English can have up to 512 characters each. The defaults of the other settings are:

| Setting | Default |
| --- | --- |
| Send a welcome message on join | On |
| Open the server menu on join | Off |
| Default player game mode | Adventure |
| Return to world spawn on join | On |
| Protect against building and damage | On |
| Prevent player damage, Prevent hunger | On |
| Return to spawn after a void fall | On |
| Difficulty | Peaceful |
| Freeze world time | On, with the time 6000 |
| Keep clear weather, Keep inventory on death, Respawn immediately | On |
| Allow PvP | Off |
| Allow natural mob spawning, Allow mob griefing, Allow TNT explosions | Off |
| Show advancement announcements | Off |

### Maps, plugins and files {#space-content}

Before replacing a map, plugin or image, save a backup under **Map backups & restore**.

**To replace the lobby map:**

1. Stop the lobby.
2. Open the file manager under **Maps & scenes**, upload a world as a ZIP file and extract it to the root directory. Make sure that `level.dat` is directly inside the world directory.
3. Set `level-name` in `server.properties` to the name of that directory.
4. Start the lobby. The spawn point is taken from the map; it can be changed with `setworldspawn x y z` in the lobby console.

**To replace the scene of the login space:**

1. Stop the login space. While it is stopped, players who need to sign in or wait cannot enter.
2. Upload the scene to the root directory with the name `spawn.schem`. The login space uses Limbo schematics and does not support Paper worlds or Paper plugins.
3. Start the login space. The spawn position is set in `server.properties`.

Other tools:

- **Plugins & plugin settings**: upload plugin JARs that match the software and version of the lobby, and edit their configuration. The Felis plugins and LuckPerms included with the system are updated together with the image.
- **Advanced file manager**: edit server properties, world settings and plugin data. Files can be changed only while the space is stopped.
- **Console & runtime logs**: read logs, and run commands in the lobby. The login space does not support commands.
- **Lobby builder access**: while the lobby is running, enter a Minecraft player name and select **Allow building** or **Deny building**.

Only the platform Owner can change files, restore backups and edit the advanced startup settings of the login space. If the image of a space is replaced, the custom image must keep the Felis plugins and support the forwarding protocol of the proxy; see [Lobby image](/en/reference/lobby#customize) and [Login space image](/en/reference/limbo#customize).

## Global blacklist {#blacklist}

The global blacklist records, by UUID, the game identities that are not allowed to log in. It applies to all servers and is independent of the player entry policy. The panel has no page for editing it. To keep a player out of one server, [ban the player](/en/guide/server-players#ban) on that server.
