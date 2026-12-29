---
title: Storage and disks
description: Free disk space, enlarge the disk, move the data to a separate disk, and change where uploads are stored.
searchWords:
  storage: hard drive disk space
  disk-full: hard drive full
---

# Storage and disks {#storage}

All data of Felis is stored under `/var/lib/rancher/k3s` on the host, by default on the same disk as the system. The disk usage of a single server is limited by its [disk quota](/en/guide/server-resources#disk-quota). Files that a server writes outside its root folder, for example in `/tmp`, do not count towards the quota. They are limited to 5 GiB per server, and the system ends a server that exceeds this limit.

With [controller high availability](/en/guide/distributed#controller-ha), the database, the backups, the image registry, the download cache and the uploads are stored under `/var/lib/longhorn` on every controller. Worlds are still stored under `/var/lib/rancher/k3s/storage`.

## Checking disk usage {#disk-usage}

Run this on the host:

```bash
df -h /var/lib/rancher/k3s
df -i /var/lib/rancher/k3s
sudo sh -c 'du -sh /var/lib/rancher/k3s/storage/*' | sort -h | tail
```

The first command shows the free space. The second one shows the free inodes: each file uses one, and once none is left, no file can be created even if there is free space. The third one lists the largest directories. The name of a directory contains its purpose. For example, `pvc-<ID>_minecraft_felis-backups` holds the world backups.

The free space is also shown under **Platform status** on the dashboard and under **Maintenance & Backups → Status**. The usage bars under **Status** turn yellow above 85% used and red above 90% used.

## Freeing disk space {#free-space}

::: danger Do not delete files in the storage directory directly
`/var/lib/rancher/k3s/storage` holds all worlds, backups and the database. Deleting its directories causes permanent data loss. Use the methods below.
:::

Choose a method by how quickly it takes effect:

| Method | Where | Takes effect |
| --- | --- | --- |
| Delete container images that are no longer used | Run `sudo k3s crictl rmi --prune` on the host | Immediately |
| Delete surplus database backups | **Maintenance & Backups → Backups → Database backups on this host → Delete** | Immediately |
| Delete world backups | The **Backups** tab of the server, or the **Archives** page | Within 15 minutes |
| Keep fewer backups per server | **Platform settings → Notifications and retention → Backup and audit retention** | When each server creates its next backup of the same kind; for automatic backups also while the backup store is full |
| Keep fewer daily database backups | **Database backups on this host → Daily backup schedule** | After the next daily backup |
| Enlarge the disk | [Enlarging the disk](#grow-disk) | When it has been enlarged |

- A shorter number of days applies only to backups created afterwards. Setting a backup store cap does not free space immediately either; for what happens at the cap, see [Backup store cap](/en/operations/backup#retention).
- When a server is deleted, its world is archived first, which needs additional space. If space is short, use another method first.
- After an upgrade to a new major version of PostgreSQL, the old data directory is kept. To delete it, see [PostgreSQL major versions](/en/operations/upgrade#postgresql-major).
- After the [data has been moved](#move-data) and the platform has run without problems for a day, `/var/lib/rancher/k3s.old` can be deleted.

## Recovering from a full disk {#disk-full}

When the disk is full, the panel and sign-in may be unavailable, and servers may stop. To recover:

1. Free space as described in [Freeing disk space](#free-space). If the panel does not open, first run `sudo k3s crictl rmi --prune` on the host. If that is not enough, [enlarge the disk](#grow-disk).
2. Wait about 5 minutes. Once the disk pressure is over, the components start again automatically.
3. Run `sudo felis status` and make sure that all components are ready.
4. Start the stopped servers again in the panel.
5. Make sure that the latest database backup is intact; see [Checking that backups work](/en/operations/backup#verify-bundle).

### Effects of a full disk {#disk-full-effects}

| Free space | Effect |
| --- | --- |
| Below 15% | The watchdog sends a warning e-mail after 15 minutes; k3s starts to delete unused images |
| Below 10% | The watchdog sends a critical alert after 5 minutes; worlds cannot be backed up, modpacks cannot be uploaded, and restores that need more space are refused |
| Below 5% | The system may stop running programs to protect the host, game servers first and the components of the platform last |

When less than 15% or 10% of the inodes are free, the watchdog sends the warning or the critical alert after the same waiting times. Existing worlds and backups are not deleted because of a full disk. When the data is on a separate disk, only the free space of that disk limits world backups and modpack uploads.

### If images are not restored automatically {#disk-full-images}

When the disk is full, the system may delete unused images and download them again later. If a component keeps showing `ImagePullBackOff`:

1. Make sure that the host can reach the internet; see [Ports and firewall](/en/guide/requirements#network).
2. Run the [install command](/en/operations/upgrade#update) again to repair the address settings of the image registry.
3. If servers cannot start because the Java runtime is missing, run `sudo felis mirror-build-tools`.

If this does not help, see [Image registry errors](/en/operations/troubleshooting#registry-errors).

## Enlarging the disk {#grow-disk}

The disk can be enlarged while servers are running.

::: danger Back up first, and check the device names
A wrong disk or partition number can destroy all data.
:::

1. [Back up all worlds](/en/operations/backup#backup-now), and create a snapshot of the host if the cloud provider offers this.
2. Enlarge the disk in the console of the cloud provider.
3. Install the partition tool:

   ::: code-group

   ```bash [Rocky, CentOS, RHEL, Fedora]
   sudo dnf install cloud-utils-growpart
   ```

   ```bash [Ubuntu, Debian]
   sudo apt install cloud-guest-utils
   ```

   :::

4. List the disks, partitions and file systems, and note the partition mounted at `/` and its type in the `FSTYPE` column. A partition shown as `LVM2_member` uses LVM; in this case, also note the name of the logical volume below it that is mounted at `/`:

   ```bash
   lsblk -f
   ```

5. Enlarge the partition. The following example uses partition 3 of `/dev/vda`. There is a space between the disk name and the partition number:

   ```bash
   sudo growpart /dev/vda 3
   ```

6. Run the commands for the type shown in step 4:

   ::: code-group

   ```bash [LVM]
   sudo pvresize /dev/vda3
   sudo lvextend -r -l +100%FREE /dev/mapper/<logical volume name>
   ```

   ```bash [XFS (without LVM)]
   sudo xfs_growfs /
   ```

   ```bash [ext4 (without LVM)]
   sudo resize2fs /dev/vda3
   ```

   ```bash [btrfs]
   sudo btrfs filesystem resize max /
   ```

   :::

   The installers of Rocky Linux, CentOS and RHEL use LVM by default, system images of cloud providers usually use XFS or ext4, and Fedora uses btrfs by default.

7. Run `df -h /` and make sure that the size has increased.

## Moving the data to a separate disk {#move-data}

With the data on a separate disk, growing worlds cannot fill the system disk. The panel and all servers are stopped during the move, for about as long as it takes to copy the data.

::: warning Caution
These steps require experience with disk management on Linux. [Back up all worlds](/en/operations/backup#backup-now) before starting.
:::

1. Attach the new disk, and use `lsblk` to check its name and make sure that it is empty. Install the required tools:

   ::: code-group

   ```bash [Rocky, CentOS, RHEL, Fedora]
   sudo dnf install xfsprogs rsync
   ```

   ```bash [Ubuntu, Debian]
   sudo apt install xfsprogs rsync
   ```

   :::

   Create a file system. The following example uses `/dev/vdb`:

   ```bash
   sudo mkfs.xfs /dev/vdb
   U=$(sudo blkid -s UUID -o value /dev/vdb)
   ```

2. Stop all servers in the panel, then suspend the alerts:

   ```bash
   sudo k3s kubectl -n felis patch cronjob felis-watchdog -p '{"spec":{"suspend":true}}'
   ```

   If an [external heartbeat](/en/operations/monitoring#heartbeat) is set, also pause the check at the monitoring service.

3. Stop k3s and copy the data. Use the same terminal, so that the variable `U` from step 1 is still set:

   ```bash
   sudo systemctl stop k3s
   sudo /usr/local/bin/k3s-killall.sh
   sudo mkdir -p /mnt/felis-data
   sudo mount UUID=$U /mnt/felis-data
   sudo rsync -aHAX --numeric-ids /var/lib/rancher/k3s/ /mnt/felis-data/
   sudo umount /mnt/felis-data
   ```

   If SELinux is enabled, do not run `restorecon` on the copy. Otherwise k3s cannot start containers.

4. Mount the new disk at the original path, and make k3s start only after the disk has been mounted:

   ```bash
   sudo mv /var/lib/rancher/k3s /var/lib/rancher/k3s.old
   sudo mkdir /var/lib/rancher/k3s
   echo "UUID=$U /var/lib/rancher/k3s xfs defaults,nofail 0 0" | sudo tee -a /etc/fstab
   sudo mkdir -p /etc/systemd/system/k3s.service.d
   printf '[Unit]\nRequiresMountsFor=/var/lib/rancher/k3s\n' | sudo tee /etc/systemd/system/k3s.service.d/data-disk.conf
   sudo systemctl daemon-reload
   sudo mount /var/lib/rancher/k3s
   sudo systemctl start k3s
   ```

5. Make sure that the mount point is on the new disk and that all components are ready:

   ```bash
   findmnt /var/lib/rancher/k3s
   sudo felis status
   ```

6. Resume the alerts, then start the servers in the panel:

   ```bash
   sudo k3s kubectl -n felis patch cronjob felis-watchdog -p '{"spec":{"suspend":false}}'
   ```

7. After running without problems for a day, delete the old data:

   ```bash
   sudo rm -rf /var/lib/rancher/k3s.old
   ```

If the disk is not mounted, k3s refuses to start with `A dependency job for k3s.service failed`, so that it does not create a new, empty cluster. Repair the disk and run `sudo systemctl start k3s`.

## Upload storage {#upload-storage}

When [custom container images](/en/guide/platform-settings#runtime-mode) are turned on, modpacks submitted by users are kept in the upload storage, which is the local disk by default. Approved submissions are kept permanently, so that they can be built again. Rejected ones are deleted after 7 days.

### Changing the upload storage {#change-upload-storage}

::: warning Caution
The panel restarts briefly after the change. Existing uploads stay where they are and are not moved automatically. The storage therefore cannot be changed while a modpack is waiting for review or being built. Review the submissions first, and wait for the builds to end or cancel them.
:::

1. Open **Platform settings → Access and security** and find **Upload storage**.
2. Under **Storage location**, choose **S3-compatible bucket**.
3. Fill in **Endpoint**, **Bucket**, **Region** (if the provider requires it), **Access key ID** and **Secret access key**. For the values used with Tencent Cloud COS, see [Configuring the bucket](/en/operations/offsite#offsite-configure).
4. Select **Apply storage** and confirm.

Felis first writes and deletes a test object in the bucket. If this check fails, the previous setting is kept. The access key needs permission to read, write and delete in the bucket, and to list and abort multipart uploads. Without the latter, interrupted uploads leave unfinished parts in the bucket. As an alternative, a lifecycle rule of the bucket can abort incomplete multipart uploads automatically.

### Bucket credentials {#upload-credentials}

The access key is not contained in database backups. To replace the key, enter it again under **Upload storage**.

### Upload limits {#upload-limits}

| Limit | Value | Error code when exceeded |
| --- | --- | --- |
| Size of one modpack | 1 GiB | Refused by the panel before the upload |
| Total uploads per user | 2 GiB | `submission_quota_exceeded` |
| Total uploads of all users | 4 GiB | `uploads_full` |
| Free space on the local disk | At least 10% | `uploads_full` |

The limits for one modpack and for all users can be changed in [felis.toml](/en/reference/configuration#felis-toml). An interrupted upload can be resumed. If it is not resumed within 24 hours, the uploaded part is deleted.

## Reference {#storage-reference}

### Where data is stored {#disk-layout}

| Content | Location | Size |
| --- | --- | --- |
| Worlds | Under `/var/lib/rancher/k3s/storage`, one directory per server | Grows with the world |
| World backups | `*_minecraft_felis-backups` | Each about the compressed size of the server files |
| Database | `*_felis_felis-postgres-data` | Tens of MB |
| Database backups | `*_felis_felis-backups` | A few MB each |
| Image registry | `*_felis_felis-registry-data` | Grows with the Java versions used by servers and with custom images |
| Download cache for server software | `*_felis_felis-artifacts` | Up to about 9 GB by default; the least recently used files are deleted automatically. For the limit, see [Volume sizes](#volume-sizes) |
| Uploads | `*_felis_felis-uploads` | Up to the [upload limits](#upload-limits) |
| Container images | `/var/lib/rancher/k3s/agent/containerd` | A few GB |

Provide at least 40 GB on the host, and 60 GB or more for many servers or custom images.

### Volume sizes {#volume-sizes}

The volume sizes in the Helm values are only requests. The default storage does not enforce them, and all volumes share the free space of the same file system:

| Volume | Helm value | Default |
| --- | --- | --- |
| `felis-postgres-data` | `postgres.storageSize` | 10Gi |
| `felis-registry-data` | `registry.storageSize` | 20Gi |
| `felis-uploads` | `uploads.storageSize` | 5Gi |
| `felis-artifacts` | `artifacts.storageGi` | 10 (a number without a unit, in GiB) |
| Both `felis-backups` | `backups.storageSize` | 20Gi each |
| `felis-watchdog` | Fixed | 64Mi |

Volume sizes take effect at the first installation. With the default storage, changing a size later makes the upgrade fail. The data and the running platform are not affected; restore the old value and upgrade again. With [controller high availability](/en/guide/distributed#controller-ha), sizes can be increased.

The space that the download cache may use is set with `artifacts.cacheGi` (a number without a unit, in GiB). By default it is the same as `artifacts.storageGi`, and it can be changed at any time. When 90% of it is used, the least recently used files are deleted automatically.

### Automatic cleanup {#disk-monitoring}

- **World backups** are deleted according to the [retention settings](/en/guide/platform-settings#retention).
- **Database backups**: a fixed number of each kind is kept; see [Content and retention](/en/operations/backup#bundle-contents). Backups created manually are not deleted automatically.
- **Image registry**: unused images are removed every 6 hours, and their space is released every 24 hours. Images that were pushed within the last 24 hours, are on the whitelist or are used by a server are kept.
- **Container images**: when more than 85% of the disk is used, k3s deletes unused images automatically.

The watchdog continuously checks the system disk and the disk that holds the k3s data directory; see [What the watchdog checks](/en/operations/monitoring#watchdog).
