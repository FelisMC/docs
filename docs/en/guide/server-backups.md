---
title: Backups and restore
description: Create, restore and download server backups, when automatic backups are made and how long they are kept, and how to put a backup file back on a server.
searchWords:
  server-backups: backup backups
  restore: rollback roll back
---

# Backups and restore {#server-backups}

A backup contains all files of the server: worlds, player data, plugins, mods and configuration. The platform backs up servers that players have joined every day, and a backup can be created manually at any time. Backups are managed on the **Backups** tab of a server.

::: warning Backups are stored on the same host as the server
Backups are kept on the host's disk by default and are lost together with the host if it fails. [Download](#download) important worlds regularly, or have the platform Owner set up [off-site copies](/en/operations/offsite).
:::

## Back up now {#back-up-now}

1. Open the **Backups** tab and select **Back up now**.
2. Wait for the backup to finish under **Recent operations**. It then appears in the list as a **Manual backup**.

A running server can be backed up directly: players stay online and saving pauses for a few seconds. If the server is starting or stopping, wait until it is running or fully stopped. By default, manual backups must be at least 10 minutes apart. A failed backup does not count towards this interval, and admins are exempt.

The backup of a running server fails if one of the following happens before the copy of its world is confirmed:

- the server is stopped, restarted or force stopped, or crashes; this includes `/stop` in the game;
- a player, the console or a plugin turns automatic saving back on (`save-on`);
- it cannot be confirmed that saving stayed off while the world was being copied.

**Recent operations** then lists the backup as failed, with the reason, and it does not appear in the list. Create a new backup once the server is running again or has fully stopped. After the copy of the world has been confirmed, the server can be stopped, started and used for other operations while the backup is verified and uploaded.

The **Backup Time** of a backup is the time at which it was started.

While a server has no files yet, manual, automatic and task backups do not create a new backup, and the backups already in the list are kept.

A backup is recommended before changing the server software, upgrading the game version or installing large mods.

## Restoring a backup {#restore}

::: warning Restoring replaces all files of the server
Worlds, player inventories, plugins, mods, configuration, the whitelist and operators return to their state at the time of the backup, and anything created since is deleted. Settings in the panel (memory, server software, autostart policy and collaborators) stay as they are.
:::

1. On the **Backups** tab, find the backup by its **Backup Time** and select **Restore**.
2. Check the time and size of the backup shown in the dialog, leave **Take a safety snapshot of the current world first (recommended)** selected, and select **Confirm restore**. If the server is running, the panel stops it first and waits up to 15 minutes; online players are notified 30 seconds in advance. During this time, keep the browser tab open and stay signed in; other pages of the panel can be opened in it.
3. Wait for the restore to finish under **Recent operations**.
4. Select **Wake**. The server does not start by itself after a restore.

If the tab is closed or reloaded, the account is signed out or **Stop waiting** is selected while the server is stopping, the restore does not run, and the server still stops. Afterwards, **Restore** can be selected again.

To undo a restore, repeat the steps with the backup marked **Pre-restore snapshot**. The platform keeps the last 3 of these snapshots, for 30 days by default. If the snapshot cannot be created, or the restore cannot start within 10 minutes after it, the restore does not run, the current world stays as it is, and **Recent operations** shows the reason.

If the dialog says that the backup was made with different server software, first change the software and version in **Settings** back to those of the backup, then start the server; see [Changing the software or version](/en/guide/software#change).

The disk space is checked before a restore:

- If less than 10% of the total disk capacity of the host would remain free, the restore does not run and the current world stays as it is. A restore that needs no additional space is always allowed.
- If the compressed size of the backup reaches the disk quota of the target server, the dialog shows a warning. After the restore, the server cannot start until files are removed or the [disk quota](/en/guide/server-resources#disk-quota) is raised.

### Restoring some of the files {#partial-restore}

A restore in the panel always covers the whole server. To restore only one player or one area, take individual files from a backup:

1. Select **Download backup** and extract the file on your computer.
2. Stop the server.
3. On the **Files** tab, replace the existing files with those from the backup:

   | To restore | File |
   | --- | --- |
   | An area | `region/r.X.Z.mca` in the world directory. X and Z are the block coordinates divided by 512 and rounded down; for example, (700, -100) is in `r.1.-1.mca`. Press F3 in the game to see the coordinates. |
   | The inventory and position of a player | `playerdata/<UUID>.dat` in the world directory. The UUIDs of players are listed in `usercache.json` in the root directory of the server. |

4. Start the server.

The directory layout may differ between game versions. Follow the actual structure of the backup.

## Downloading backups {#download}

- **Download backup**: downloads an existing backup from the list as a `.tar.gz` file.
- **Export world**: creates a new manual backup of the current world and downloads it when it is ready. The server can keep running.

Each account can download one backup at a time and up to 12 per hour. Up to 4 backups can be downloaded at a time on the whole platform. A download has no overall time limit, but it ends if the average speed falls below 64 KiB per second or no data is received for 2 minutes.

### Restoring from a downloaded backup {#restore-download}

To put a downloaded `.tar.gz` backup back on the original server or on another one:

1. Prepare a server with the same software and game version as the backup. Leave a new server unstarted; stop an existing server first.
2. Open the **Files** tab and upload the `.tar.gz` file to the root directory.
3. Select the extract icon in the row of the file and confirm that existing files are overwritten.
4. Delete the archive, then start the server.

Extracting overwrites files of the same name and does not delete files that the backup does not contain. If the target server already has a world, delete or rename its world directories first, so that old and new chunks are not mixed.

## Automatic backups {#automatic}

| Label in the list | Created | Kept by default |
| --- | --- | --- |
| Manual backup | With **Back up now** or **Export world**, or by the platform Owner with [**Back up worlds now**](/en/operations/backup#world-backups) | 5 per server, 30 days |
| Automatic backup | Automatically every day | 7 per server, 90 days |
| Task backup | By a backup step in a [scheduled task](/en/guide/schedules) | 7 per server, 90 days |
| Pre-restore snapshot | Before a restore | 3 per server, 30 days |
| Node migration backup | In distributed deployments, when a server is [moved to another node](/en/guide/distributed#migrate-server) | 3 per server, 30 days |
| Failover replica | In distributed deployments, at the interval set by the platform Owner; see [World replicas](/en/guide/distributed#world-replicas) | 2 per server, 48 hours |
| Idle archive, Archived when given up or deleted | Before a server is removed | 90 days |

The daily backup is created once 24 hours have passed since the last automatic backup, provided that a player has joined in the meantime. It has no fixed time and is not affected by manual or task backups. A server nobody joins gets no new backups. The platform Owner can change the interval or turn automatic backups off; see [Backup and audit retention](/en/guide/platform-settings#retention). For backups at a fixed time, add a [scheduled task](/en/guide/schedules).

The backup that a server was last restored from is not deleted automatically until a newer backup exists.

The platform Owner sets how many backups are kept and for how long; see [Types of world backups](/en/operations/backup#world-backups).

## Deleting a backup {#delete-backup}

Select **Delete backup** and confirm. The backup disappears from the list immediately and cannot be recovered. Its space is freed within 15 minutes. The space of a backup that was used for a restore in the last 24 hours is freed 24 hours after that restore started.

## Backup problems {#backup-problems}

| Message or symptom | Solution |
| --- | --- |
| A backup is marked **Corrupt** | It failed verification and cannot be restored. Choose another backup, and create a new one. |
| A message says that the last backup is too recent | Wait for the stated time, or download the newest backup in the list. |
| A message says that the backup storage is full | Delete backups that are no longer needed and try again after 15 minutes. If it still fails, the platform Owner must enlarge the backup storage. |
| A message says that copying the world took longer than 5 minutes | Stop the server, then back it up. |
| A message says that it could not be confirmed that saving stayed off while the world was being copied | Back up again. If a plugin runs `save-on` by itself, configure it so that it does not do so during backups. |
| A message says that the world has more than 2,000,000 files and folders | Such a world cannot be backed up. Delete files that are not needed, for example old web map tiles and old logs, and back up again. |
| A restore failed partway and the server refuses to start | The world may be incomplete. In this state it cannot be backed up, and another restore creates no pre-restore snapshot. Restore a backup again; the server can then start. To keep the current world instead, delete `.felis-restore-incomplete` in the root directory on the **Files** tab. |
| **Recent operations** shows a failure | Check the reason shown in the entry; see [A world backup fails](/en/operations/troubleshooting#backup-failures). |

Under **Recent operations**, backups and restores stay listed for about 24 hours, downloads for about 10 minutes.

Collaborators at the **Operator** level can only view the list and use **Back up now**.
