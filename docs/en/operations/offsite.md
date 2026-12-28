---
title: Off-site copies and moving hosts
description: Encrypt backups and copy them to an S3 bucket automatically, recover all data after the host is damaged, or move the platform to a new host.
searchWords:
  move-host: migrate migration new server new machine
---

# Off-site copies and moving hosts {#offsite}

By default, the backups of the platform are stored on the same disk as the original data. The off-site copy encrypts the backups every hour and copies them to an S3-compatible bucket. If the host is damaged, lost or has to be replaced, accounts, servers and worlds can be restored on a new host.

## Configuring the bucket {#offsite-configure}

The bucket can come from any object storage service that is compatible with S3 (V4 signatures), for example AWS S3, Cloudflare R2, Backblaze B2 or a self-hosted MinIO. It should be located outside the Felis host and be used only for Felis.

For Tencent Cloud COS, enter `https://cos.<region code>.myqcloud.com` under **Endpoint**, without the bucket name. Under **Bucket**, enter the full bucket name including the APPID, for example `felis-1250000000`. Under **Region**, enter the region code, for example `ap-guangzhou`.

1. At the object storage service, create a bucket and an access key that is limited to this bucket. The key needs permission to read, write and delete.
2. Open **Maintenance & Backups → Off-site copy** and select **Configure**.
3. Fill in the fields:

   | Field | Description | Cloudflare R2 example |
   | --- | --- | --- |
   | Endpoint | The S3 address of the storage service | `https://<account ID>.r2.cloudflarestorage.com` |
   | Bucket | The name of the bucket | `felis-backup` |
   | Region | Needed only if the storage service requires it | `auto` |
   | Key prefix | Optional. If several Felis installations share a bucket, use a different prefix for each | Empty |
   | Access key ID, Secret access key | The access key created in step 1 | Access Key ID and Secret Access Key of the R2 API token |
   | Database backups of each kind kept in the bucket | 30 by default. Each [kind](/en/operations/backup#bundle-contents), such as daily and manual, is counted separately | 30 |
   | Encryption key (optional) | Leave empty the first time; Felis then creates one | Empty |

4. Select **Save and check**. Felis checks that the bucket can be reached and that the encryption key matches the copies already in it, then writes and deletes a test object. The configuration is saved only when every check passes. If a check fails, the previous configuration stays in place and the reason is shown in the task log.
5. Select **Show key** or **Copy key**, and store the encryption key outside the host, for example in a password manager.
6. Select **Copy now** and wait until the state changes from **Copying** to **Copying normally**.

::: danger The encryption key must be kept
Without the encryption key, the copies in the bucket cannot be read or restored.
:::

### What is copied {#offsite-content}

| Content | Copied |
| --- | --- |
| All backups of worlds | Yes |
| Platform database, including server definitions and TOTP keys | Yes |
| Custom images used by servers, modpacks uploaded by users | Yes |
| Worlds without a backup, and changes made since the latest backup | No |
| Domain, access method, tunnel token and custom certificate | No; they must be set again after a rebuild |

The bucket receives a new database backup at least once a day, even if the daily database backup on the host is turned off.

World backups that are deleted or expire on the host are deleted from the bucket at the next copy. The newest database backups of each kind are kept. An older one beyond that number is deleted only after newer ones have been written to the bucket.

The checksums of world backups are checked while they are copied. If a file on the host does not match its checksum, the backup is marked **Corrupt**, is not copied again and cannot be restored. An intact copy in the bucket is left unchanged.

## Checking the state {#offsite-status}

The **Off-site copy** card shows the time of the last successful copy and any error:

| State | Meaning |
| --- | --- |
| Not configured | No bucket has been set |
| Waiting for the first copy | Nothing has been copied to the current bucket yet |
| Copying | A copy is running |
| Copying normally | The last copy succeeded |
| Needs attention | The copy failed or has stopped. The card shows the reason; see [The off-site copy has stopped](/en/operations/troubleshooting#offsite-stopped) |

The copy runs automatically at minute 17 of every hour. If the previous copy is still running, the new one ends immediately. A copy has no overall time limit; the first copy of large worlds can take several hours. **Last successful copy** shows the time at which the copy ended. An alert e-mail is sent to the Owner if no copy has succeeded for more than 12 hours, or if the first copy has not been completed 12 hours after the configuration.

## Rebuilding from the off-site copy {#rebuild}

If the original host can no longer be used, restore the platform on a new host as described below. The access data of the original bucket and the encryption key are required.

### Rebuild steps {#rebuild-steps}

1. [Install Felis](/en/guide/deployment#install) on the new host and complete the setup. The version must be the same as on the original host, or newer.
2. Open **Maintenance & Backups → Off-site copy** and select **Configure**. Enter the original bucket, key prefix and access key, and enter the **encryption key of the original host** under **Encryption key (optional)**.
3. Under **Rebuild from the off-site copy**, set:

   | Option | Setting |
   | --- | --- |
   | Database backup (optional) | Leave it empty to use the newest backup |
   | Take over the bucket afterwards | On. The new host writes to the bucket from then on |
   | Overwrite existing servers | Keep this off if there are no servers on the new host |

4. Select **Start rebuild** and enter `REBUILD` to confirm.
5. The panel is unavailable while the database is restored. When it is back, sign in with an **account of the original host** and follow the progress in the task. The account created during the setup has been replaced.
6. Complete the remaining settings as described in [After the rebuild](#rebuild-checks).

A rebuild cannot start while an off-site copy is running. The message contains the name of the job and the command that ends it. Before it restores the worlds, the task waits up to 10 minutes for all restored servers to stop.

All worlds are first restored on a controller. If there are several hosts and the worlds are larger than the disk of the controller, complete one rebuild, [migrate](/en/guide/distributed#migrate-server) the restored servers to worker nodes, and select **Start rebuild** again to restore the remaining servers. If a server cannot be restored, restore an older backup on its page after the task has ended. When **Start rebuild** is selected again to finish an incomplete rebuild, the world of that server is left unchanged.

If [custom container images](/en/guide/images) are turned on, copying the build tools starts automatically after the rebuild, even if some copies were missing. Images cannot be built until it has finished.

### If the rebuild did not finish {#rebuild-incomplete}

Solve the cause shown in the log and select **Start rebuild** again. Steps that have already been completed are not repeated, and only the servers that could not be restored are retried. If the pod of the rebuild is lost, the task continues automatically in a new pod. A single rebuild run lasts at most 12 hours and then ends as failed; select **Start rebuild** again to continue. World archives that have already been fetched are not downloaded again.

Servers that were played on, changed or given to another owner after the previous run ended keep their current world, and the log of the task lists them. To replace such a world with the backup, restore the backup on the page of the server.

| Case | What to do |
| --- | --- |
| It failed before the database was restored | Start it again. Each start uses the newest database backup in the bucket |
| It failed after the database was restored, and the bucket now holds a newer database backup | Enter the name of the backup given in the log under **Database backup (optional)** to continue from it, or turn on **Overwrite existing servers** to start over from the newest backup |
| The newest database backup contains no server definitions | Select **List bucket contents** on the **Off-site copy** card and enter a backup that contains them. If the name of the backup itself is entered, only the database is restored; create each server again under its old name, then restore its world backup |
| Some copies in the bucket are missing or damaged | Everything else is restored, the task ends as failed, and the log lists the missing copies. World backups without a copy in the bucket are only listed in the log and do not change the result of the task. To fetch them again, enter the name of the backup given in the log under **Database backup (optional)** and start the rebuild again |
| The panel does not open for several minutes after an interrupted rebuild | Run the command below on the host, then start the rebuild again once the panel is back |

```bash
sudo k3s kubectl -n felis scale deploy/felis-api deploy/felis-operator --replicas=1
```

### After the rebuild {#rebuild-checks}

1. **Sign-in**: if the previous sign-in method does not work, see [Sign-in after a rebuild](#rebuild-sign-in) below.
2. **DNS**: point the domain to the public IP address of the new host.
3. **Domain and access method**: set the root domain and the access method again under **Platform settings → Access and security**; see [Domains and HTTPS](/en/operations/access). For Cloudflare Tunnel, enter the token again. Install a custom certificate again.
4. **Start the servers**: all restored servers are stopped. Check that their worlds are complete and start them one by one. Servers that could not be restored are listed in the task log.
5. **Lobby and login space**: both are the servers created by the installation on the new host, and the lobby is started or stopped as the restored setting says. Files and settings that were changed on the original host are not restored automatically. If there is a backup, restore it under **Map backups & restore**; see [Maps, plugins and files](/en/guide/player-entry#space-content). Otherwise set them up again.

### Sign-in after a rebuild {#rebuild-sign-in}

| Previous sign-in method | After the rebuild |
| --- | --- |
| TOTP authenticator, password of the Owner | Still works |
| Passkey | Works only after the original panel hostname has been set again |
| E-mail code | Works if the e-mail address is verified and the mail service is configured, except for the Owner and admins with a passkey for the current domain |

If the Owner has no usable sign-in method, run `sudo felis break-glass` on the new host; see [Recovering Owner access](/en/operations/owner-recovery). If the task log states that the backup contains no TOTP key, the previous authenticator does not work either; use the same method.

## Moving to another host {#move-host}

If the original host still works, the platform can be moved as follows. Accounts, servers and worlds are kept. The servers are stopped during the move. How long it takes depends on the size of the worlds and the speed of the network. With only a few servers and no bucket, see [Moving without a bucket](#move-without-bucket).

1. **Prepare the sign-in methods**: on the original host, set up TOTP and a password for the Owner on the **Account** page, and make sure that the encryption key of the off-site copy has been saved. If there is no off-site copy yet, [configure the bucket](#offsite-configure) first.
2. **Stop and back up all worlds**: open **Maintenance & Backups → Backups → Back up worlds now**, select **All user servers**, turn on **Stop running servers first**, and select **Start backup**. Keep the servers stopped afterwards. If the lobby or the login space has been changed, also back up each of them under **Map backups & restore**; see [Maps, plugins and files](/en/guide/player-entry#space-content). Stop the login space before backing it up.
3. **Copy**: open **Off-site copy**, select **Copy now**, and wait until the time of **Last successful copy** is later than the end of the backup.
4. **Rebuild on the new host**: follow the [rebuild steps](#rebuild-steps) with **Take over the bucket afterwards** turned on.
5. **Switch over**: point the DNS records to the new host, and set the domain and the access method as described in [After the rebuild](#rebuild-checks).
6. **Shut down the original host after checking**: start the servers, join the game, and make sure that worlds and accounts are correct. Then shut down the original host.

Without a domain, the IP address of the new host is the new server address and must be announced to the players.

### Moving without a bucket {#move-without-bucket}

With only a few servers, the worlds can be moved one by one. Accounts, collaborators, scheduled tasks, and the server and platform settings made in the panel are not moved and must be set up again on the new host.

1. On the original host, stop the server, select **Export world** on its **Backups** tab, and wait until the download has finished.
2. On the new host, [install Felis](/en/guide/deployment#install) and create a server with the same software and game version, with **Start after creation** cleared.
3. Put the world into the new server as described in [Restoring from a downloaded backup](/en/guide/server-backups#restore-download). For the maximum size of an uploaded file, see [Limits](/en/guide/files#limits) of the file manager.
4. Start the server, join the game and make sure that the world is correct.
5. Point the DNS records to the new host or, without a domain, announce its IP address to the players. Then shut down the original host.

## Rehearsing a rebuild {#rehearsal}

Regular rehearsals on another host are recommended. They show that the copies can be restored, without affecting the running platform:

1. Install Felis on a separate host and complete the setup. Do not use the domain or the tunnel token of the original platform.
2. Follow the [rebuild steps](#rebuild-steps), but turn **Take over the bucket afterwards** **off**. The rehearsal host is then on standby. It only reads the copies, and does not add or delete any.
3. Sign in with TOTP or the password of the Owner from the original platform, start a server and check its world.
4. Shut down and delete the rehearsal host afterwards. The restored database contains the mail settings of the original platform, so a host that keeps running may send duplicate alerts.

If the rehearsal host has taken over the bucket by mistake, select **Take over the bucket** under **Off-site copy** on the original host.

## Reference {#offsite-reference}

### Encryption key {#offsite-key}

Everything is encrypted on the host before it is uploaded, and the storage service cannot read it. Showing or copying the key is recorded in the audit log.

If the card shows "The bucket's objects are sealed with a different key than this host's", copying stops and the bucket is not changed. Choose one of these methods:

- Select **Change bucket**, enter the original key as the encryption key, leave the access key empty to keep it, and select **Save and check**.
- Use an empty bucket, or a key prefix that has not been used yet.

**Check key** tests whether the key of this host can read the content of the bucket.

If a change of the bucket or its credentials is interrupted, the platform returns to the previous credentials within a minute.

### Changing the bucket {#change-bucket}

After the endpoint, the bucket or the key prefix has been changed, all world backups of this host are copied again to the new location. The copies at the previous location are kept.

These three fields cannot be changed while a copy is running. Wait until the copy has ended and save again. If the copy does not end, run the command shown in the task log on the host to end it, then save again.

### The host that writes to the bucket {#take-over}

Only one host at a time writes to a bucket or key prefix. A rebuilt host is on standby by default, so that a rehearsal host cannot delete the backups of the production platform. After **Take over the bucket** has been selected, this host becomes the writer and starts copying immediately. At its next copy, the original host shows that the bucket has been taken over and stops writing. While a copy is running on the original host, it checks before each step and at least every 15 minutes, and stops once the bucket has been taken over.

### Turning off the off-site copy {#offsite-disable}

Select **Turn off** to stop copying. The copies in the bucket and the encryption key on the host are kept.

### Rebuilding again {#rebuild-again}

Selecting **Start rebuild** after a completed rebuild starts a new rebuild from the beginning. To switch to another database backup after the database has been restored, turn on **Overwrite existing servers**. If the only change is that **Take over the bucket afterwards** is turned on, only the takeover is carried out.

Each world is restored from the newest world backup recorded in the selected database backup. World backups made on this host before that for the same servers stay in the backup list without an owner, and the platform Owner can restore them manually.

If a server has a different owner in the selected database backup than it currently has on this host, the rebuild deletes the world the server has on this host and then restores the world backup recorded in the selected database backup. A server without a world backup starts with an empty world.
