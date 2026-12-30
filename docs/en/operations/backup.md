---
title: Platform backups
description: Back up all worlds and the platform database, restore the database, recover the world of a deleted server, and the cleanup rules for idle worlds.
---

# Platform backups {#backup}

The platform automatically backs up the worlds of all servers and its own database. A single server is backed up and restored on its server page; see [Backups and restore](/en/guide/server-backups). For the number of backups and how long they are kept, see [Backup and audit retention](/en/guide/platform-settings#retention).

## What is backed up {#overview}

| Data | Content | Automatic backup |
| --- | --- | --- |
| Worlds | All files of each server: worlds, player data, plugins, mods and configuration | Once a day, for servers that players have joined |
| Platform database | Accounts, server ownership, quotas, platform settings and the audit log | Daily at 03:00, and before every upgrade |

The lobby and the login space are not backed up automatically and are not included in **Back up worlds now**. When changing their maps, plugins or settings, back them up separately; see [Maps, plugins and files](/en/guide/player-entry#space-content).

::: danger By default, backups are on the same disk as the original data
If the disk fails, the worlds, the database and the backups of both are lost together. Set up an [off-site copy](/en/operations/offsite), which encrypts the backups and copies them to another location automatically.
:::

### Recommended checklist {#checklist}

- Set up an [off-site copy](/en/operations/offsite#offsite-configure) and keep the encryption key somewhere other than the host.
- [Set up the mail service](/en/guide/platform-settings#mail-relay) and verify the e-mail address of the Owner, to receive an alert when a backup fails.
- Every week, make sure that **Maintenance & Backups → Off-site copy** shows **Copying normally**.
- Restore a backup once on a test server, to make sure that the procedure works.

## Backing up all worlds {#backup-now}

Back up all worlds before upgrading, enlarging the disk or moving the data:

1. Open **Maintenance & Backups → Backups** and find **Back up worlds now**.
2. Select **All user servers**, or select **Selected servers** and choose them.
3. Select **Start backup** and confirm if asked. The servers are backed up one by one, and the results are shown in the task log. A backup that has started cannot be cancelled.

Running servers keep running, and players stay connected. Stopped and hibernated servers are backed up as well. Servers that are starting or stopping are skipped. To include them, turn on **Stop running servers first**. All online players are then disconnected, and the servers stay stopped after the backup.

Each backup counts as a manual backup of its server. When the limit is exceeded, the oldest one is deleted.

## Archives of deleted servers {#archives}

Before a server is deleted, given up or reclaimed for idleness, its world is archived. Archives are kept for 90 days by default. To get a world back:

1. Prepare a server to receive the world. If there is none, [create one](/en/guide/create-server) with the same software and version as the original server. It does not need to be started.
2. Open the **Archives** page and find the archive of the original server.
3. Select **Restore**, choose the receiving server under **Restore into**, and select **Confirm restore**.

All existing files of the receiving server are replaced.

Who sees which archives:

- The platform Owner sees all archives.
- Admins see all archives except those of servers that were [protected](/en/guide/servers#permissions) when they were deleted.
- Other users see only the archives of servers they used to own.

Everyone who sees an archive can download it: select **Download backup** next to the archive to save the world as a `.tar.gz` file.

**Delete backup** deletes an archive permanently. It may be the only copy of the world and cannot be recovered afterwards.

## Backups of the platform database {#database-backups}

### Immediate backup {#bundle-schedule}

Under **Maintenance & Backups → Backups**, select **Back up now** in **Control-plane database backup**. If the panel does not open, run this on the host:

```bash
sudo k3s kubectl -n felis create job felis-db-backup-$(date +%s) --from=cronjob/felis-db-backup
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
```

### Checking that backups work {#verify-bundle}

The **Control-plane database backup** card shows the time of the latest backup. If the latest daily backup is older than 26 hours, the card turns red and the Owner receives an alert e-mail. This alert is not sent during the first 26 hours after the installation; until the first backup has completed, the card shows **Never backed up** in grey. To make sure that a backup is complete and usable, select **Verify** under **Database backups on this host**.

If a backup has failed, look for the reason in the log:

```bash
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
```

### Time and number of backups {#daily-schedule}

At the bottom of **Database backups on this host**, set the time of the daily backup and the number of backups to keep (1–365) under **Daily backup schedule**, then select **Save schedule**. The time is in the time zone of the host. The settings are kept after an upgrade.

In regions with daylight saving time, a backup scheduled within the hour that is skipped when the clocks go forward does not run on that night. Time zones such as Athens, Helsinki and Kyiv skip 03:00; choose another time there.

### Content and retention {#bundle-contents}

| Label | Created | Kept |
| --- | --- | --- |
| `daily` | Every day | 14; can be changed |
| `pre-migrate` | Before every upgrade | 10 |
| `pre-restore` | Before every restore of the database | 5 |
| `manual` | With **Back up now** | Until deleted manually |

Each backup is a file named `felis-db-<UTC time>-<label>.tar`, with a `.sha256` checksum file of the same name. It does not contain worlds, server definitions, platform keys or Helm values.

::: warning Store backup files safely
They contain all account data and the SMTP password in plain text.
:::

### Deleting a backup {#manage-bundles}

Select **Delete** under **Database backups on this host**. The disk space is released immediately. The newest backup cannot be deleted.

### Copying backups off the host {#copy-off-host}

An [off-site copy](/en/operations/offsite) does this automatically and is recommended. With [controller high availability](/en/guide/distributed#controller-ha), the backups are stored on a Longhorn volume, and an off-site copy is the only way to copy them. To copy manually in other deployments, find the backups in the directory whose name ends with `_felis_felis-backups`:

```bash
dir="$(sudo sh -c 'ls -d /var/lib/rancher/k3s/storage/*_felis_felis-backups')"
sudo ls -l "$dir"
sudo sh -c "cd '$dir' && sha256sum -c felis-db-*.tar.sha256"
```

Then copy the `.tar` and `.sha256` files with `scp` or `rsync`. World backups can be downloaded on the **Backups** tab of each server.

## Restoring the database {#restore-database}

::: danger A restore discards platform data created after the backup
Accounts, changes of ownership, settings and audit records created after the backup are lost. World files are not affected.
:::

A restore of the database undoes a mistake or repairs damaged data. It cannot be used to return to an older version of Felis; see [Rolling back](/en/operations/upgrade#rollback). A backup created by a newer version of Felis is refused; upgrade Felis first. If the database cannot start, see [The platform database is damaged](/en/operations/troubleshooting#database-damaged).

State after the restore:

| Data | State after the restore |
| --- | --- |
| Accounts, passwords, collaborators and platform settings | As they were at the time of the backup. Rights revoked since then are valid again and must be revoked again. |
| Sessions and trusted devices | All ended. Every user must sign in again. |
| API keys and authorized applications | All revoked. Create new keys and authorize the applications again. |
| Servers created after the backup | Kept, including schedules, collaborators and the [wake list](/en/guide/server-power#wake-list). Accounts that are not in the backup are removed from them. If the owner is not in the backup, the server has no owner and **Protected server** is turned on. |
| Servers deleted after the backup | Remain deleted. |
| World backups | All world backups that still exist are kept. |
| Unfinished requests to delete or give up a server | Withdrawn. Submit them again if needed. |

### Steps {#restore-from-panel}

1. Open **Maintenance & Backups → Backups**, find the backup under **Database backups on this host**, and select **Verify** first.
2. Select **Restore** and enter the name of the backup to confirm.
3. Wait until the panel has restarted, sign in again, and check the result in the task.

While an off-site copy is running, the restore is refused. The error message contains the name of the job and the command that ends it. Wait until the copy has finished, or run the command, then restore again.

During the restore, nobody can sign in to the panel or start servers. Servers that are already running, and the players on them, are not affected. Before the restore, the current database is saved as a **Pre-restore snapshot**. Restore this snapshot to undo the restore.

### If a restore did not finish {#restore-incomplete}

If the restore fails, the database keeps its previous content. If the panel still does not open after a few minutes, read the task log and start the panel manually:

```bash
sudo k3s kubectl -n felis get jobs
sudo k3s kubectl -n felis logs job/felis-db-restore-<task ID>
sudo k3s kubectl -n felis scale deploy/felis-api deploy/felis-operator --replicas=1
```

## World cleanup {#world-cleanup}

The cleanup job runs every 15 minutes. It deletes expired backups, and archives and removes worlds that are no longer needed.

### Reclaiming idle worlds {#idle-worlds}

In **Community hosting**, the worlds of servers that nobody has joined for 15 days are archived and removed to free disk space, and the servers are released for other users to claim. In Team operations mode, idle worlds are not reclaimed.

- A removal is announced at least 3 days in advance. From then on, the server list, the console page and the settings page show the removal date.
- Reminders are sent to the verified e-mail address of the server owner 3 days and 1 day before the removal. The subject contains `server released in about …`, and the message states how long the archive is kept and how to restore it. Without a mail service, no reminders are sent.
- The time starts again when a player joins or the server is claimed.
- The world is archived before it is removed, and the archive is kept for 90 days by default; see [Archives of deleted servers](#archives). If archiving fails, the world is kept.
- The login space, the lobby and servers with **Protected server** turned on are never reclaimed.
- If the cleanup job has not run for more than 2 days, or the clock of the host has changed, existing announcements are withdrawn, and no world is announced or removed for one day. Backups do not expire during this pause. If the clock of the host is not synchronized, the pause ends one day after it has been synchronized. After the pause, backups have the same remaining retention as before it. The cleanup of the audit log is paused in the same way.
- During a [rebuild from the off-site copy](/en/operations/offsite#rebuild), the cleanup job does nothing. If the rebuild job never starts, it ends automatically after 48 hours and the cleanup resumes.

To keep a world that nobody plays, join it once within 15 days or [download a backup](/en/guide/server-backups#download). The period of 15 days cannot be changed.

::: warning Caution
Idle time is calculated from the joins reported by the game proxy. Players who connect to a server directly, bypassing the game proxy, are not counted.
:::

### If the cleanup job fails {#cleanup-failures}

A failed cleanup job does not affect world data. The Owner receives an alert e-mail with `world reaper Job … failed`. To see the reason:

```bash
sudo k3s kubectl -n minecraft get jobs
sudo k3s kubectl -n minecraft logs job/<failed felis-reaper job>
```

For what to do, see [World cleanup fails](/en/operations/troubleshooting#world-cleanup-failed).

## Reference {#backup-reference}

### <span id="backup-kinds"></span>Types of world backups {#world-backups}

| Type | Created by | Kept by default |
| --- | --- | --- |
| Manual backup | **Back up now**, **Export world**, **Back up worlds now** | 5 per server, 30 days |
| Automatic backup | [Automatically every day](#restore-points) | 7 per server, 90 days |
| Task backup | A backup step in a [scheduled task](/en/guide/schedules) | 7 per server, 90 days |
| Pre-restore snapshot | Before a world is restored | 3 per server, 30 days |
| Node migration backup | During a [stopped-server migration](/en/guide/distributed#migrate-server) | 3 per server, 30 days |
| Idle archive, Archived when given up or deleted | Before a server is removed | 90 days |
| Failover replica | [World replicas](/en/guide/distributed#world-replicas) in a multi-node deployment | See that page |

The backup that a server was last restored from is kept until the server has a newer backup.

### Space required {#backup-contents}

A backup contains all files of the server, so even a new Paper server takes about 170 MB. Before a backup is created, the host must have enough free space:

| Case | Free space required |
| --- | --- |
| The server is stopped | The size of the world, plus 10% of the total disk size |
| The server is running, on an ext4 file system | Twice the size of the world, plus 10% of the total disk size |
| The server is running, on an XFS or Btrfs file system | The size of the world, plus 10% of the total disk size |

If there is not enough space, the backup fails. The panel shows **Not enough disk space** with the size of the world and the free space, and the task log contains `not enough free disk`. The free space is checked while the backup is written as well: when less than 10% of the total disk size is left, the backup stops and the unfinished file is deleted.

A restore that takes additional space must leave at least 10% of the total disk size free. Otherwise it does not start, and the existing world is left unchanged. The panel shows how much more space is needed, and the task log contains `not enough free disk to restore`.

For ways to free space, see [Storage and disks](/en/operations/storage#free-space).

### Time limits for backups and restores {#backup-time-limits}

Depending on the size of the world, a backup or restore may run for 2 to 10 hours, after which it fails. A job that has not started running within 30 minutes is ended and shown as failed as well; for common causes, see [World backup failures](/en/operations/troubleshooting#backup-failures).

### Automatic daily backups {#restore-points}

A backup is created automatically if the previous automatic backup is more than 24 hours old and a player has joined the server since then. Only one server is backed up at a time on the whole platform. After a failure, the backup is tried again after about 6 hours. A player who joins a stopped server during its backup waits in the waiting space; the server starts when the backup has finished, and the player is moved in.

No automatic backups are created for:

- servers that failed to start; backups resume once the server has been stopped;
- servers in Community hosting that have no owner and are not protected.

### Limits for manual backups {#manual-backups}

The shortest time between two manual backups, the number kept and the backup store cap are set under [Backup and audit retention](/en/guide/platform-settings#retention). Admins are exempt from the interval and the cap.

### How a running server is backed up {#live-backups}

When a running server is backed up, Felis uses RCON to write the data in memory to disk and to pause saving. It copies the world to a temporary location, resumes saving immediately, and creates the backup from the copy. The pause usually lasts a few seconds, and at most 5 minutes. If the copy takes longer than 5 minutes, or the server stops or restarts during the copy, the backup fails. The backup is recorded, and older backups are removed under the retention limits, only after the server has confirmed that saving stayed off during the copy.

On one node, automatic backups, task backups and failover replicas copy running servers one after another; servers whose turn has not come are backed up later. Manual backups do not wait.

Database files maintained by plugins (SQLite, H2) are saved in the state they have at that moment and may be incomplete. For a fully consistent backup, stop the server first.

If a backup is refused, use the error code:

| Error code | Cause | What to do |
| --- | --- | --- |
| `not_stopped` | The server is starting or stopping | Try again once its state is stable |
| `live_backup_console` | The game cannot be reached through RCON | Try again later, or stop the server and back it up |
| `maintenance_in_progress` | Another operation is using the world | Wait until it has finished, then try again |

### Restoring and exporting {#restore-worlds}

- A restore replaces all files of the server. For the steps, see [Restoring a backup](/en/guide/server-backups#restore).
- If a restore fails partway, the world may be incomplete, and the server cannot be started or backed up. Restore a backup again to solve this.
- If the backup that a world was last restored from no longer exists and there is no newer backup, restoring the latest backup reports that only older backups are left. Choose one from the list of backups.
- After a server has changed its owner, backups made before the change are available only to the previous owner and admins.
- While a world is being backed up, restored, exported or modified, the server cannot be assigned to another account. It can be assigned once the operation has finished.
- On the whole platform, at most four world exports and backup downloads run at the same time. Each user can run one at a time, and up to twelve per hour.
- Downloading files on the **Files** tab occupies the world of the server. Starting the server and backing it up are refused in the meantime. To end it early, select **End download** under **Recent operations** on the **Backups** tab of the server. Downloading a backup does not occupy the world.

### Deleting world backups {#delete-backup}

A deleted backup disappears from the list immediately, and the cleanup job deletes the file within 15 minutes. Admins can delete any backup. Other users can delete only backups of worlds they used to own.

### Verification of backups {#store-maintenance}

A SHA-256 checksum is recorded when a backup is created, and the cleanup job checks it again regularly. A backup that does not match is marked **Corrupt** and cannot be restored. A backup whose file is found to be damaged during a restore, a download, a stopped-server migration, a failover or an off-site copy is marked **Corrupt** as well.

While damaged backups exist, the Owner receives an alert e-mail that lists the servers concerned. Create a new backup of these servers, or keep an intact [off-site copy](/en/operations/offsite), then delete the damaged backups. The alert ends after that.

### Backup store cap {#retention}

When the total size of the backups reaches the **Backup store cap (GiB)**, manual backups of regular users and task backups are paused, and automatic backups are created only for servers that already have the full number of them, replacing the oldest one. The cap is divided equally among the users who own servers or backups; admins are not limited. The Owner receives an alert e-mail when the cap is reached. Raise the cap, reduce the number of backups kept per server, or delete backups. Once the cap is reached, the cleanup job deletes the oldest backups, including manual ones, before it archives a world that is about to be removed. It starts with the owner who uses the most space and stops when the total is below the cap. Archives of removed servers are not deleted for this reason.
