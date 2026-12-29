---
title: 存储与磁盘
description: 磁盘空间不足时释放空间、扩容磁盘、将数据迁移到独立磁盘，以及更改上传内容的存储位置。
searchWords:
  storage: 硬盘 硬盘空间
  disk-full: 硬盘满了 磁盘满了
---

# 存储与磁盘 {#storage}

Felis 的全部数据保存在主机的 `/var/lib/rancher/k3s` 目录下，默认与系统共用一块磁盘。单台服务器的磁盘占用由[磁盘配额](/guide/server-resources#disk-quota)限制；服务器写入其根目录以外的文件（例如 `/tmp`）不计入配额，每台服务器最多 5 GiB，超出时系统终止该服务器的运行。

使用[主控高可用](/guide/distributed#controller-ha)时，数据库、备份、镜像仓库、下载缓存与上传内容保存在每台主控的 `/var/lib/longhorn` 目录下，世界仍保存在 `/var/lib/rancher/k3s/storage` 下。

## 查看磁盘占用 {#disk-usage}

在主机上执行：

```bash
df -h /var/lib/rancher/k3s
df -i /var/lib/rancher/k3s
sudo sh -c 'du -sh /var/lib/rancher/k3s/storage/*' | sort -h | tail
```

第一条命令显示剩余空间。第二条显示剩余的 inode：每个文件占用一个，耗尽后即使仍有剩余空间，也无法创建文件。第三条列出占用最多的目录，目录名包含用途，例如 `pvc-<ID>_minecraft_felis-backups` 为世界备份。

剩余空间也显示在仪表盘的「平台状态」栏，以及「维护与备份 → 状态」中。「状态」中的占用条在已用空间超过 85% 时显示为黄色，超过 90% 时显示为红色。

## 释放磁盘空间 {#free-space}

::: danger 不要直接删除 storage 目录中的文件
`/var/lib/rancher/k3s/storage` 保存全部世界、备份与数据库。直接删除其中的目录会造成数据永久丢失，请使用下列方法。
:::

按生效的快慢选择：

| 方法 | 操作位置 | 生效时间 |
| --- | --- | --- |
| 删除不再使用的容器镜像 | 在主机上执行 `sudo k3s crictl rmi --prune` | 立即 |
| 删除多余的数据库备份 | 「维护与备份 → 备份 → 本机数据库备份 → 删除」 | 立即 |
| 删除世界备份 | 服务器的「备份」标签页，或「归档」页面 | 15 分钟内 |
| 减少每台服务器保留的备份份数 | 「平台设置 → 通知与保留 → 备份与审计保留」 | 各服务器下一次创建同类备份时；自动备份在备份存储已满时同样生效 |
| 减少每日数据库备份的份数 | 「本机数据库备份 → 每日备份计划」 | 下一次每日备份之后 |
| 扩大磁盘 | [扩容磁盘](#grow-disk) | 扩容完成后 |

- 缩短备份的保留天数只影响之后创建的备份。设置备份存储上限同样不会立即释放空间，达到上限后的处理见[存储上限](/operations/backup#retention)。
- 删除服务器时会先归档世界，需要额外的空间。空间紧张时，先使用其他方法。
- 升级 PostgreSQL 大版本后，旧数据目录会保留，删除方法见[PostgreSQL 大版本](/operations/upgrade#postgresql-major)。
- 完成[数据迁移](#move-data)并稳定运行一天后，可以删除 `/var/lib/rancher/k3s.old`。

## 磁盘写满后的恢复 {#disk-full}

磁盘写满时，面板与登录可能不可用，服务器可能停止。处理步骤：

1. 按[释放磁盘空间](#free-space)腾出空间。面板无法打开时，先在主机上执行 `sudo k3s crictl rmi --prune`，仍不足时[扩容磁盘](#grow-disk)。
2. 等待约 5 分钟，磁盘压力状态解除后，组件自动重新启动。
3. 执行 `sudo felis status`，确认全部组件已就绪。
4. 在面板中重新启动已停止的服务器。
5. 确认最新的数据库备份正常，见[检查备份是否正常](/operations/backup#verify-bundle)。

### 磁盘写满的影响 {#disk-full-effects}

| 剩余空间 | 影响 |
| --- | --- |
| 低于 15% | 看门狗在 15 分钟后发送警告邮件；k3s 开始清理未使用的镜像 |
| 低于 10% | 看门狗在 5 分钟后发送严重告警邮件；世界无法备份，整合包无法上传，占用更多空间的恢复被拒绝 |
| 低于 5% | 系统可能停止运行中的程序以保护主机，游戏服务器最先停止，平台组件最后停止 |

剩余的 inode 低于 15% 与 10% 时，看门狗按相同的等待时间发送警告与严重告警。已有的世界与备份不会因磁盘写满而被删除。数据保存在独立磁盘时，世界备份与整合包上传只受数据盘剩余空间的限制。

### 镜像未能自动恢复时 {#disk-full-images}

磁盘写满时，系统可能删除未使用的镜像，之后会自动重新下载。组件持续显示 `ImagePullBackOff` 时：

1. 确认主机可以访问互联网，见[端口与防火墙](/guide/requirements#network)。
2. 重新运行[安装命令](/operations/upgrade#update)，修复镜像仓库的地址设置。
3. 服务器因缺少 Java 运行时而无法启动时，执行 `sudo felis mirror-build-tools`。

仍未恢复时，见[镜像仓库错误](/operations/troubleshooting#registry-errors)。

## 扩容磁盘 {#grow-disk}

扩容可以在服务器运行期间进行。

::: danger 先备份，并核对设备名称
输错磁盘或分区编号可能损坏全部数据。
:::

1. [备份全部世界](/operations/backup#backup-now)，并为主机创建快照（云服务商提供时）。
2. 在云服务商的控制台中扩大磁盘。
3. 安装分区工具：

   ::: code-group

   ```bash [Rocky、CentOS、RHEL、Fedora]
   sudo dnf install cloud-utils-growpart
   ```

   ```bash [Ubuntu、Debian]
   sudo apt install cloud-guest-utils
   ```

   :::

4. 查看磁盘、分区与文件系统，记下挂载在 `/` 的分区，以及 `FSTYPE` 一列显示的类型。分区显示为 `LVM2_member` 时，表示使用 LVM，同时记下其下一级挂载在 `/` 的逻辑卷名称：

   ```bash
   lsblk -f
   ```

5. 扩大分区。以下示例为 `/dev/vda` 的第 3 个分区，磁盘名称与分区编号之间有空格：

   ```bash
   sudo growpart /dev/vda 3
   ```

6. 按第 4 步显示的类型，选择对应的一组命令执行：

   ::: code-group

   ```bash [LVM]
   sudo pvresize /dev/vda3
   sudo lvextend -r -l +100%FREE /dev/mapper/<逻辑卷名称>
   ```

   ```bash [XFS（未使用 LVM）]
   sudo xfs_growfs /
   ```

   ```bash [ext4（未使用 LVM）]
   sudo resize2fs /dev/vda3
   ```

   ```bash [btrfs]
   sudo btrfs filesystem resize max /
   ```

   :::

   Rocky Linux、CentOS 与 RHEL 的安装程序默认使用 LVM，云服务商的系统镜像通常使用 XFS 或 ext4，Fedora 默认使用 btrfs。

7. 执行 `df -h /`，确认容量已增加。

## 将数据迁移到独立磁盘 {#move-data}

将数据移到独立的磁盘后，世界增长不会占满系统盘。迁移期间面板与全部服务器停止，时长约为复制数据的时间。

::: warning 注意
以下操作须由熟悉 Linux 磁盘管理的人员执行。开始前[备份全部世界](/operations/backup#backup-now)。
:::

1. 接入新磁盘，用 `lsblk` 确认其名称且内容为空。安装所需工具：

   ::: code-group

   ```bash [Rocky、CentOS、RHEL、Fedora]
   sudo dnf install xfsprogs rsync
   ```

   ```bash [Ubuntu、Debian]
   sudo apt install xfsprogs rsync
   ```

   :::

   创建文件系统。以下示例为 `/dev/vdb`：

   ```bash
   sudo mkfs.xfs /dev/vdb
   U=$(sudo blkid -s UUID -o value /dev/vdb)
   ```

2. 在面板中停止全部服务器，然后暂停告警：

   ```bash
   sudo k3s kubectl -n felis patch cronjob felis-watchdog -p '{"spec":{"suspend":true}}'
   ```

   设置了[外部心跳](/operations/monitoring#heartbeat)时，同时在监控服务中暂停该检查。

3. 停止 k3s 并复制数据。在同一个终端中执行，以保留第 1 步的变量 `U`：

   ```bash
   sudo systemctl stop k3s
   sudo /usr/local/bin/k3s-killall.sh
   sudo mkdir -p /mnt/felis-data
   sudo mount UUID=$U /mnt/felis-data
   sudo rsync -aHAX --numeric-ids /var/lib/rancher/k3s/ /mnt/felis-data/
   sudo umount /mnt/felis-data
   ```

   系统启用 SELinux 时，不要对副本执行 `restorecon`，否则 k3s 无法启动容器。

4. 将新磁盘挂载到原路径，并设置 k3s 仅在磁盘挂载后启动：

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

5. 确认挂载点指向新磁盘，且全部组件就绪：

   ```bash
   findmnt /var/lib/rancher/k3s
   sudo felis status
   ```

6. 恢复告警，然后在面板中启动服务器：

   ```bash
   sudo k3s kubectl -n felis patch cronjob felis-watchdog -p '{"spec":{"suspend":false}}'
   ```

7. 稳定运行一天后，删除旧数据：

   ```bash
   sudo rm -rf /var/lib/rancher/k3s.old
   ```

磁盘未能挂载时，k3s 以 `A dependency job for k3s.service failed` 拒绝启动，避免创建新的空集群。修复磁盘后执行 `sudo systemctl start k3s` 即可恢复。

## 上传存储 {#upload-storage}

启用[自定义容器镜像](/guide/platform-settings#runtime-mode)后，用户投稿的整合包保存在上传存储中，默认使用本机磁盘。通过审核的投稿会一直保留，以便重新构建；被拒绝的投稿在 7 天后删除。

### 更改上传存储 {#change-upload-storage}

::: warning 注意
更改后面板会短暂重启。已有的上传内容保留在原位置，不会自动迁移，因此仍有整合包等待审核或正在构建时，不能更改存储位置。请先完成审核，并等待构建结束或取消构建。
:::

1. 打开「平台设置 → 访问与安全」，找到「上传存储」。
2. 在「存储位置」中选择「兼容 S3 的存储桶」。
3. 填写「服务地址」「存储桶」「区域」（服务商要求时）、「访问密钥 ID」与「访问密钥」。腾讯云 COS 的填写方式见[配置存储桶](/operations/offsite#offsite-configure)。
4. 选择「应用存储设置」并确认。

Felis 先在存储桶中写入并删除一个测试对象，检查未通过时保持原有设置。访问密钥须具有该存储桶的读取、写入与删除权限，以及列出和中止分段上传（multipart upload）的权限。缺少后一项权限时，中断的上传会在存储桶中留下未完成的分段；也可以在存储桶中设置生命周期规则，自动中止未完成的分段上传。

### 存储桶凭据 {#upload-credentials}

访问密钥不包含在数据库备份中。更换密钥时，在「上传存储」中重新填写。

### 上传限制 {#upload-limits}

| 限制 | 数值 | 超出时的错误码 |
| --- | --- | --- |
| 单个整合包 | 1 GiB | 面板在上传前拒绝 |
| 单个用户的上传总量 | 2 GiB | `submission_quota_exceeded` |
| 全部用户的上传总量 | 4 GiB | `uploads_full` |
| 本机磁盘的剩余空间 | 至少 10% | `uploads_full` |

单个整合包与全部用户的上限可在 [felis.toml](/reference/configuration#felis-toml) 中修改。上传中断后可以继续，24 小时未继续的部分会被删除。

## 参考 {#storage-reference}

### 数据存放位置 {#disk-layout}

| 内容 | 位置 | 大小 |
| --- | --- | --- |
| 世界 | `/var/lib/rancher/k3s/storage` 下，每台服务器一个目录 | 随世界增长 |
| 世界备份 | `*_minecraft_felis-backups` | 每份约为服务器文件压缩后的大小 |
| 数据库 | `*_felis_felis-postgres-data` | 数十 MB |
| 数据库备份 | `*_felis_felis-backups` | 每份数 MB |
| 镜像仓库 | `*_felis_felis-registry-data` | 随服务器使用的 Java 版本与自定义镜像增长 |
| 服务端下载缓存 | `*_felis_felis-artifacts` | 默认最多约 9 GB，自动删除最久未使用的文件，上限见[卷容量](#volume-sizes) |
| 上传内容 | `*_felis_felis-uploads` | 不超过[上传限制](#upload-limits) |
| 容器镜像 | `/var/lib/rancher/k3s/agent/containerd` | 数 GB |

主机至少准备 40 GB，服务器较多或使用自定义镜像时建议 60 GB 以上。

### 卷容量 {#volume-sizes}

Helm 参数中的卷容量仅作为申请值，在默认存储上不会强制限制，各卷共用同一文件系统的剩余空间：

| 卷 | Helm 参数 | 默认值 |
| --- | --- | --- |
| `felis-postgres-data` | `postgres.storageSize` | 10Gi |
| `felis-registry-data` | `registry.storageSize` | 20Gi |
| `felis-uploads` | `uploads.storageSize` | 5Gi |
| `felis-artifacts` | `artifacts.storageGi` | 10（只填写数字，单位为 GiB） |
| 两个 `felis-backups` | `backups.storageSize` | 各 20Gi |
| `felis-watchdog` | 固定 | 64Mi |

卷容量在首次安装时生效。使用默认存储时，之后更改容量会使升级失败；数据与运行中的平台不受影响，恢复原值后重新升级即可。使用[主控高可用](/guide/distributed#controller-ha)时，可以增大容量。

下载缓存可以使用的空间由 `artifacts.cacheGi` 设置（只填写数字，单位为 GiB），默认与 `artifacts.storageGi` 相同，可以随时更改。占用达到该值的 90% 时，自动删除最久未使用的文件。

### 自动清理 {#disk-monitoring}

- **世界备份**：按[保留策略](/guide/platform-settings#retention)自动删除。
- **数据库备份**：每类保留固定份数，见[备份的内容与保留](/operations/backup#bundle-contents)。手动创建的备份不会自动删除。
- **镜像仓库**：每 6 小时清理无人使用的镜像，每 24 小时释放其占用的空间。最近 24 小时推送、列入白名单或正在被服务器使用的镜像会保留。
- **容器镜像**：磁盘占用超过 85% 时，k3s 自动清理未使用的镜像。

看门狗持续检查 k3s 数据目录所在的磁盘与系统盘，见[看门狗的检查项目](/operations/monitoring#watchdog)。
