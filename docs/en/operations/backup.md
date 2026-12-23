---
title: Backup and restore
description: How Felis backs up worlds and the control-plane database, and restores, exports and cleans up worlds.
---

# Backup and restore {#backup}

This page is for the Owner and the host operator. It covers world backups and their retention, restoring worlds, world cleanup, control-plane database bundles, the off-site copy and rebuilding a host. Server owners manage the backups of their own servers as described in [Managing servers](/en/guide/servers#server-backups).

## Overview {#overview}

Felis protects two kinds of data, each in its own way:

| Data | Protected by | Kept in |
| --- | --- | --- |
| Worlds (each server's whole data volume) | world backups: manual backups, live backups, daily restore points, cleanup archives | the volume `felis-backups` in the `minecraft` namespace, written by the archive service `felis-archive` |
| Control-plane database (accounts, passkeys, server ownership, quotas, audit log, the archive index) | database bundles: daily and before every upgrade | the volume `felis-backups` in the `felis` namespace |

Both volumes are under `/var/lib/rancher/k3s/storage/`, on the same disk as the worlds and the database themselves, so losing that disk loses both. Configure the [off-site copy](#offsite), which encrypts the backups every hour and copies them to a separate bucket; after a host is lost, a new host can be [rebuilt from the off-site copy](#rebuild).

World backups are managed on the server pages and under **Maintenance & Backups → Backups**. Every panel task is recorded in the audit log; see [Operations run from the panel](/en/operations/#panel-host-operations).

### Production checklist {#checklist}

- Configure the [off-site copy](#offsite) and keep its encryption key somewhere other than the host.
- Every week, confirm that **Maintenance & Backups → Off-site copy** shows **Copying normally**.
- Configure the mail relay and verify the Owner's email address, so the watchdog can report a stale database backup or a failed world cleanup ([Alert mail](/en/operations/monitoring#alerts)).
- Restore a world backup once on a test server to confirm the procedure works.

## World backups {#world-backups}

### What a backup contains {#backup-contents}

A world backup is a compressed archive of the server's entire data volume, the volume the server mounts at `/data`: world folders, `server.properties`, plugins and mods, configuration, jars, libraries, logs and cache. A restore replaces the volume's contents with the archive and removes files added since the backup, so it also rolls back configuration and plugin changes.

Libraries and cache account for most of the size of a stock Paper server: a fresh instance is about 170 MB before its world grows. Size the archive store for whole data volumes ([Storage and disks](/en/operations/storage#disk-layout)).

Every archive is checked against a sha256 recorded when it was written. Each world cleanup run reads back up to ten archives that have not been checked in the past week. An archive that fails the check is marked **Corrupt** on the server's backup page and cannot be restored.

### Kinds of backup {#backup-kinds}

| Kind (panel label) | Taken by | Default retention |
| --- | --- | --- |
| **Manual backup** | **Back up now** on the server's backup page, the emergency console | 5 per server, 30 days |
| **Scheduled backup** | felis-api's daily restore points; a scheduled task with the backup action | 7 per server, 90 days |
| **Pre-restore snapshot** | a restore with the safety snapshot option | the 3 most recent per server |
| **Idle archive**, **Archived when given up or deleted** | world cleanup, before a world is removed | 90 days |

Multi-node deployments also show **Failover replica** backups; see [World replicas](/en/guide/distributed#world-replicas).

### Manual backups {#manual-backups}

On a stopped server, the backup Job archives the world volume as it is. On a running server, it takes a live backup ([Live backups](#live-backups)). Manual backups are limited by these `[archive]` keys in `felis.toml`, or by the values the Owner saved in the panel ([Retention](#retention)):

| Key | Default | Effect |
| --- | --- | --- |
| `manual_retention` | `30d` | When a manual backup expires. |
| `manual_keep` | `5` | Manual backups kept per server. After each backup the Job removes older ones and prints `removed older backup …`. |
| `manual_cooldown` | `10m` | One owner-started backup per server per window. The next one answers `429 backup_cooldown` with `Retry-After`. `0s` disables the cooldown. |

While the present backups add up to the backup store cap (`max_local_bytes`) or more, owner-started backups answer `507 backup_store_full`. Restores are exempt from the cooldown; the safety snapshot before a restore still counts against the cap. Admins and the emergency console are exempt from the cooldown and the cap. Whoever starts it, a backup Job refuses to write an archive that would leave less than 10% of the archive filesystem free, and fails with `not enough free disk for the archive`. A failed backup or restore shows the error under **Recent operations** on the server's backup page.

## Live backups {#live-backups}

A backup of a running server leaves the server running. **Back up now** on a running server, the daily restore point of a running world and a scheduled task's backup all take a live backup:

1. felis-api admits the backup only for a server that is running and ready, and whose world no other operation holds.
2. Over RCON, it turns saving off (`save-off`) and writes everything in memory to disk (`save-all flush`, allowed up to 2 minutes on a large world).
3. The backup Job copies the world into a scratch volume on the same node. On XFS and Btrfs each file is cloned by reflink, which makes the copy near-instant regardless of the world's size. The copy does not start when the scratch volume has less free space than the world occupies.
4. felis-api turns saving back on (`save-on`) as soon as the copy finishes, and the backup releases the world: the console, restarts, the file manager and wake-ups are available again. If saving cannot be turned back on, felis-api keeps retrying until it succeeds or the server restarts. The archive, its sha256 and the read-back run from the copy while the game keeps running.

Players stay connected. Saving pauses only for the copy, typically a few seconds for a few GB, and for at most 5 minutes: a copy still running then is dropped and saving is turned back on. A server whose saving was already off before the backup keeps it off afterwards.

Limitations:

- A crash during the pause loses what changed since the flush, as any crash between two autosaves does.
- A game that restarts during the copy saves on its way down, so its copy is dropped as possibly inconsistent.
- Plugin databases written outside the game's save system (SQLite, H2) are copied as they stand at the moment of the copy.
- Live backups need RCON. User servers created before RCON was the default receive it with **Enable RCON on older user servers** under **Platform settings → Access and security → System server completion**.

A live backup is otherwise an ordinary backup: the same Job, cooldown, cap, keep count and free-space check, recorded in the audit log as `backup.create` (or `backup.scheduled`) with `{"live":true}`. A refused live backup names its cause:

| Response | Cause | Resolution |
| --- | --- | --- |
| `409 not_stopped`, `the server is starting or stopping; back it up once it is running or stopped` | The server is between states. | Retry once it has settled. |
| `503 live_backup_console` | The game did not answer `save-off` or `save-all flush` over RCON: RCON is off or unreachable. | Retry, back the server up while it is stopped, or turn its RCON on as described above. |
| `409 maintenance_in_progress` | Another operation holds the world, a restart is under way, or another live backup is still copying. | Retry once it ends. |
| `409 not_stopped`, `stop the server before backing up its world` | This felis-api cannot back up a running server. | Stop the server first. |

## Daily restore points {#restore-points}

A world played every day never becomes idle, so world cleanup never archives it. felis-api therefore takes a scheduled backup of every owned world that somebody joined since the owner's last intact scheduled backup, once that backup is `scheduled_every` old. Running worlds are backed up live, so a server that runs around the clock still receives its daily point. In team mode, servers without an owner also receive scheduled backups under the same rules.

| `[archive]` key | Default | Effect |
| --- | --- | --- |
| `scheduled_every` | `1d` | How old a world's newest scheduled backup must be before it receives the next one. `0s` turns restore points off. |
| `scheduled_keep` | `7` | Scheduled backups kept per server and owner. |
| `scheduled_retention` | `90d` | When a scheduled backup expires. |

- felis-api checks every 2 minutes and starts one scheduled backup at a time across the platform, only while no other backup or restore Job is running. Worlds without any restore point go first. A player who wakes a stopped server during such a backup sees the maintenance message and can retry once it finishes.
- A server that is starting or stopping, or whose world another operation holds, waits for a later check. A failed backup, or a game that does not answer its console, is retried after a quarter of `scheduled_every` (6 hours by default). Failures show under **Recent operations** as **Scheduled backup**.
- No restore point starts while the backup store is at its cap; felis-api logs `scheduled backups paused`, and `resumed` once there is room.
- Restore points are counted per owner. A backup taken under a previous owner is not a restore point of the new owner's world, and the new owner's backups never prune it.
- Restore points never start the owner's `manual_cooldown`, and are recorded in the audit log as `backup.scheduled` with the actor `scheduler`.
- An installation with the Helm value `backups.enabled=false` has no archive store, and felis-api logs `scheduled backups off (needs the backup executor)` at start.

A change of `scheduled_every` in the panel applies at the next check, without a restart.

## Retention {#retention}

The Owner sets backup and audit retention on **Platform settings → Notifications and retention → Backup and audit retention**. Values saved there override the matching keys of `[archive]` and `[audit]` in `felis.toml`:

| Panel field | Overrides | Bounds |
| --- | --- | --- |
| **Manual backups**: **Kept per server** | `manual_keep` | 1–100 |
| **Manual backups**: **Days kept** | `manual_retention` | 1–3650 days |
| **Manual backups**: **Minutes between two backups** | `manual_cooldown` | 0–1440 (0: no cooldown) |
| **Scheduled restore points**: **Interval (hours)** | `scheduled_every` | 0–720 (0: off) |
| **Scheduled restore points**: **Kept per server** | `scheduled_keep` | 1–100 |
| **Scheduled restore points**: **Days kept** | `scheduled_retention` | 1–3650 days |
| **Store and audit**: **Days a removed world's archive is kept** | `retention`, which covers every archive world cleanup writes | 1–3650 days |
| **Store and audit**: **Backup store cap (GiB)** | `max_local_bytes` | 0–1048576 (0: no cap) |
| **Store and audit**: **Days audit rows are kept** | `[audit] retention` | 0 (keep every row), or 30–3650 days |

- Select **Save retention settings** to apply. felis-api applies a save at once; the backup Job reads the policy when it starts, and world cleanup on its next run.
- A longer retention also moves the expiry of backups and archives already kept to their creation time plus the new period. A shorter retention applies only to backups created afterwards; existing backups keep their original expiry.
- Until a policy is saved, the card shows the values from `felis.toml`, rounded to the card's units. **Restore install-time settings** discards the saved values, and `felis.toml` applies again.
- `warn_before`, the warning offsets of world cleanup, is set only in `felis.toml`.
- When the saved policy cannot be read, `felis.toml` stays in force: felis-api logs `felis.toml stands`, and the backup Job and world cleanup log `the panel's retention policy is unreadable, [archive] stands`.
- A save against a policy that changed since the card loaded answers `409 conflict`. The audit actions are `platform.archive_policy` and `platform.archive_policy.clear`.

When the backup store is at its cap, world cleanup makes room before it archives an idle world by removing owners' backups, starting with the owner who uses the most space, oldest first. Archives of removed worlds are never removed this way and are kept until their retention expires. When there is still no room, the idle world is kept.

## Restoring and exporting worlds {#restore-worlds}

Server owners and admins restore, download and delete backups on the server's page under **Servers → (server) → Backups & restore**. The steps are described in [Managing servers](/en/guide/servers#server-backups). Points that matter to the operator:

- **Restore this backup** stops the server, disconnects its players and overwrites the whole data volume with the backup. The panel first confirms that the restore can proceed, then stops the server; when the restore is refused, for example because the backup store is full, the server keeps running. With **Take a safety snapshot of the current world first (recommended)**, a pre-restore snapshot is taken first, and the restore runs only if the snapshot succeeds. Restoring that snapshot undoes the restore. A corrupt backup cannot be restored.
- Each backup records the server software type, Minecraft version and build the world ran on; a server that runs a server image records none. After a restore, the server installs the target server's currently configured software at its next start, so a newer Minecraft version upgrades the world irreversibly and a different server type leaves the existing mods or plugins unloaded. When the two differ, the restore dialog shows a notice; to keep them consistent, change the target server's software under **Settings** first.
- When a restore stops partway, for example on a full disk, a timeout or an evicted pod, the world may be partly old and partly restored. The world root then keeps the marker file `.felis-restore-incomplete`, and the server refuses to start with a start failure that names the cause. Restoring a backup again clears the marker; to start the world as it is, delete the file in the file manager.
- **Download backup** delivers the archive as a `.tar.gz` file, checked against its recorded sha256; a mismatch cuts the download short. **Export world** first takes a new manual backup of the current world and then downloads that backup, so running servers can be exported too; the new backup counts toward `manual_keep` and is subject to `manual_cooldown`.
- At most one export per user runs at a time, four across the platform, and twelve per user per hour; beyond that the start answers `429 export_busy` with `Retry-After`. The browser must open the download within 90 seconds of it being ready; if the download never starts or the browser leaves partway, the export ends without a failure alert and can simply be started again.
- While a restore, backup, export or file change holds a world, every wake and every other world operation on that server answers `409 maintenance_in_progress`.

::: danger
A restore without the safety snapshot overwrites the current world permanently. Data that is not in another backup cannot be recovered.
:::

### Deleting a backup {#delete-backup}

**Delete backup** removes a backup from every list and every restore at once. Its archive is deleted at the next cleanup run. Admins may delete any backup; users may delete only backups of worlds they owned. While a restore may be reading the archive, the delete answers `409 restore_in_progress`. The audit action is `backup.delete`, with the backup id, former owner and size.

Until the next cleanup run, an admin can take a delete back with the backup id from the audit entry:

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c \
  "UPDATE world_backups SET status = 'present', expires_at = now() + interval '30 days'
   WHERE id = '<backup id>' AND status = 'expired'"
```

::: danger
An archive written by world cleanup can be the only remaining copy of a removed world. Once the cleanup run has deleted it, it cannot be recovered.
:::

### Archives of removed servers {#archives}

After a server is deleted, released or reclaimed for idleness, the archive world cleanup wrote for it is listed on the panel's **Archives** page until its `retention` ends (90 days by default). Owners see every archive; other users see the archives of servers they once owned. Each archive shows its former server, former owner, creation time, size and expiry.

- **Restore**: choose a server under **Restore into** and select **Restore this backup**. The archive overwrites that server's current world, and a running server is stopped first; a server that has never started needs no safety snapshot. Users can restore only into servers they own; admins into any server. If no server is offered, create one first.
- **Delete permanently**: select **Delete backup**. The rules of [Deleting a backup](#delete-backup) apply. The archive file is removed at the next cleanup run and cannot be recovered afterwards.

A corrupt or expired archive cannot be restored.

## Back up every world {#backup-now}

A world exists only in its volume. Before any work that could lose a volume, such as growing the disk or moving the data to another disk, take a fresh backup of every server.

The Owner can back up every user server, or selected servers, at once under **Maintenance & Backups → Backups** → **Back up worlds now**:

1. Select **All user servers**, or select **Selected servers** and tick the servers (the list can be filtered by name, owner or tag).
2. To include servers that are starting or stopping, or to avoid live backups, turn on **Stop running servers first**. Players are then disconnected and the servers stay stopped after the backup; the confirmation dialog asks you to confirm this.
3. Select **Start backup**. The servers are backed up one at a time, and the task log lists the result for each.

Each server is handled as follows:

| Server state | Handling |
| --- | --- |
| Stopped | Archived. A server that has never started and has no volume is skipped. |
| Running | Archived live: saving pauses while the world is copied, and players stay connected. With **Stop running servers first**, it is stopped and then archived. |
| Starting or stopping | Skipped, and the task is marked as failed; with **Stop running servers first**, it is stopped and then archived. |

Each archive is a manual backup; a server that already holds the maximum number of manual backups loses its oldest. Each backup the task takes is recorded in the audit log as `backup.create` with the actor `host-task:<task ID>`, and the task itself as `platform.host.backup-now`.

Servers can also be backed up one at a time: select **Back up now** under **Backups & restore** on each server's page, and wait until **Recent operations** shows it finished. Admins are exempt from the cooldown and the store cap.

## World cleanup {#world-cleanup}

World cleanup (the reaper) is the Kubernetes CronJob `felis-reaper`, which runs every 15 minutes. It maintains the archive store and archives and removes the worlds of deleted or released servers, as well as worlds that have been idle for more than 15 days. Whatever node a world is on, the cleanup run packs it on that node and sends it to the archive service `felis-archive`.

### Archive store maintenance {#store-maintenance}

Every run:

- deletes backups past their expiry, and the archives of deleted backups;
- reads back up to ten archives that have not been checked in the past week, and marks those that do not match as corrupt;
- removes leftovers of interrupted archives (`*.partial` files older than six hours), and finished archives that no backup record points to once they are older than `retention`.

### Removing idle worlds {#idle-worlds}

Idle-world removal is on whenever world cleanup is. An installation with the Helm value `backups.enabled=false` has no archive store, so the run evaluates no server and its summary shows `evaluated=0`; with `cronjobs.reaper.enabled=false`, no cleanup job is deployed. In team mode idle worlds are never removed, and only release and delete requests remove a world; a run that cannot read the runtime mode also keeps idle worlds.

Idle-world removal follows these rules:

- A world is removed only when its server has had no join for more than 15 days. The 15-day limit is fixed. A join or a claim of the server restarts the clock.
- The owner receives an email warning 3 days and 1 day before removal (`warn_before`), at the owner's verified address, through the mail relay ([Mail relay](/en/operations/monitoring#mail-relay)). Without a relay no warning is sent; a warning counts as sent only once it is delivered. Unowned servers receive no warning and are still removed.
- System servers (`spec.reaperExempt=true`) are never removed.
- A server that is still running is told to stop and is left for the next run. The world is archived first, under a maintenance lock that keeps the server from starting. When archiving fails or the backup store is full, the world is kept. When the world changes after it was archived and before it is removed, for example through a file edit, a restore or a console command, the next run archives it again before removing it.
- The archive is kept for `retention`: 90 days by default, **Days a removed world's archive is kept** in the panel.

::: warning
The idle clock depends on the game proxy reporting joins to felis-api. When joins are not delivered, a world that is played every day becomes eligible after 15 days. Check that joins are reported ([Metrics](/en/operations/monitoring#metrics)) before enabling idle-world removal, and claim or exempt unowned servers that must be kept.
:::

### Run results and failures {#cleanup-failures}

Each run ends with one summary line:

```
felis reaper: evaluated=12 reaped=1 released=0 deleted=0 awaiting_offsite=0 awaiting_stop=0 warned=2 skipped=0 store_full=0 evicted=0 expired=3 expire_failed=0 verified=6 corrupt=0 verify_failed=0 swept=0 orphan_archives=0
```

When `skipped`, `expire_failed`, `corrupt` or `verify_failed` is above zero, or a sweep could not finish, the Job fails. The worlds are safe; the watchdog mails `world reaper Job … failed`, and after 26 hours without a successful run it also reports `the world reaper has not succeeded for …`. The Job retries twice, and each retry is safe to repeat. Read the error above the summary:

```bash
sudo k3s kubectl -n minecraft logs job/<the failed felis-reaper-… Job>
```

`awaiting_stop` that persists for days means something keeps starting the server, or a Job keeps holding its world. Further causes are listed in [Troubleshooting](/en/operations/troubleshooting#backup-failures).

## Database backups {#database-backups}

The control-plane database runs in k3s as the `felis-postgres` Deployment, with its data on the volume `felis-postgres-data`. It holds everything except the worlds: accounts, passkeys, Minecraft account links, server ownership, quotas, the audit log, and the index that maps each world archive to its owner. Losing the database leaves every world archive without an owner.

### When bundles are taken {#bundle-schedule}

- **Daily**: the CronJob `felis-db-backup` runs at 03:00 (host time zone) by default, labelled `daily`. The time and the number of bundles kept can be changed in the panel; see [Daily backup schedule](#daily-schedule). The installer runs it once before the installation ends.
- **Before every upgrade**: before a Helm upgrade, the database backup Job `felis-db-backup-pre-upgrade` runs once, labelled `pre-migrate`. When it fails, the upgrade stops and the database is left unchanged.
- **On demand**: choose **Back up now** on the **Control-plane database backup** card on **Maintenance & Backups → Backups** to take a bundle labelled `manual`. The following commands on the controller host take a bundle labelled `daily`:

  ```bash
  sudo k3s kubectl -n felis create job felis-db-backup-$(date +%s) --from=cronjob/felis-db-backup
  sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
  ```

### Bundle contents and retention {#bundle-contents}

Bundles are written to the volume `felis-backups` in the `felis` namespace. Each is named `felis-db-<UTC time>-<label>.tar`, with a `.sha256` file in `sha256sum` format beside it:

| Member | Contents |
| --- | --- |
| `MANIFEST.json` | The version, the database schema version, `pg_dump --version`, and the sha256 of each member. |
| `db.dump` | A `pg_dump --format=custom` export of the `felis` database. |
| `k8s/minecraftservers.json`, `k8s/felis-factor-key` | Only in bundles taken by the [off-site copy](#offsite) sync: the MinecraftServer resources and the TOTP key, used by a [rebuild](#rebuild). |

Each label is kept separately: 14 `daily` bundles by default (changeable in the [Daily backup schedule](#daily-schedule)), 10 `pre-migrate` bundles and 5 `pre-restore` bundles; `manual` bundles are all kept until they are deleted in the panel. Other bundles do not contain Kubernetes Secrets or MinecraftServer resources.

::: danger
A bundle contains the whole database, including accounts, sessions and audit records. Keep copies taken off the host safe.
:::

### Checking freshness {#verify-bundle}

The **Control-plane database backup** card on **Maintenance & Backups → Backups** shows the time, label, size and database schema version of the newest bundle. When the newest daily bundle is missing or older than 26 hours, the card turns red and the watchdog notifies the Owner. To see the recent runs of the scheduled task:

```bash
sudo k3s kubectl -n felis get cronjob felis-db-backup
sudo k3s kubectl -n felis get pods -l app.kubernetes.io/component=db-backup
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
```

When the database itself is unavailable, see [Troubleshooting](/en/operations/troubleshooting#database-unavailable).

### Managing bundles in the panel {#manage-bundles}

**Database backups on this host** on **Maintenance & Backups → Backups** lists every bundle in the volume `felis-backups`, with these actions for each:

| Action | Effect |
| --- | --- |
| **Verify** | Checks the checksum and `MANIFEST.json`, and lists the version, the database schema version and the members in the task log |
| **Restore** | Replaces the database contents with the bundle; see [Restoring the database](#restore-database) |
| **Delete** | Deletes the bundle and its checksum file; the newest bundle is the latest restore point and cannot be deleted |

Each action runs a one-off Job (`felis-db-<action>-<task ID>`) from the pod definition of the CronJob `felis-db-backup` and is recorded in the audit log (`platform.host.db-backup`, `platform.host.db-verify`, `platform.host.db-delete`, `platform.host.db-restore`). The Jobs are deleted 24 hours after they finish. An installation with the Helm value `cronjobs.dbBackup.enabled=false` or `backups.enabled=false` does not offer these actions.

### Daily backup schedule {#daily-schedule}

**Daily backup schedule** at the bottom of the **Database backups on this host** card sets the time of the daily backup and the number of `daily` bundles kept (1 to 365). After **Save schedule**:

- The time is written to the schedule of the CronJob `felis-db-backup`, in the host time zone, and applies from the next daily backup.
- The number is written to `backup_keep` under `[database]` in `felis.toml`. After the next daily backup, older `daily` bundles are pruned to the new number.
- The action is recorded in the audit log as `platform.host.host-settings`.

Once the time is set in the panel, upgrades and installer reruns keep it, and the Helm value `cronjobs.dbBackup.schedule` no longer applies; an uninstall followed by a reinstall returns to the value of that parameter.

### Copying off the host {#copy-off-host}

The volume `felis-backups` is under `/var/lib/rancher/k3s/storage/` on the host, in a directory whose name ends in `_felis_felis-backups`. To list and verify the bundles on the host:

```bash
dir="$(sudo sh -c 'ls -d /var/lib/rancher/k3s/storage/*_felis_felis-backups')"
sudo ls -l "$dir"
sudo sh -c "cd '$dir' && sha256sum -c felis-db-*.tar.sha256"
```

Then copy the `.tar` and `.sha256` files to another machine with `scp` or `rsync`. World backups can be downloaded one by one on the server pages. The [off-site copy](#offsite) copies them automatically and continuously.

## Restoring the database {#restore-database}

A database bundle is a custom-format `pg_dump` export, and a restore replaces every table with its contents. The world volumes and archives are not in the bundle and stay as they are; servers created after the bundle keep their world volumes but lose their owner records.

::: danger
Everything written to the database after the bundle is lost, including new accounts, ownership changes, sign-in sessions and audit records. The panel and the operator stop during the restore: game servers already running are unaffected, but nobody can sign in to the panel, and servers cannot be started or woken.
:::

### Restoring from the panel {#restore-from-panel}

1. Open **Maintenance & Backups → Backups**, find the bundle under **Database backups on this host**, and choose **Verify** first to confirm it is intact.
2. Choose **Restore** and type the bundle name to confirm.
3. The panel starts the Job `felis-db-restore-<task ID>`, which runs as the ServiceAccount `felis-db-restore` and in turn: verifies the bundle; scales felis-api and felis-operator to 0 and waits for their pods to exit; saves the current database as a bundle labelled `pre-restore` (shown as **Pre-restore snapshot** in the panel); replaces the database contents in a single transaction; and scales felis-api and felis-operator back to 1 replica. felis-api brings the database schema up to the current version as it starts.
4. The panel is unreachable while felis-api restarts. Once the page is reopened, the task shows its outcome and the Job's log. Users who signed in after the bundle was taken sign in again.

While other programs such as scheduled tasks are still connected to the database, the Job retries every 10 seconds; if they are still connected after 2 minutes, it changes nothing and reports a failure. When the replacement fails, the transaction is rolled back and the database keeps its contents from before the restore. Whether the restore succeeds or not, the Job scales felis-api and felis-operator back to 1 replica before it ends.

To undo a restore, restore the **Pre-restore snapshot** it created in the same way.

### When a restore does not finish {#restore-incomplete}

When the task fails, its log gives the reason. When felis-api or felis-operator does not come back, read the Job's log on the controller host and restore the replica count by hand:

```bash
sudo k3s kubectl -n felis logs job/felis-db-restore-<task ID>
sudo k3s kubectl -n felis scale deploy/felis-api deploy/felis-operator --replicas=1
```

The Job's ServiceAccount can only change the replica counts of felis-api and felis-operator and write the panel's task records; the admission policy `felis-api-jobs-felis` lets felis-api create only the database Jobs above, with fixed arguments.

## Off-site copy {#offsite}

The off-site copy encrypts the following data and copies it to an S3-compatible bucket:

| Data | Location in the bucket |
| --- | --- |
| World archives (manual backups, live backups, daily restore points, cleanup archives) | `worlds/` |
| Control-plane database bundles, and the **Off-site copy snapshot** taken before each copy | `db/` |
| The user images that servers use | `registry/` |
| Submission uploads (when the local uploads volume is used) | `uploads/` |

The CronJob `felis-offsite` in the `felis` namespace performs the copy. By default it runs at minute 17 of every hour and exits at once while no bucket is configured. The Helm value `cronjobs.offsite.schedule` sets the schedule; with `cronjobs.offsite.enabled=false`, the panel offers neither the off-site copy nor the rebuild.

Each copy first takes a database snapshot labelled `offsite`, then uploads the backups that are new on this host. World archives deleted or expired on this host are deleted from the bucket by the next copy; the bucket keeps the configured number of database bundles and deletes the oldest first.

### Configuring the bucket {#offsite-configure}

1. In the storage service, create a dedicated bucket and an access key that can reach only that bucket.
2. Open **Maintenance & Backups → Off-site copy** and choose **Configure** (**Change bucket** once a bucket is configured).
3. Fill in the fields:

   | Field | Description |
   | --- | --- |
   | Endpoint | The address of the storage service, for example `https://s3.example.com`. |
   | Bucket | The bucket created in step 1. |
   | Region | Required by some storage services. |
   | Key prefix | Optional. When several installations share a bucket, each uses its own prefix. |
   | Access key ID, Secret access key | The access key created in step 1. Leave both empty to keep the current credentials. |
   | Database backups kept in the bucket | 30 by default. |
   | Encryption key (optional) | Leave empty to generate a new key. When rebuilding or replacing a host, enter the original host's key; see [Encryption key](#offsite-key). |

4. Choose **Save and check**. The settings are written to `[offsite]` in `felis.toml`, and the access key and the encryption key to the Secret `felis-offsite`. The Job `felis-offsite-check-key-<task ID>` then confirms that the bucket is reachable and that the encryption key matches the objects already in it.

The task is recorded in the audit log as `platform.host.offsite-configure`. Once the bucket is configured, **Copy now** starts a copy at once instead of waiting for the next hour.

### Copy status {#offsite-status}

The **Off-site copy** card shows **Copying normally**, **Needs attention** or **Not configured**, with the times of the last successful copy and the last attempt; after a failure it shows the last error. The copy record and this installation's writer ID are kept in the ConfigMap `felis-offsite-status`.

When no copy has succeeded for more than 12 hours, the watchdog notifies the Owner. See [The off-site copy has stopped](/en/operations/troubleshooting#offsite-stopped).

**List bucket contents** writes to the task log the database bundles in the bucket, the number and total size of the world archives, and the versions of the user image index.

### Encryption key {#offsite-key}

Every object in the bucket is encrypted with this installation's encryption key, and the storage service holds only ciphertext. Without the key none of the copies can be read, so right after the first configuration choose **Show key** or **Copy key** under **Encryption key** on the card and keep the key somewhere other than the host. Every read of the key is recorded in the audit log as `platform.host.offsite-key`.

The bucket records the identifier of the key its objects are sealed with (the object `felis-key-id`). When this installation's key differs, the copy neither writes nor deletes any object, the card reports that the bucket's objects are sealed with a different key, and the watchdog notifies the Owner. Resolve it in either way:

- Choose **Change bucket**, enter the original key under **Encryption key**, leave the access keys empty, and choose **Save and check**.
- Point the off-site copy at an empty bucket, or at an unused key prefix.

Once this installation has completed a copy with its current key, **Save and check** refuses a different key, so that the copies already in the bucket stay readable. **Check key** confirms at any time that this installation's key can read the objects in the bucket.

### Writer host and take-over {#take-over}

Only one installation writes a bucket at a time; the object `felis-writer` in the bucket records the current writer's ID and host name. An installation [rebuilt](#rebuild) from the bucket stands by: it can read the copies, but it neither writes nor deletes any object, so a rehearsal host cannot prune the production backups.

Once the new installation permanently replaces the original host, choose **Take over the bucket** on the **Off-site copy** card. This installation becomes the writer and starts a copy at once; at its next copy the original host reports that the bucket has been taken over and copies nothing from then on.

If a rehearsal host took the bucket over by mistake, choose **Take over the bucket** again on the original host to take it back. The take-over is recorded in the audit log as `platform.host.offsite-take-over`.

### Turning off the off-site copy {#offsite-disable}

**Turn off** removes `[offsite]` from `felis.toml`, and the hourly copy stops. The copies already in the bucket stay as they are, and the encryption key remains in the Secret `felis-offsite`, so those copies can still be read later.

## Rebuilding from the off-site copy {#rebuild}

After the original host is damaged or lost, a new host can restore the database, user images, submission uploads, servers and worlds from the off-site copy.

::: warning
The rebuild replaces the new installation's database with the one in the off-site copy. The accounts created on the new installation are replaced with it; after the rebuild, sign in with an account of the original installation.
:::

### Rebuild steps {#rebuild-steps}

1. Install Felis on the new host as described in [Install](/en/guide/deployment#install) and complete the [Web setup](/en/guide/deployment#setup-wizard).
2. Under **Maintenance & Backups → Off-site copy**, configure the original installation's bucket, key prefix and access key, and enter the original installation's key under **Encryption key**.
3. On the **Rebuild from the off-site copy** card, set the options as needed:

   | Option | Description |
   | --- | --- |
   | Database backup (optional) | Leave empty to use the newest database bundle in the bucket. **List bucket contents** shows the available bundles. |
   | Take over the bucket afterwards | Turn it on when the new installation permanently replaces the original host; turn it off for a rehearsal, so the original host keeps writing the bucket. |
   | Overwrite existing servers | Required when this installation already holds servers; their data is replaced. |

4. Choose **Start rebuild** and enter `REBUILD` to confirm.

The panel starts the Job `felis-offsite-rebuild-<task ID>`, which runs as the ServiceAccount `felis-offsite-restore` and in turn:

1. Fetches the database bundle from the bucket.
2. Pushes the user images back into the registry and, when the local uploads volume is used, puts the submission uploads back on it.
3. Scales felis-api and felis-operator to 0, replaces the database with the bundle, writes the original installation's TOTP key from the bundle into the Secret `felis-factor-key`, and scales them back to 1 replica; felis-api brings the database schema up to the current version as it starts and creates the login space and the lobby.
4. Recreates the user servers recorded in the bundle, all stopped.
5. Fetches the world archives and restores each server to its newest backup.
6. With **Take over the bucket afterwards** on, makes this installation the bucket's writer.

The panel is unavailable while the database is restored. Reopen the page and sign in with an account of the original installation; the task then shows the outcome and the Job's log. The rebuild keeps its progress on the volume `felis-backups`: when the task fails, fix the cause shown in the log and choose **Start rebuild** again, and the steps already done are skipped. Servers whose worlds could not be restored are listed in the task log and are retried by the next rebuild.

Choosing **Start rebuild** after a finished rebuild runs a new one from the beginning; with only **Take over the bucket afterwards** on, it performs the takeover alone. Once the database has been restored, an unfinished rebuild stays on its bundle; to use another bundle, turn on **Overwrite existing servers**, which starts the rebuild over.

### Checks after a rebuild {#rebuild-checks}

- **Domain**: the new installation answers at its own address. To keep the original domain, point it at the new host and change it as described in [Changing the root domain](/en/operations/access#change-domain). Once the address changes, passkeys registered on the old address stop working; users sign in with an email code and add a new passkey.
- **TOTP codes**: when the task log reports that the bundle holds no TOTP key, the authenticator apps enrolled on the original installation no longer work. The affected users sign in with a passkey or an email code and enroll the app again on the **Account** page; an Owner with no other sign-in method runs `sudo felis setup-link -new-link` on the host and enrolls again through the new setup link.
- **Cloudflare Tunnel**: if the original host served the panel through a tunnel, reconnect it as described in [Connecting the tunnel from the panel](/en/operations/access#cloudflare-panel).
- **Bucket take-over**: if **Take over the bucket afterwards** was off and the new installation permanently replaces the original host, choose **Take over the bucket** on the **Off-site copy** card; see [Writer host and take-over](#take-over).
- **Starting servers**: the servers come back stopped; start them once their worlds are confirmed complete.
