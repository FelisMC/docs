---
title: server.properties
description: Edit server.properties in the panel, the meaning of common settings, game commands that need no restart, changing the world seed, and other configuration files such as bukkit.yml.
searchWords:
  common-settings: difficulty player limit game mode view distance pvp flight resource pack
---

# server.properties {#game-settings}

`server.properties` is the main configuration file of a Minecraft server. It stores the difficulty, game mode, player limit, view distance and other settings. The panel can edit it as a form or as text. The file is created when the server starts for the first time.

## Editing the file {#change-settings}

1. Open the **Files** tab of the server and select `server.properties`.
2. Change the settings under **Form**. For an item that the form does not list, switch to **Text**.
3. Select **Save**, then select **Restart**.

The server must be running or stopped. A hibernated server must be resumed or stopped first.

::: warning
After saving on a running server, restart it before running `whitelist on`, `whitelist off` or `setidletimeout`. These commands make the game write the whole file again from the old values in its memory, and changes that have not taken effect yet are lost. The [whitelist switch](/en/guide/server-players#whitelist-on) on the **Players** tab keeps these changes.
:::

## Common settings {#common-settings}

| Group | Setting | Key | Description |
| --- | --- | --- | --- |
| Game rules | Difficulty | `difficulty` | Peaceful, Easy, Normal, Hard. Paper and Purpur read it only when they generate a world; for an existing world, use the [`difficulty` command](#commands) |
| Game rules | Default game mode | `gamemode` | Applies to new players only; with **Force default game mode** enabled, it applies to all players |
| Game rules | Allow flight | `allow-flight` | Enable it when flight plugins or mods are used, so that players are not kicked |
| Players | Maximum players | `max-players` | Felis sets no limit; the practical number depends on memory and CPU |
| Players | Whitelist | `white-list` | The list itself is described in [Whitelist](/en/guide/server-players#whitelist) |
| Players | Require signed player profiles | `enforce-secure-profile` | Off on new servers. When it is on, Paper and Purpur block the chat of accounts from third-party authentication sites and of clients on 1.19.2 or earlier; if the server runs 1.19 to 1.19.2, these players cannot join |
| World | Spawn protection radius (blocks) | `spawn-protection` | With `0`, regular players can build at the spawn point |
| World | World seed | `level-seed` | Applies to newly generated worlds only; see [Changing the world seed](#seed) |
| World | World directory | `level-name` | The name of the world folder, `world` by default |
| Performance | View distance, Simulation distance | `view-distance`, `simulation-distance` | 3–32 chunks; lower values use fewer resources |
| Network | Resource pack URL, Require resource pack | `resource-pack`, `require-resource-pack` | A public URL that downloads the file directly; Felis does not host resource packs |

All keys are described in [server.properties](https://minecraft.wiki/w/Server.properties) on the Minecraft Wiki.

## Settings managed by the platform {#managed}

Felis writes the following settings at each start. They are read-only in the form:

| Key | Description |
| --- | --- |
| `server-ip`, `server-port` | Players always connect through port 25565 of the game proxy; `server-ip` is always empty |
| `online-mode` | Always `false`, because the game proxy verifies player identities. This does not mean that the server accepts offline accounts |
| `enable-status` | Always `true`; the game proxy uses it to read the protocol version of the server |
| `enable-rcon`, `rcon.port`, `rcon.password`, `broadcast-rcon-to-ops` | Used by the panel for the console and the number of players online |
| `max-tick-time` | Always `-1`, only when the idle action is hibernation. Not shown in the form |

The server list in the game shows the server name, status and number of players online as provided by Felis. `motd` and `server-icon.png` are not shown to players. The name is changed under **Display name** on the **Settings** tab. When the address matches no server, the list shows the platform's general description.

## Game commands {#commands}

Run these commands on the **Console** tab. They take effect immediately, without a restart:

| Command | Effect |
| --- | --- |
| `difficulty hard` | Changes the difficulty. A vanilla server returns to the value in `server.properties` when it restarts, so change that file as well |
| `gamemode creative <player>` | Changes the game mode of a player |
| `gamerule keep_inventory true` | Keeps items after death; 1.21.10 and earlier use `keepInventory` |
| `gamerule pvp false` | Turns off combat between players; for 1.21.9 and later |

The names of game rules vary between game versions. If a name is reported as invalid, see the Minecraft documentation of that version. In 1.21.8 and earlier, the PvP setting is in `server.properties` and appears in the form as **Player combat (legacy)**.

## Changing the world seed {#seed}

The seed is only used when a world is generated. To reset the world and use a new seed:

1. [Back up the server](/en/guide/server-backups#back-up-now), then stop it.
2. Enter the **World seed** in the form of `server.properties` and save.
3. In **Files**, rename or delete `world`, `world_nether` and `world_the_end`.
4. Start the server. A new world is generated.

For a new server, enter the **World seed** in the [creation dialog](/en/guide/create-server#options).

## Other configuration files {#server-properties}

The following files also have a **Form** and a **Text** mode: `bukkit.yml`, `spigot.yml`, `config/paper-world-defaults.yml` and `purpur.yml`.

- Both modes share one draft; unsaved changes are kept when switching.
- The form lists only common items that exist in the file and updates only the items that were changed. Comments and other content stay as they are. If the structure of a file is too complex for the form, use the text mode.
- If a message on saving says that the file has been changed, select **Load latest** to edit it again, or **Overwrite anyway**.
- The values of `rcon.password` and `forwarding-secrets` are hidden and do not need to be entered when saving.

`config/paper-global.yml` contains the forwarding secret shared by all servers. Only its common items can be changed, through the form. If this file, the older `paper.yml` or `config/proxy-compatible-forge.toml` is damaged, the server moves it to a file of the same name ending in `.invalid` at the next start and creates a new one.

## Recovery of emptied or cut-off settings {#recovered-settings}

A power failure or a restart of the host can leave a settings file empty or incomplete while it is being written. Felis keeps a copy of the settings at every start of a server. If the next start finds one of the following files damaged, it restores the content of the previous start:

- `server.properties`, `bukkit.yml`, `spigot.yml`, `paper.yml`, `purpur.yml`, `config/paper-global.yml` and `config/paper-world-defaults.yml` when they are empty;
- the whitelist, operator and ban lists (`whitelist.json`, `ops.json`, `banned-players.json`, `banned-ips.json`) when they are empty or incomplete. What was left of the list is kept in a file of the same name ending in `.invalid`.

To return a settings file to its defaults, stop the server and delete the file. A file that was cleared and saved in the panel's file manager, or replaced by an empty upload, counts as cleared on purpose and is not restored. A file emptied in any other way is restored at the next start.
