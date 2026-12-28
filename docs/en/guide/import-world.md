---
title: Importing a world
description: Import a single-player world, or a world from another server or panel, into a Felis server.
searchWords:
  import-world: migrate move transfer save single-player
---

# Importing a world {#import-world}

Single-player worlds and the worlds of other servers use the same format. A world folder that is uploaded to the server and named `world` is ready for use.

::: warning An upgraded world cannot be downgraded
When a newer game version opens an older world, the world is upgraded and can no longer be opened by the older version. Keep a copy of the original world before importing it.
:::

## Preparing the world {#prepare}

1. Find the world folder:
   - **Single-player world**: in the `saves` folder of the game directory, by default `.minecraft/saves` with the official launcher. It can also be opened from the game: select the world on the "Select World" screen and choose "Edit → Open World Folder".
   - **Another server**: usually the `world` folder in the root directory of the server. With Paper or Spigot, also `world_nether` and `world_the_end`.
2. Make sure that `level.dat` is directly inside the folder.
3. Go up one level and compress the whole world folder into a `.zip` file. `.tar`, `.tar.gz` and `.tgz` are supported as well. "Open World Folder" shows the inside of the folder; do not compress the files there directly.

## Importing {#import}

1. [Create a server](/en/guide/create-server#create-server) with the same game version as the world or a newer one. If the world uses mods, choose the same loader and install the same mods. Clear **Start after creation** in the dialog.
2. If the server is running or hibernated, select **Stop** and wait until the status is **Stopped**. A server that has never been started can be used directly.
3. Open the **Files** tab. If the root directory already contains `world`, `world_nether` or `world_the_end`, rename the folder (for example to `world-old`) or delete it, so that old and new chunks are not mixed.
4. Upload the archive and select the extract icon in its row. If `level.dat` is at the top level of the archive, first create a folder named `world` with **New folder**, upload and extract the archive inside it, and skip step 5.
5. Rename the extracted world folder to `world`.
6. Open the `world` folder and make sure that `level.dat` is directly inside it. If `level.dat` is one level deeper, move the inner folder out and rename it to `world`.
7. Go back to the server page and select **Wake**.

## Common problems {#after-import}

| Symptom | Cause and solution |
| --- | --- |
| The world is completely new | The world folder is not named `world`, or `level.dat` is one folder too deep. Stop the server and check steps 5 and 6 above. |
| Items from single-player are missing | A single-player world stores the host's items in `level.dat`, while a server reads the `playerdata` directory by player UUID, so the items may not be carried over. An operator can replace them with the `give` command. |
| The server does not start | The game version is older than the world, or mods required by the world are missing; see [Server does not start](/en/guide/server-problems). |
| The upload fails | The size limit of a single file depends on the upload space of the platform; see [Limits of the file manager](/en/guide/files#limits). |

## Moving a whole server {#move-server}

To move a server from another panel or host, upload `plugins` or `mods`, `config` and the configuration directories of the plugins to the matching places in the root directory, in the same way as the world.

- Use the same server software and game version as the original server. Upgrade only after the move is complete and the server works.
- The port, `online-mode` and RCON settings in `server.properties` are managed by Felis and are overwritten at startup; see [Settings managed by the platform](/en/guide/game-settings#managed).
- If the original server used offline mode (`online-mode=false`), its player UUIDs differ from those of Minecraft accounts, so inventories, claims and permissions are not matched automatically.
- If the original server uses Paper and the new one uses other software such as Fabric, or the other way round, the Nether and the End are stored in different directories. The platform arranges them if the world is uploaded before the first start of the server. After that, they must be moved manually; see [Directories of the Nether and the End](/en/guide/software#dimensions).
