---
title: Player entry and authentication
description: Settings of the player entry policy, default server, web sign-in, third-party authentication sites, lobby and login space.
---

# Player entry and authentication {#player-entry}

When a player connects to the platform, the game proxy first verifies the game account through an **authentication source** and then uses the **player entry policy** to decide where the player goes. Both settings apply to all servers, and only the platform Owner can change them:

- The player entry policy is under **Platform → Platform settings → Player entry**. After it is saved, the proxy reads it within 15 seconds and applies it to new connections. Players who have already entered a server are not affected. Players who are still in the login space may have to reconnect.
- The authentication sources are under **Platform → Authentication sources**.

## Route by hostname {#by-domain}

**Route by hostname** is the default entry mode. Once a root domain is set, each server has its own address, `<subdomain>.<root domain>`, and connecting to that address leads directly to the server:

1. [Set the root domain](/en/operations/access#change-domain) and add a `*.<root domain>` record that points to the host.
2. Copy the address at the top of the server page.

Without a domain of your own, `<public IP>.nip.io` can be used as the root domain; see [Addresses without a domain](/en/operations/access#no-domain).

## Default server {#single-server}

With an IP address, the platform cannot tell from the address which server is meant, so players enter the default server. If no default server has been chosen and the lobby is disabled, the platform selects one automatically:

| Servers on the platform | Connections by IP address or unknown domain |
| --- | --- |
| One | Enter that server |
| Several, without a root domain | Enter the server that was created first |
| Several, with a root domain | Refused with the message "This address leads to no server. …" Players who must sign in on the web are told after signing in to use a server address; see [Entry mode](#entry-mode) |

The automatically selected server is shown under **Default destination (optional)**. To use another server:

1. In the **Player entry policy**, choose the server under **Default destination (optional)**.
2. Select **Save entry policy**.

If no default server has been chosen yet, the confirmation dialog for [setting the root domain](/en/operations/access#set-domain) offers this option as well.

Entering the public IP address of the host in Minecraft Java Edition is enough to connect. With the default port, no port number is needed. For what the top of the server page shows, see [Server address](/en/guide/create-server#join-address). On a cloud server, 25565/tcp must be allowed in the security group; see [Ports](/en/guide/requirements#ports). To let player connections wake the server, set **Autostart policy** to **Public — any player join wakes it** on the **Settings** tab of that server, and make sure that [When the destination is offline](#entry-offline) is **Start automatically and wait**.

Other servers can be reached in these ways:

- Once a root domain is set, use the address of each server. Without a domain of your own, use a [nip.io address](/en/operations/access#no-domain).
- From the default server, run `/felis go <server>` in the game.

To send all connections to the same server, set **Entry mode** to [**Direct to main server**](#entry-mode).

## Web sign-in {#web-login}

**Require panel account linking** in the **Player entry policy** decides whether a game account must sign in with a browser on its first connection:

| Setting | Behaviour |
| --- | --- |
| Off (default in Team operations mode) | Players enter directly after the authentication source has verified them. If a panel account is needed, run `/link` in the game. |
| On (default in Community hosting) | On the first connection, players stay in the login space until they have entered a binding code in the browser, which also creates a panel account. Suitable for platforms where players create or claim servers in the panel. |

If **Require panel account linking** is on in Team operations mode, new players enter the game after they submit the binding code. An account is created for them, but it cannot sign in to the panel. In this mode, only admins and the owners and collaborators of servers can sign in to the panel.

NeoForge clients with mods usually cannot stay in the login space. These players first connect once with the same account and a client without mods to link it.

With either setting, a game account must be verified by an authentication source. Offline accounts cannot connect.

## Authentication sources {#auth-sources}

Authentication sources decide which accounts the game proxy accepts. The built-in Mojang source accepts Minecraft accounts. Players without one can use an account from a third-party authentication site (Yggdrasil external login, such as LittleSkin) after that site has been added as an authentication source.

The proxy asks the enabled sources from top to bottom, and the first one that confirms the identity of a player is used. Change the order with the up and down buttons next to the names, then select **Save & apply**.

The built-in Mojang source cannot be deleted, but it can be disabled or moved. When it is disabled, players with Minecraft accounts cannot join, and the names of third-party players are no longer checked against theirs. When all sources are disabled, nobody can join.

### Adding a third-party authentication site {#add-auth-source}

For LittleSkin, select **Add LittleSkin**, which fills in the fields, and continue with step 3. For another site:

1. Open **Platform → Authentication sources** and select **Add source**.
2. Fill in these fields:

   | Field | Example (LittleSkin) | Description |
   | --- | --- | --- |
   | Permanent source ID | `littleskin` | Unique, without colons or spaces at either end. It is fixed once saved, and player UUIDs are calculated from it. |
   | Name collision prefix | `LS` | 1–4 letters or digits, different from other sources. |
   | Authentication endpoint (hasJoined) | `https://littleskin.cn/api/yggdrasil/sessionserver/session/minecraft/hasJoined` | HTTPS is required; HTTP is allowed only for localhost and private IP addresses. Query parameters are not allowed. |
   | Profile lookup API root (optional) | Leave empty | If the site uses a custom authentication path, enter the root address of its Yggdrasil API. |

3. Select **Test connection** and make sure that "Authentication endpoint passed" is shown. This does not save the configuration.
4. Select **Save & apply**.

The saved configuration is used from the next login on. No restart is needed, and online players are not disconnected. Up to 32 authentication sources can be configured. For the client side, see [Accounts from third-party authentication sites](/en/guide/players#no-premium-account).

If a third-party player has the same name as a player with a Minecraft account, or as a profile on a third-party site listed earlier, the name in the game becomes `<prefix>_<name>`, for example `LS_Steve`. With several authentication sources, the prefix is also added if the profile name itself begins with a configured prefix and an underscore; a player who has already used that name in the game does not get the prefix for this reason. If Mojang or an earlier site cannot be queried at login, the name decided last time is kept; without an earlier record, or after the authentication sources were changed, the name is treated as taken.

A name in the game belongs to the first third-party player who used it. If the name with the prefix is already used by another player or is the name of a Minecraft account, an underscore and the first six characters of the player's UUID are added, for example `LS_Steve_1a2b3c`.

If a site uses a custom authentication path and has no **Profile lookup API root**, its profiles cannot be queried, and all players of the third-party sites listed after it get the prefix.

To add a third-party player to a whitelist, let the player connect once, then add them from **Players who joined this server**; see [Whitelist](/en/guide/server-players#whitelist-add).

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
| Direct to main server | The **Main server**, whatever address was used to connect. **When the destination is offline** and **Require panel account linking** keep their current settings. |
| Lobby | The lobby, where players choose a server. Available only while the [lobby](#lobby) is enabled. |

Without a default destination, connections whose address belongs to no server are handled as follows. With the lobby enabled, they go to the lobby. With the lobby disabled, they go to the server that the platform [selects automatically](#single-server). If there is none, players who must sign in on the web are told after signing in to use a server address, and other players are refused.

### When the destination is offline {#entry-offline}

| Option | Behaviour |
| --- | --- |
| Start automatically and wait | Starts the server. Players wait in the **Startup waiting space** and are moved to the server when it is ready. Whether it may start still depends on its [autostart policy](/en/guide/server-power#autostart), on maintenance and on the [running server limit](/en/guide/platform-settings#wake-policy). Servers created by users are set to **Owner only** by default, so other players do not start them by joining; to let any player do so, change **Autostart policy** on the **Settings** tab of the server to **Public**. During the [wake cooldown](/en/guide/platform-settings#wake-policy) of the server, players keep waiting, and the server starts automatically once the cooldown ends. |
| Enter a fallback server | Sends players to the **Fallback server**. It must already be running, as the proxy does not start it. If both servers are unavailable, the connection is refused. |
| Reject with an explanation | Disconnects players and shows the reason. |

The **Startup waiting space** can be the login space (Limbo) or the lobby. If web sign-in is required and the lobby is enabled, the lobby is always used.

### Disconnections during play {#entry-disconnect}

If a server becomes unavailable while players are on it, the proxy follows the same policy:

- While the server is recovering, **Start automatically and wait** sends players to the waiting space and back to the server when it is ready. **Enter a fallback server** sends them to the fallback server.
- With **Reject with an explanation**, or if the server disconnected the player itself, has stopped or is no longer started automatically, a platform with the lobby enabled sends players back to the lobby. Other platforms disconnect them and show the reason.

## Lobby {#lobby}

The lobby is a separate server where players choose the server to enter after signing in. It uses about 800 MB of additional memory.

1. Open **Platform → Platform settings → General**. Under **Runtime mode and optional components**, turn on **Dedicated lobby server**, accept the Minecraft EULA, and select **Save mode & components**.
2. Open the **Player entry** tab and set **Entry mode** to **Lobby**.
3. Select **Save entry policy**.

In the lobby, players run `/menu` to open the server menu; see [Lobby menu](/en/guide/players#lobby-menu).

After the lobby has been turned off:

- Players in the lobby are notified and disconnected after 30 seconds.
- The **Lobby** option is hidden, and a platform that used it changes to **Route by hostname**. Web sign-in and waiting for a start take place in the login space.
- Players who connect without a server address enter the **Default destination**; if none is set, they may not be able to enter.
- The map and the settings of the lobby are kept. After turning it on again, choose the **Entry mode** again on the **Player entry** tab.

## Customising the login space and lobby {#customize-login-lobby}

The login space is used for web sign-in and for waiting until a server has started. Admins and the platform Owner set the scene, prompts and rules of the login space and the lobby under **Admin → Login & lobby**. If the lobby is not enabled, the menu item is called **Login space**.

1. If the lobby is enabled, first select **Login space** or **Lobby** at the top of the page.
2. Change the settings and select **Save settings**.
3. Select **Restart & apply** to use the settings immediately. The restart disconnects players in that space. Without it, the settings take effect at the next start. Stopping or restarting the login space must be confirmed; in the meantime, players who need to sign in or to wait there for a server cannot enter.

**Lobby address** is shown on the page only if that address leads to the lobby. While the lobby is disabled, the platform Owner can select **Open platform settings** to enable it.

### Login space settings {#space-settings}

| Setting | Default | Description |
| --- | --- | --- |
| Login timeout | 600 seconds | 30–3600 seconds. Players are disconnected after this time. |
| Login notice heading, Login link text, Login instructions | Built-in texts | The texts shown in chat when a player enters the login space, up to 512 characters each. |

The binding code and the sign-in link are generated by the system and cannot be changed. The settings above apply only while [**Require panel account linking**](#web-login) is on.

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

Some settings affect each other:

- With **Protect against building and damage** off, regular players still cannot build while **Default player game mode** is **Adventure** or **Spectator**.
- **Allow PvP** has no effect while **Prevent player damage** is on.
- With the difficulty **Peaceful**, no hostile mobs spawn.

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

The global blacklist records, by UUID, the game identities that are not allowed to log in. It applies to all servers and is independent of the player entry policy. Only the platform Owner can change it. To keep a player out of one server, [ban the player](/en/guide/server-players#ban) on that server.

1. Open **Platform → Platform settings → Player entry** and go to **Global blacklist**. On Felis-nano, **Global blacklist** is directly on the **Platform settings** page.
2. Choose the **Authentication source** and enter a **Profile name or UUID** and a **Reason** (1–200 characters). Some third-party sources do not support lookup by name and require the UUID the profile has in that source.
3. Select **Add to blacklist**.

To lift the block, select **Remove from blacklist** in the list and confirm.

Changes take effect at the next login and do not disconnect players who are online. To disconnect a player immediately, [kick the player](/en/guide/server-players#ban) on the **Players** tab of the server; on Felis-nano, do this on the Velocity proxy or the game server. Game identities linked to an admin or the platform Owner cannot be added.
