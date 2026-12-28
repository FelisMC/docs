---
title: Plugins and mods
description: Upload, update, disable and delete plugins and mods, install modpacks and data packs, and what to check when a plugin is not loaded.
searchWords:
  plugins: plugin mod
  modpacks: modpack server pack
---

# Plugins and mods {#plugins}

The server software determines what can be installed:

| Server software | What can be installed | Directory | Client |
| --- | --- | --- | --- |
| Paper, Purpur | Plugins, data packs | `plugins/` | Nothing to install |
| Fabric, Quilt, Forge, NeoForge | Mods, data packs | `mods/` | Usually needs the same mods |
| Vanilla | Data packs | — | Nothing to install |

If the server software does not fit, [change it](/en/guide/software#change) first.

## Installing {#install}

1. Download the `.jar` file from a site such as Modrinth, CurseForge or Hangar, and make sure that it supports the software and game version of the server. The panel has no online plugin catalogue.
2. Open the **Plugins and mods** tab of the server. **Upload directory** is already set to **Plugins · plugins/** or **Mods · mods/** according to the server software and can be changed.
3. Select **Upload JAR**, choose one or more files, and wait for the upload to finish.
4. Select **Restart**. Plugins and mods are loaded when the server restarts.
5. Read the log on the **Console** tab and make sure that there are no loading errors. On Paper and Purpur, `plugins` lists the loaded plugins.

If a plugin or mod depends on other components, upload those as well; its download page lists them. Fabric API (Quilted Fabric API on Quilt) is usually installed by the platform already and does not need to be uploaded; see [Player identity](/en/guide/software#identity).

The server must be running or stopped. If it is hibernated, select **Resume** or **Stop** first; if it failed to start, select **Stop** first. Only the platform Owner can change the plugins of the [login space](/en/guide/player-entry#customize-login-lobby); admins can view them.

## Managing installed files {#extensions}

The **Plugins and mods** tab lists the JAR files in `plugins/` and `mods/` with their name, version, author and loader. All changes below take effect after a restart:

- **Update**: upload the new version, then delete the file of the old version so that the two are not loaded together.
- **Disable**: select **Disable**. The file is renamed to `.jar.disabled`. **Enable** restores it.
- **Delete**: after confirmation, the JAR is permanently deleted. Its configuration files are kept.
- **Change the configuration**: select **Open configuration** and edit the files in the file manager.

Files marked **Installed by the platform** are needed for players to join with their verified identity. The platform installs them at every start, and they cannot be disabled or deleted. If there are too many files, the list shows only some of them; the others are managed on the **Files** tab.

If a file is unlikely to load, the reason is shown below its entry:

| Message | Solution |
| --- | --- |
| This file is for …. The server runs …, which normally does not load it. | Download the version for the software of the server. |
| The server runs …, which loads files from … and normally does not read the directory this file is in. | Delete the file, change **Upload directory** and upload it again. |
| More than one enabled file provides the same plugin or mod. | Keep one, and delete or disable the older version. |
| No name or version was found. | If the server does not load the file, download it again and upload it. Mods for Forge 1.12.2 show no name or version; this does not affect loading. |
| Vanilla servers do not load plugins or mods. | [Change the software](/en/guide/software#change) in **Settings**. |

## Modpacks {#modpacks}

The panel cannot install modpacks in one step. The recommended way is the **server pack** provided by the author of the modpack, usually named "Server Pack":

1. On the page of the modpack, look up the required loader, loader version, Minecraft version and Java version, and download the server pack as a `.zip` file. If the modpack uses Forge for Minecraft 1.20.1 or earlier, players with the mods installed cannot join; choose another modpack or version.
2. [Create a server](/en/guide/create-server#create-server) with the software, game version, loader version and Java version required by the modpack, and the amount of memory suggested by its author. Clear **Start after creation** in the dialog.
3. Open the **Files** tab and upload the `.zip` file to the root directory.
4. Select the extract icon in the row of the file to extract it into the current directory.
5. Make sure that the `mods` and `config` folders are directly in the root directory. If the archive contains an extra folder level, cut its contents and paste them into the root directory.
6. Select **Wake** and follow the progress on the **Console** tab.

The start scripts and loader installers included in the modpack are not needed; the platform installs the loader. Players must install the same version of the modpack in their client.

::: tip If there is only a client modpack
An `.mrpack` file contains only a list of mods; extracting it does not download them. Mods that support servers can be uploaded from the `mods` folder of a client. Client-only mods, such as shaders and minimap interfaces, may prevent the server from starting.
:::

Large modpacks start slowly. By default, the platform treats a start that takes longer than 5 minutes as a timeout and retries. The [Start time limit](/en/guide/server-settings#change-settings) can be raised in the settings before the start.

## Data packs {#data-packs}

Data packs work with all server software.

1. Start the server at least once so that its world is generated, then stop it.
2. Open the **Files** tab and go to `world/datapacks`. If the directory does not exist, create it with **New folder**. If the world directory has been renamed, use its actual name in place of `world`.
3. Upload the `.zip` file of the data pack without extracting it. `pack.mcmeta` must be at the top level of the archive.
4. Start the server and run `datapack list` in the console to make sure that the data pack is enabled.

## A plugin is not loaded {#not-loading}

Check in this order:

1. Whether the server has been restarted since the upload.
2. Whether the file is in the right directory: plugins in `plugins/`, mods in `mods/`.
3. Whether the plugin supports the software and game version of the server. Plugins do not run on Fabric or Forge, and mods do not run on Paper.
4. Whether the log on the **Console** tab contains an error from the plugin, such as a missing dependency or a Java version that is too old.

If the server no longer starts after the installation, see [Server does not start](/en/guide/server-problems).
