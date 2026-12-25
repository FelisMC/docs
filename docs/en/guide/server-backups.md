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

Stopping or restarting a running server before its world has been copied interrupts the backup. **Recent operations** then lists it as failed, with the reason. Create a new backup once the server is running again or has fully stopped. The **Backup Time** of a backup is the time at which it was started.

A backup is recommended before changing the server software, upgrading the game version or installing large mods.

## Restoring a backup {#restore}

::: warning Restoring replaces all files of the server
Worlds, player inventories, plugins, mods, configuration, the whitelist and operators return to their state at the time of the backup, and anything created since is deleted. Settings in the panel (memory, server software, autostart policy and collaborators) stay as they are.
:::

1. On the **Backups** tab, find the backup by its **Backup Time** and select **Restore**.
2. Leave **Take a safety snapshot of the current world first (recommended)** selected, and select **Confirm restore**. If the server is running, the panel stops it first; online players are notified 30 seconds in advance.
3. Wait for the restore to finish under **Recent operations**.
4. Select **Wake**. The server does not start by itself after a restore.

To undo a restore, repeat the steps with the backup marked **Pre-restore snapshot**. The platform keeps the last 3 of these snapshots, for 30 days by default. If the snapshot cannot be created, the restore does not run.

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

Each account can download one backup at a time and up to 12 per hour. Up to 4 backups can be downloaded at a time on the whole platform.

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
| Scheduled backup | Daily, or by a backup step in a scheduled task | 7 per server, 90 days |
| Pre-restore snapshot | Before a restore | 3 per server, 30 days |
| Node migration backup | In distributed deployments, when a server is [moved to another node](/en/guide/distributed#migrate-server) | 3 per server, 30 days |
| Failover replica | In distributed deployments, at the interval set by the platform Owner; see [World replicas](/en/guide/distributed#world-replicas) | 2 per server, 48 hours |
| Idle archive, Archived when given up or deleted | Before a server is removed | 90 days |

The daily backup is created once 24 hours have passed since the last scheduled backup, provided that a player has joined in the meantime. It has no fixed time and is not affected by manual backups. A server nobody joins gets no new backups. For backups at a fixed time, add a [scheduled task](/en/guide/schedules).

The backup that a server was last restored from is not deleted automatically until a newer backup exists.

The platform Owner sets how many backups are kept and for how long; see [Types of world backups](/en/operations/backup#world-backups).

## Deleting a backup {#delete-backup}

Select **Delete backup** and confirm. The backup disappears from the list immediately and cannot be recovered. Its space is freed within 15 minutes.

## Backup problems {#backup-problems}

| Message or symptom | Solution |
| --- | --- |
| A backup is marked **Corrupt** | It failed verification and cannot be restored. Choose another backup, and create a new one. |
| A message says that the last backup is too recent | Wait for the stated time, or download the newest backup in the list. |
| A message says that the backup storage is full | Delete backups that are no longer needed and try again after 15 minutes. If it still fails, the platform Owner must enlarge the backup storage. |
| A message says that copying the world took longer than 5 minutes | Stop the server, then back it up. |
| A restore failed partway and the server refuses to start | The world may be incomplete. In this state it cannot be backed up, and another restore creates no pre-restore snapshot. Restore a backup again; the server can then start. To keep the current world instead, delete `.felis-restore-incomplete` in the root directory on the **Files** tab. |
| **Recent operations** shows a failure | Check the reason shown in the entry; see [A world backup fails](/en/operations/troubleshooting#backup-failures). |

Collaborators at the **Operator** level can only view the list and use **Back up now**.
