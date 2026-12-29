---
title: Server software
description: Available server software and versions, changing the software, game version or Java version, custom jars, and the conditions for forwarding player identities.
---

# Server software {#software}

Server software is the program that a server runs, such as Paper, Fabric or Forge. It is chosen when the server is created and can be changed later. The platform downloads, installs and starts it.

## Changing the software or version {#change}

The steps are the same for changing the software and changing the version:

1. Open the **Backups** tab of the server, select **Back up now**, and wait for the backup to finish. The platform does not create a backup for this change by itself.
2. Open the **Settings** tab and select **Change server software** under **Server software**.
3. Choose the software, the game version, the build (or loader version) and the Java version.
4. If the software or game version changes, select **The world is backed up. Change the software**.
5. Select **Save Config**.
6. Select **Restart**. The new server software is downloaded during this start, which takes longer than usual.
7. On the **Console** tab, make sure that the server has started and that plugins or mods report no errors. After a change of the game version, clients must use the same version.

::: warning An upgraded world cannot be opened by older versions
Once a newer version has opened a world, older versions can no longer read it. The platform does not prevent an older version from being chosen. To go back, choose the original version, save, and then [restore the backup made before the change](/en/guide/server-backups#restore).
:::

What happens to the content of the server:

| Content | Change |
| --- | --- |
| Worlds and configuration files | Kept. The world is upgraded to the new version when the server starts. The platform arranges the [directories of the Nether and the End](#dimensions) for the new software. |
| Files in `plugins/` and `mods/` | Kept, and not updated automatically. Plugins do not run on Fabric or Forge, and mods do not run on Paper. Update or disable incompatible files on the **Plugins and mods** tab. |
| Server files of the previous version | Removed by the platform. |
| Player inventories, permissions and whitelist | When changing between software that receives forwarded identities and software that does not, the UUIDs of players change and existing data no longer matches; see [Player identity](#identity). |

Paper and Purpur 1.19 and later import `paper.yml` into the `config` directory and stop if an anti-xray list contains an unknown block name. When a server is changed to such a version, the platform replaces common block names from before Minecraft 1.13 in these lists with the present names. If the start fails and the console shows `Missing value in Registry`, correct the block name given in that line in the `anti-xray` section of `config/paper-world-defaults.yml`.

For a server that runs from an image, select **Switch to server software** in the same place; the Minecraft EULA must then also be accepted. When custom container images are enabled on the platform, admins see **Runs on** instead and can switch between **Server software** and **Whitelisted image**.

### Directories of the Nether and the End {#dimensions}

In versions before Minecraft 26.1, Paper and Purpur store the Nether and the End in separate folders, while other software stores them in the folder of the main world:

| Dimension | Paper, Purpur | Other software |
| --- | --- | --- |
| Nether | `world_nether/DIM-1` | `world/DIM-1` |
| End | `world_the_end/DIM1` | `world/DIM1` |

At the first start after a change of the software, the Nether and the End are moved automatically to the directories that the new software uses. They must be moved manually in these cases:

- Both directories already contain chunks. The platform keeps both and reports this in the installation output on the console.
- The new software is a custom jar.
- A world from the other kind of software is uploaded after the software has been changed and started.
- The location of the world has been changed with `world-container` in `bukkit.yml` or with the startup arguments `--universe` or `--world`.

To move them manually, stop the server first, move `DIM-1` and `DIM1` to the matching locations in the table on the **Files** tab, then start the server. If a folder of the same name is already there, rename it first. If they are not moved, the software generates a new Nether and End; the existing data stays in its old location and is used again once it has been moved.

Since 26.1, Paper uses nearly the same directory structure as Vanilla. Only a few world data files are in different locations; see the [migration notes](https://docs.papermc.io/paper/migration/) of Paper.

## Available server software {#types}

| Software | When to use it | Oldest version offered |
| --- | --- | --- |
| Paper | For plugins, or when in doubt. Performs well and supports Bukkit and Spigot plugins. | 1.8.8 |
| Purpur | For plugins with more configurable gameplay options. Based on Paper. | 1.14.1 |
| Fabric | For Fabric mods. | 1.14 |
| Quilt | For Quilt mods. Also supports Fabric mods. | 1.14.4 |
| Forge | For Forge mods. | 1.12.2 |
| NeoForge | For NeoForge mods, common in modpacks after 1.20.2. | 1.20.2 |
| Vanilla | The official server from Mojang. Supports data packs only. | 1.8 |
| Custom jar | For server software that is not listed; see [Using a custom jar](#custom-jar). | — |

After a game version has been chosen, the build or loader version marked "(recommended)" is selected automatically. For Forge, this is the officially recommended build, or the newest one if there is none. For other software, it is the newest stable build. The version list shows only releases by default; select **Show pre-releases and snapshots** to see other versions.

## Java version {#java}

The platform provides Java 8, 17, 21 and 25. After a game version has been chosen, the panel selects the oldest Java version that meets its requirement, and usually no change is needed. If a modpack requires a specific Java version, follow its instructions. Versions below the minimum requirement are not offered.

## Using a custom jar {#custom-jar}

A custom jar is used for server software that the platform does not list, such as hybrid or modified servers.

For a new server:

1. In **New server**, choose **Custom jar**. Drag the jar onto the **Jar file** area, or select the area and choose the file.
2. By default, the jar is uploaded to the root directory of the server and keeps its file name. To put it elsewhere, select **Use another location** and enter a path relative to the root directory, for example `pack/server.jar`.
3. Choose the Java version, accept the Minecraft EULA, and select **Create**. The jar is then uploaded; if the upload fails, select **Retry upload**.
4. The server starts once the jar has been uploaded. If **Start after creation** was cleared, select **Wake** on the server page.

For an existing server:

1. Stop the server. While it is running, jars cannot be read or uploaded, and only a path can be entered.
2. On the **Settings** tab, select **Change server software**, then **Custom jar**.
3. Under **Jar file**, choose one of these:
   - **In the server**: choose a jar that is already in the root directory;
   - **Upload**: choose a new file. It is uploaded to the root directory on saving and replaces a file of the same name;
   - **Enter a path**: enter the path of the jar relative to the root directory. The file can be uploaded later.
4. Choose the **Java version** and select **The world is backed up. Change the software**.
5. Select **Save Config**, then start the server.

The jar must meet these requirements:

- Its game version is 1.8 or later. The game proxy cannot connect to servers of earlier versions, so players cannot enter them.
- It supports the RCON settings in `server.properties`. The platform uses RCON to find out whether the server is ready, to count online players and to save the world.
- Its path is inside the server directory, ends in `.jar` and is not under `.felis`.

## Player identity {#identity}

After the game proxy has verified a player, it forwards the UUID and skin of the account to the server. Some software and versions cannot receive this information, and **Settings → Server software** then shows **Identity not forwarded**: players can still enter normally, but the server uses offline-mode UUIDs calculated from the player names and does not show skins. When a version is chosen, the panel states whether identities are forwarded.

| Software | Condition for forwarding |
| --- | --- |
| Paper, Purpur | 1.13 or later. For older Paper versions, the platform Owner can turn on [legacy forwarding](/en/guide/server-settings#forwarding-mode). |
| Fabric | FabricProxy-Lite and Fabric API have been released for the game version. |
| Quilt | FabricProxy-Lite and Quilted Fabric API have been released for the game version. |
| Forge | 1.15.2 or later, and Proxy Compatible Forge has been released for the game version. |
| NeoForge | Proxy Compatible Forge has been released for the game version. |
| Vanilla | Not available. |
| Custom jar | The platform does not turn forwarding on. Install and configure Velocity modern forwarding yourself; see [Forwarding secret of a custom jar](#custom-jar-forwarding). |

The platform installs the required components from Modrinth; no manual steps are needed. They are in the `mods` directory, and their file names start with `felis-managed-`. If the owner has added the same component, the platform uses the owner's copy.

Mods such as LuckPerms read player data during login and need the forwarding component to send the identity early. The platform turns this on for Fabric. FabricProxy-Lite does not support it on Quilt, so Fabric is recommended for servers that use LuckPerms.

Offline-mode UUIDs differ from those of Minecraft accounts. Inventories, permissions and whitelists are stored by UUID and are not migrated when changing to a version with forwarding.

### Clients with mods {#modded-clients}

Clients with mods can join servers of all the software above through the game proxy, and can stay in the login space, the waiting space and the lobby.

The following servers compare mods only while a client connects:

- Forge for Minecraft 1.13 to 1.20.1;
- NeoForge for Minecraft 1.20.2;
- Fabric and Quilt servers with mods that check the client during login.

A player who moves to one of these servers from the login space, the waiting space or the lobby is disconnected with the message that the server is ready. Reconnecting within five minutes leads directly to that server. After a restart of the server, players who were on it return automatically and do not have to reconnect.

### Forwarding secret of a custom jar {#custom-jar-forwarding}

If Velocity modern forwarding is already turned on in one of the following files, the platform writes the current forwarding secret into that file before each start and leaves its other settings unchanged:

- `config/paper-global.yml`
- `paper.yml`
- `config/proxy-compatible-forge.toml`

Servers that were changed from Paper, Purpur, Forge or NeoForge to a custom jar usually have such a file. If the secret is stored elsewhere, for example in `config/FabricProxy-Lite.toml`, enter it yourself and update it after the secret has been rotated; see [Rotating credentials](/en/reference/configuration#rotate-credentials).

## How the platform installs server software {#how-it-works}

The server software is stored on the world volume of the server. Before each start, the platform does the following:

1. It reads the version information from the official source of the software, downloads the server and its libraries, and checks the hash of every file.
2. It writes the forwarding configuration for versions that support forwarded identities, and installs a forwarding component if needed.
3. It starts the server with the chosen Java version.

The first start downloads the server software; for Forge and NeoForge, it also runs the official installer. The output of the installation is shown on the **Console** tab. Later starts only check the existing files, so an installed server can start even while the download site is unavailable.

### Download sources {#downloads}

Servers download files directly from Mojang, PaperMC, PurpurMC, FabricMC, QuiltMC, MinecraftForge, NeoForged, Modrinth and Maven Central. Game servers therefore need access to the internet; see [Network isolation](/en/reference/architecture#network-isolation). If a download fails, see [The server software cannot be installed](/en/operations/troubleshooting#software-install).

### Protection against Log4Shell {#log4shell}

Versions 1.7 to 1.18 are affected by Log4Shell (CVE-2021-44228). The platform adds a matching protection to the launch arguments:

| Software | Protection |
| --- | --- |
| Vanilla, Fabric, Quilt | Started in the way announced by Mojang, including the snapshots of these versions. |
| Paper and Purpur 1.12 to 1.16.5, Forge 1.12.2 | A log filter is added. Log lines that contain `${…}` are written neither to the console nor to the log file. |
| Paper before 1.12 | Only builds that contain the fix are offered. A server that already has a build without the fix prints a warning on the console at each start; change it to a newer build. |
| Other affected versions | Variable substitution in Log4j is turned off. |

Custom jars receive none of these protections. Choose a build that contains the fix.

### Files managed by the platform {#files}

The platform writes the following files. Do not change them:

| Path | Content |
| --- | --- |
| `.felis/` | Server jar, installer, log configuration and installation record. |
| `libraries/` | Libraries of the mod loader, and libraries extracted by the Vanilla server. |
| `mods/felis-managed-*.jar` | Identity forwarding components installed by the platform. |
| `cache/` | Files created by Paper and Purpur at startup. |
| `eula.txt` | Written according to the confirmation given at creation. |
| `server-ip`, `server-port`, `online-mode`, `enable-status` and the RCON settings in `server.properties` | Written again at each start; see [Settings managed by the platform](/en/guide/game-settings#managed). |

After a change to a custom jar, the platform no longer updates the components in the `mods` directory:

- FabricProxy-Lite is deleted at the next start if the platform installed it, because it turns every player away when it has no forwarding secret. It is kept if `config/FabricProxy-Lite.toml` contains a secret.
- Fabric API, Quilted Fabric API and Proxy Compatible Forge are kept. You can update or delete them.

World backups contain the whole world volume, including these files. The platform copies the runtime images to the registry in the cluster; for related errors, see [The Java runtime is unavailable](/en/operations/troubleshooting#runtime-unavailable).
