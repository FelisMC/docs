---
title: Storage and disks
description: Where Felis keeps its data, how to grow the disk or move the data to its own disk, where uploads are stored, and how to recover from a full disk.
---

# Storage and disks {#storage}

This page is for the host operator. It describes what Felis writes to disk and what grows over time, how to enlarge the disk or move the data to a disk of its own, where submission uploads are stored, and how to recover when a disk fills up.

## Disk layout {#disk-layout}

### What is stored where {#disk-usage}

All Felis data is kept as k3s volumes under `/var/lib/rancher/k3s`:

| What | Where | Size |
| --- | --- | --- |
| Worlds | one volume per server under `/var/lib/rancher/k3s/storage` | what each world grows to |
| World archives | the `felis-backups` volume in the `minecraft` namespace | about one compressed data volume per backup kept |
| Control-plane database | the `felis-postgres-data` volume | tens of MB; the audit log is most of it |
| Database bundles | the `felis-backups` volume in the `felis` namespace | a few MB each; 14 daily and 10 pre-upgrade bundles kept by default |
| In-cluster registry | the `felis-registry-data` volume | grows with server runtime images and custom builds |
| Submission uploads | the `felis-uploads` volume, when uploads are stored on the host | up to the upload limits ([Upload storage](#upload-storage)) |
| Watchdog state | the `felis-watchdog` volume | under 1 MB |
| k3s's container images | `/var/lib/rancher/k3s/agent/containerd` | several GB; grows with the game images in use |

A world backup archives the server's whole data volume, including libraries and cache, so a stock Paper server's archive is about 170 MB before its world grows ([What a backup contains](/en/operations/backup#backup-contents)).

### Volume sizes {#volume-sizes}

Each volume requests a size from a Helm value on the first installation; see [Helm values](/en/reference/configuration#helm-values) for how to change them:

| Volume | Helm value | Default request |
| --- | --- | --- |
| `felis-postgres-data` | `postgres.storageSize` | 10Gi |
| `felis-registry-data` | `registry.storageSize` | 20Gi |
| `felis-uploads` | `uploads.storageSize` | 5Gi |
| Both `felis-backups` volumes | `backups.storageSize` (each volume requests it) | 20Gi |
| `felis-watchdog` | Fixed | 64Mi |

On k3s's local-path storage the requested size is not enforced: each volume is a directory on the node's disk and can grow beyond it. Every volume therefore shares the filesystem that holds `/var/lib/rancher/k3s`. A claim that already exists keeps its size when the value changes.

What bounds growth:

- **World archives**: the backup retention and the optional backup store cap ([Retention](/en/operations/backup#retention)). A backup Job refuses to write an archive that would leave less than 10% of the archive filesystem free.
- **Database bundles**: a fixed number per label ([Bundle contents and retention](/en/operations/backup#bundle-contents)).
- **Registry**: every 6 hours felis-api deletes the image manifests nothing uses. Images pushed in the last 24 hours, whitelisted images, images servers pin and the 5 newest tagged builds of each platform repository are kept. The `gc` container in the registry pod reclaims the image layers no manifest references any longer every 24 hours, which frees their space; a pod that starts 24 hours or more after the last run reclaims them at once. While it runs the registry is read-only: pushes are refused for the moment and pulls are unaffected. Its log is `sudo k3s kubectl -n felis logs deploy/registry -c gc`.

Give the host at least **40 GB**, and 60 GB or more once worlds and custom images accumulate. Above 85% full, k3s starts deleting cached images; near 95% it evicts pods.

### Disk monitoring {#disk-monitoring}

The watchdog watches the filesystem that holds the k3s data directory on its node. Below 15% free for 15 minutes raises a warning; below 5% free for 5 minutes, a critical alert. Kubelet disk pressure on any node raises a critical alert after 2–5 minutes. See [Watchdog](/en/operations/monitoring#watchdog).

To see the usage on the host:

```bash
df -h /var/lib/rancher
sudo du -sh /var/lib/rancher/k3s/storage/* | sort -h | tail
```

The directory names under `/var/lib/rancher/k3s/storage` carry the claim's namespace and name, for example `pvc-<ID>_minecraft_felis-backups`.

## Grow the disk {#grow-disk}

All the data above shares the root filesystem unless it was moved to its own disk ([Move the data to its own disk](#move-data)). More room therefore means a larger root filesystem. It grows in place while everything keeps running: enlarge the virtual disk at the provider, then the partition and the filesystem on it.

Prerequisites:

- The virtual disk has been enlarged at the provider.
- `growpart` is installed: `cloud-utils-growpart` on the RHEL family, `cloud-guest-utils` on Debian and Ubuntu.

::: danger
A mistyped disk or partition number can destroy the filesystem. Back up every world first (step 1), and read the device names from `lsblk` before typing them.
:::

1. Take a fresh backup of every server ([Back up every world](/en/operations/backup#backup-now)). Running servers are backed up live, and their players stay connected.

2. Find the disk and partition that hold `/`, and whether LVM sits on it:

   ```bash
   lsblk -f
   ```

3. Grow the partition. The example uses partition 3 of `/dev/vda`:

   ```bash
   sudo growpart /dev/vda 3
   ```

4. Grow the filesystem. With LVM (the RHEL-family default):

   ```bash
   sudo pvresize /dev/vda3
   sudo lvextend -r -l +100%FREE /dev/<vg>/root    # -r grows the filesystem with it
   ```

   Without LVM, for XFS or ext4 respectively:

   ```bash
   sudo xfs_growfs /                               # xfs
   sudo resize2fs /dev/vda3                        # ext4
   ```

5. Confirm the new size:

   ```bash
   df -h /
   ```

## Move the data to its own disk {#move-data}

All Felis data lives under `/var/lib/rancher/k3s`: the worlds, the world archives, the database and its bundles, the registry and the container images. On a disk of its own it grows without touching the system, and a full world store leaves the root filesystem alone.

The move takes the platform down for the time of the copy plus a minute or two.

::: warning
Every game server is stopped and its players are disconnected in step 2. The panel and the game proxy are unavailable from step 3 until k3s runs again in step 4.
:::

1. Attach the disk and create a filesystem on it. The example uses the whole disk `/dev/vdb`; confirm with `lsblk` that it is empty:

   ```bash
   sudo mkfs.xfs /dev/vdb
   U=$(sudo blkid -s UUID -o value /dev/vdb)
   ```

2. Stop every server in the panel, take a backup of each ([Back up every world](/en/operations/backup#backup-now)), then suspend the watchdog so that no alerts go out during the downtime:

   ```bash
   sudo k3s kubectl -n felis patch cronjob felis-watchdog -p '{"spec":{"suspend":true}}'
   ```

   With an external heartbeat configured, pause the check at the monitoring service as well.

3. Stop k3s and copy the data:

   ```bash
   sudo systemctl stop k3s
   sudo /usr/local/bin/k3s-killall.sh       # the containers k3s leaves running, and their mounts
   sudo mkdir -p /mnt/felis-data
   sudo mount UUID=$U /mnt/felis-data
   sudo rsync -aHAX --numeric-ids /var/lib/rancher/k3s/ /mnt/felis-data/
   sudo umount /mnt/felis-data
   ```

   `-X` carries the SELinux labels k3s set. Do not run `restorecon` on the copy: it would reset runc and the CNI binaries from `container_runtime_exec_t` to the policy default.

4. Mount the disk in place and tie k3s to the mount:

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

   The drop-in keeps the data safe. k3s started on an empty mount point would create a new, empty cluster there. With the drop-in, a disk that does not come up fails the start with `A dependency job for k3s.service failed`, and `nofail` keeps the host booting so that it stays reachable. Once the disk is back, `sudo systemctl start k3s` mounts it and starts.

5. Check that every pod is ready and that the mount names the new disk:

   ```bash
   sudo k3s kubectl -n felis get pods
   findmnt /var/lib/rancher/k3s
   ```

6. Resume the watchdog, then start the servers from the panel:

   ```bash
   sudo k3s kubectl -n felis patch cronjob felis-watchdog -p '{"spec":{"suspend":false}}'
   ```

7. Once the host has run normally for a day, free the old copy on the root disk:

   ```bash
   sudo rm -rf /var/lib/rancher/k3s.old
   ```

The watchdog watches the filesystem that holds the k3s data directory, so after the move it watches the new disk.

## Upload storage {#upload-storage}

Upload storage holds the build contexts that players upload with modpack submissions ([Submissions](/en/guide/administration#submissions)). An approved submission's context stays as the source an admin rebuilds the image from; a rejected submission's upload is deleted 7 days after the verdict.

Two locations are available:

| Location | Panel label | Description |
| --- | --- | --- |
| Local disk | **This host** | The `felis-uploads` volume. Nothing else to set up; suited to a single-node installation. |
| S3-compatible bucket | **S3-compatible bucket** | An external bucket (AWS S3, MinIO, Cloudflare R2 and others). felis-api sends each finished context on to the bucket in 8 MiB parts, which puts the ceiling of one upload at about 78 GiB. |

### Upload limits {#upload-limits}

| Limit | Value | When exceeded |
| --- | --- | --- |
| One uploaded context (`[registry] context_max_bytes`) | 1Gi | the panel refuses the file before uploading it |
| All users' uploaded contexts together (`[registry] user_uploads_max_bytes`) | 4Gi | `507 uploads_full` |
| One user's stored uploads | 2 GiB | `403 submission_quota_exceeded` |
| Free space on the uploads volume | 10% | `507 uploads_full` |

The panel sends a context in parts of at most 32 MiB, staged under `.parts/` on the uploads volume, so a dropped connection resumes from the staged length. A staged upload untouched for 24 hours is deleted. Staged bytes count toward the limits.

### Change the upload storage {#change-upload-storage}

::: warning
Changing the storage location restarts the panel briefly. Uploads already stored stay where they are and are not moved to the new location.
:::

1. Open **Platform settings → Access and security**.
2. On the **Upload storage** card, choose the **Storage location**: **This host** or **S3-compatible bucket**.
3. For a bucket, enter **Endpoint**, **Bucket**, **Region** (when the provider needs one), **Access key ID** and **Secret access key**.
4. Select **Apply storage** and confirm.

The bucket is checked before anything changes; a wrong key, endpoint or bucket fails the task and leaves the installation as it was. On success the configuration is written and felis-api restarts.

### Bucket credentials {#upload-credentials}

The bucket keys are kept in the Secret `felis-uploads-s3` in the `felis` namespace and never written to the database, so database bundles do not contain them. To change the credentials, enter the keys again on the **Upload storage** card.

## Recover from a full disk {#disk-full}

A full disk is the most disruptive failure. Free space as soon as the watchdog reports a filesystem below 15% free. Symptoms and their diagnosis are also listed in [Troubleshooting](/en/operations/troubleshooting#disk-full-symptoms).

### What happens {#disk-full-effects}

- **Pods are evicted.** Kubelet's disk-pressure eviction removes pods, control-plane components included; the panel and sign-in are then unavailable until space is freed and the pods are scheduled again.
- **Images may be removed.** After evictions, kubelet can garbage-collect images no running pod uses. Platform components and game images are pulled from public registries and server runtime images are kept in the in-cluster registry, so a removed image is pulled again on the next attempt without operator action.
- **Backups stop safely.** A backup Job refuses to write an archive that would leave less than 10% free (`not enough free disk for the archive`), and daily restore points pause while the backup store is at its cap. A database backup that fails on a full disk removes its half-written `.partial` file, and the earlier bundles stay intact.

### Free space and recover {#free-space}

1. Find what fills the disk:

   ```bash
   df -h /var/lib/rancher
   sudo du -sh /var/lib/rancher/k3s/storage/* | sort -h | tail
   sudo k3s crictl images
   ```

   The largest consumers are usually k3s's container images and the world and backup volumes under `/var/lib/rancher/k3s/storage`.

2. Free space with one or more of these:

   - Delete backups that are no longer needed on the servers' backup pages, and lower the retention or set a backup store cap on **Platform settings → Notifications and retention → Backup and audit retention**. Archives of deleted backups are removed at the next cleanup run ([World cleanup](/en/operations/backup#world-cleanup)).
   - Remove images no running container uses: `sudo k3s crictl rmi --prune`.
   - Remove `/var/lib/rancher/k3s.old` once a move to a separate disk has run for a day ([Move the data to its own disk](#move-data)).
   - Grow the disk ([Grow the disk](#grow-disk)).

3. Wait for the node's disk-pressure condition to clear. After space is freed the node can report `DiskPressure:True` for up to about 5 minutes; pods that need scheduling wait for it.

4. Delete a pod that is stuck pulling its image to retry at once, or wait for the next retry. The workload then converges on its own.

::: danger
Do not delete volumes under `/var/lib/rancher/k3s/storage` or world claims by hand to free space. A world exists only in its volume; deleting it loses the world unless a backup exists.
:::

### When an image does not come back {#disk-full-images}

1. Check the registry:

   ```bash
   sudo k3s kubectl -n felis get pods -l app.kubernetes.io/component=registry
   ```

2. Check the mirror file: `/etc/rancher/k3s/registries.yaml` must map `registry.felis.svc:5000` to the address of the registry Service.

   ```bash
   sudo cat /etc/rancher/k3s/registries.yaml
   sudo k3s kubectl -n felis get service registry -o jsonpath='{.spec.clusterIP}{"\n"}'
   ```

   When the two differ, rerun the installer; it rewrites the file and restarts k3s only when the content changed.

3. When a Java runtime image the servers need is missing, copy it into the registry again:

   ```bash
   sudo felis mirror-build-tools
   ```

   For registry problems, see [Troubleshooting](/en/operations/troubleshooting#registry-errors).
