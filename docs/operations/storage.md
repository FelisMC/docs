---
title: 存储与磁盘
description: Felis 的数据存放位置、扩容磁盘与将数据迁移到独立磁盘的方法、上传内容的存储位置，以及磁盘写满后的恢复。
---

# 存储与磁盘 {#storage}

本页面向主机管理员，说明 Felis 写入磁盘的内容及其增长情况、扩容磁盘或将数据迁移到独立磁盘的方法、投稿上传内容的存储位置，以及磁盘写满后的恢复方法。

## 磁盘布局 {#disk-layout}

### 数据存放位置 {#disk-usage}

Felis 的全部数据都以 k3s 卷的形式保存在 `/var/lib/rancher/k3s` 下：

| 内容 | 位置 | 大小 |
| --- | --- | --- |
| 世界 | `/var/lib/rancher/k3s/storage` 下每台服务器一个卷 | 随各世界增长 |
| 世界归档 | `minecraft` 命名空间中的 `felis-backups` 卷 | 每份保留的备份约为一个压缩后的数据卷 |
| 控制面数据库 | `felis-postgres-data` 卷 | 数十 MB，主要是审计日志 |
| 数据库备份包 | `felis` 命名空间中的 `felis-backups` 卷 | 每份数 MB；默认保留 14 份每日备份包和 10 份升级前备份包 |
| 集群内镜像仓库 | `felis-registry-data` 卷 | 随服务器运行时镜像与自定义构建增长 |
| 投稿上传内容 | 上传内容保存在本机时为 `felis-uploads` 卷 | 不超过上传限制（见[上传存储](#upload-storage)） |
| 看门狗状态 | `felis-watchdog` 卷 | 不足 1 MB |
| k3s 容器镜像 | `/var/lib/rancher/k3s/agent/containerd` | 数 GB，随使用的游戏镜像增加 |

世界备份会归档服务器的完整数据卷，包括依赖库和缓存，因此标准 Paper 服务器在世界尚未增长时，其归档约为 170 MB（见[备份包含的内容](/operations/backup#backup-contents)）。

### 卷容量 {#volume-sizes}

各卷在首次安装时按 Helm 参数申请容量，参数的修改方法见[Helm 参数](/reference/configuration#helm-values)：

| 卷 | Helm 参数 | 默认申请容量 |
| --- | --- | --- |
| `felis-postgres-data` | `postgres.storageSize` | 10Gi |
| `felis-registry-data` | `registry.storageSize` | 20Gi |
| `felis-uploads` | `uploads.storageSize` | 5Gi |
| 两个 `felis-backups` | `backups.storageSize`（两个卷各自申请） | 20Gi |
| `felis-watchdog` | 固定 | 64Mi |

在 k3s 的 local-path 存储上，申请的容量不会强制生效：每个卷都是节点磁盘上的一个目录，可以超出申请容量。因此所有卷共用存放 `/var/lib/rancher/k3s` 的文件系统。已创建的卷声明不随参数变化而改变容量。

限制增长的机制：

- **世界归档**：备份保留策略及可选的备份存储上限（见[保留策略](/operations/backup#retention)）。若写入归档后归档文件系统的可用空间将低于 10%，备份 Job 拒绝写入。
- **数据库备份包**：按标签保留固定份数（见[备份包内容与保留](/operations/backup#bundle-contents)）。
- **镜像仓库**：felis-api 每 6 小时删除一次无人使用的镜像清单。最近 24 小时内推送的镜像、白名单中的镜像、服务器固定使用的镜像，以及每个平台仓库最新的 5 个带标签构建都会保留。镜像仓库 Pod 中的 `gc` 容器每 24 小时回收一次不再被任何清单引用的镜像层，释放其占用的空间；Pod 启动时距上次回收已满 24 小时则立即回收。回收期间镜像仓库只读，推送暂时被拒绝，拉取不受影响；日志见 `sudo k3s kubectl -n felis logs deploy/registry -c gc`。

主机至少应准备 **40 GB**；世界和自定义镜像增多后，建议 60 GB 以上。文件系统占用超过 85% 时，k3s 开始删除缓存镜像，接近 95% 时会驱逐 Pod。

### 磁盘监控 {#disk-monitoring}

看门狗监控其所在节点上 k3s 数据目录所在的文件系统。可用空间低于 15% 持续 15 分钟时发出警告；低于 5% 持续 5 分钟时发出严重告警。任一节点上的 kubelet 磁盘压力在 2–5 分钟后触发严重告警。详见[看门狗](/operations/monitoring#watchdog)。

在主机上查看占用：

```bash
df -h /var/lib/rancher
sudo du -sh /var/lib/rancher/k3s/storage/* | sort -h | tail
```

`/var/lib/rancher/k3s/storage` 下的目录名包含卷声明的命名空间与名称，例如 `pvc-<ID>_minecraft_felis-backups`。

## 扩容磁盘 {#grow-disk}

除非已将数据迁移到独立磁盘（见[将数据迁移到独立磁盘](#move-data)），上述数据都位于根文件系统，因此增加空间即扩大根文件系统。扩容可在服务运行时原地完成：先在云服务商处扩大虚拟磁盘，再扩大分区及其上的文件系统。

前提条件：

- 已在云服务商处扩大虚拟磁盘。
- 已安装 `growpart`：RHEL 系为 `cloud-utils-growpart`，Debian 和 Ubuntu 为 `cloud-guest-utils`。

::: danger 危险
输错磁盘或分区编号可能损坏文件系统。请先备份全部世界（第 1 步），并从 `lsblk` 的输出中核对设备名称后再输入。
:::

1. 为每台服务器创建一份最新备份（见[备份全部世界](/operations/backup#backup-now)）。运行中的服务器以不停服方式备份，玩家保持在线。

2. 确认存放 `/` 的磁盘和分区，以及其上是否使用 LVM：

   ```bash
   lsblk -f
   ```

3. 扩大分区。以下示例为 `/dev/vda` 的第 3 个分区：

   ```bash
   sudo growpart /dev/vda 3
   ```

4. 扩大文件系统。使用 LVM 时（RHEL 系默认）：

   ```bash
   sudo pvresize /dev/vda3
   sudo lvextend -r -l +100%FREE /dev/<vg>/root    # -r grows the filesystem with it
   ```

   不使用 LVM 时，分别对应 XFS 和 ext4：

   ```bash
   sudo xfs_growfs /                               # xfs
   sudo resize2fs /dev/vda3                        # ext4
   ```

5. 确认新容量：

   ```bash
   df -h /
   ```

## 将数据迁移到独立磁盘 {#move-data}

Felis 的全部数据位于 `/var/lib/rancher/k3s`：世界、世界归档、数据库及其备份包、镜像仓库和容器镜像。迁移到独立磁盘后，数据增长不影响系统，世界存储写满也不会占满根文件系统。

迁移期间平台停止服务，停机时间为复制时间加一至两分钟。

::: warning 注意
第 2 步会停止所有游戏服务器并断开玩家。从第 3 步起到第 4 步 k3s 重新运行为止，面板和游戏代理均不可用。
:::

1. 接入磁盘并创建文件系统。以下示例使用整块磁盘 `/dev/vdb`，请先用 `lsblk` 确认其为空：

   ```bash
   sudo mkfs.xfs /dev/vdb
   U=$(sudo blkid -s UUID -o value /dev/vdb)
   ```

2. 在面板中停止所有服务器，为每台服务器创建一份备份（见[备份全部世界](/operations/backup#backup-now)），然后暂停看门狗，避免停机期间发送告警：

   ```bash
   sudo k3s kubectl -n felis patch cronjob felis-watchdog -p '{"spec":{"suspend":true}}'
   ```

   配置了外部心跳时，同时在监控服务中暂停该检查。

3. 停止 k3s 并复制数据：

   ```bash
   sudo systemctl stop k3s
   sudo /usr/local/bin/k3s-killall.sh       # the containers k3s leaves running, and their mounts
   sudo mkdir -p /mnt/felis-data
   sudo mount UUID=$U /mnt/felis-data
   sudo rsync -aHAX --numeric-ids /var/lib/rancher/k3s/ /mnt/felis-data/
   sudo umount /mnt/felis-data
   ```

   `-X` 保留 k3s 设置的 SELinux 标签。不要对副本执行 `restorecon`，否则 runc 和 CNI 二进制的 `container_runtime_exec_t` 标签会被重置为策略默认值。

4. 将磁盘挂载到原路径，并让 k3s 依赖该挂载：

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

   该 drop-in 用于保护数据。k3s 若在空挂载点上启动，会在其中创建一个新的空集群。有了 drop-in，磁盘无法挂载时 k3s 以 `A dependency job for k3s.service failed` 拒绝启动，`nofail` 则保证主机正常开机、便于远程访问。磁盘恢复后，`sudo systemctl start k3s` 会完成挂载并启动。

5. 确认所有 Pod 已就绪，且挂载点指向新磁盘：

   ```bash
   sudo k3s kubectl -n felis get pods
   findmnt /var/lib/rancher/k3s
   ```

6. 恢复看门狗，然后在面板中启动服务器：

   ```bash
   sudo k3s kubectl -n felis patch cronjob felis-watchdog -p '{"spec":{"suspend":false}}'
   ```

7. 主机正常运行一天后，释放根磁盘上的旧副本：

   ```bash
   sudo rm -rf /var/lib/rancher/k3s.old
   ```

看门狗监控 k3s 数据目录所在的文件系统，迁移后即监控新磁盘。

## 上传存储 {#upload-storage}

上传存储保存玩家提交整合包时上传的构建上下文（见[投稿审核](/guide/administration#submissions)）。已通过审核的提交，其上下文会保留，供管理员重新构建镜像；被拒绝的提交，其上传内容在审核结论作出 7 天后删除。

可选两种存储位置：

| 位置 | 面板标签 | 说明 |
| --- | --- | --- |
| 本机磁盘 | 「本机存储」 | `felis-uploads` 卷。无需其他配置，适合单节点安装。 |
| 兼容 S3 的存储桶 | 「兼容 S3 的存储桶」 | 外部存储桶（AWS S3、MinIO、Cloudflare R2 等）。felis-api 以 8 MiB 分块将完成的上下文转发到存储桶，单次上传上限约为 78 GiB。 |

### 上传限制 {#upload-limits}

| 限制 | 数值 | 超出时 |
| --- | --- | --- |
| 单个上传的上下文（`[registry] context_max_bytes`） | 1Gi | 面板在上传前拒绝该文件 |
| 所有用户上传的上下文总量（`[registry] user_uploads_max_bytes`） | 4Gi | `507 uploads_full` |
| 单个用户保存的上传总量 | 2 GiB | `403 submission_quota_exceeded` |
| 上传卷的可用空间 | 10% | `507 uploads_full` |

面板以不超过 32 MiB 的分块发送上下文，分块暂存在上传卷的 `.parts/` 下，连接中断后可从已暂存的位置续传。24 小时未更新的暂存上传会被删除。暂存的数据计入上述限制。

### 更改上传存储 {#change-upload-storage}

::: warning 注意
更改存储位置会使面板短暂重启。已保存的上传内容保留在原位置，不会迁移到新位置。
:::

1. 打开「平台设置 → 访问与安全」。
2. 在「上传存储」卡片中选择「存储位置」：「本机存储」或「兼容 S3 的存储桶」。
3. 选择存储桶时，填写「服务地址」「存储桶」「区域」（服务商需要时）、「访问密钥 ID」和「访问密钥」。
4. 选择「应用存储设置」并确认。

变更前会先检查存储桶；密钥、服务地址或存储桶有误时任务失败，安装保持原状。检查通过后写入配置并重启 felis-api。

### 存储桶凭据 {#upload-credentials}

存储桶密钥保存在 `felis` 命名空间的 Secret `felis-uploads-s3` 中，不写入数据库，因此不包含在数据库备份包中。更改凭据时通过「上传存储」卡片重新输入密钥。

## 磁盘写满后的恢复 {#disk-full}

磁盘写满是影响最大的故障。看门狗报告文件系统可用空间低于 15% 时，应尽快释放空间。相关症状及排查方法另见[故障排查](/operations/troubleshooting#disk-full-symptoms)。

### 磁盘写满的影响 {#disk-full-effects}

- **Pod 被驱逐。** kubelet 的磁盘压力驱逐会移除 Pod，控制面组件也可能被驱逐，此时面板和登录不可用，直至空间释放、Pod 重新调度。
- **镜像可能被删除。** 发生驱逐后，kubelet 可能回收未被运行中 Pod 使用的镜像。平台组件和游戏镜像从公共镜像仓库拉取，服务器运行时镜像保存在集群内镜像仓库中，被删除的镜像会在下次尝试时自动重新拉取，无需人工处理。
- **备份安全停止。** 若写入归档后可用空间将低于 10%，备份 Job 拒绝写入（`not enough free disk for the archive`）；备份存储达到上限期间，每日恢复点暂停。磁盘写满导致数据库备份失败时，写了一半的 `.partial` 文件会被删除，之前的备份包保持完好。

### 释放空间并恢复 {#free-space}

1. 找出占用空间的内容：

   ```bash
   df -h /var/lib/rancher
   sudo du -sh /var/lib/rancher/k3s/storage/* | sort -h | tail
   sudo k3s crictl images
   ```

   占用最多的通常是 k3s 容器镜像，以及 `/var/lib/rancher/k3s/storage` 下的世界卷和备份卷。

2. 通过以下一种或多种方式释放空间：

   - 在服务器备份页面删除不再需要的备份，并在「平台设置 → 通知与保留 → 备份与审计保留」中缩短保留时间或设置备份存储上限。已删除备份的归档在下一次回收运行时删除（见[世界回收](/operations/backup#world-cleanup)）。
   - 删除未被运行中容器使用的镜像：`sudo k3s crictl rmi --prune`。
   - 迁移到独立磁盘并稳定运行一天后，删除 `/var/lib/rancher/k3s.old`（见[将数据迁移到独立磁盘](#move-data)）。
   - 扩容磁盘（见[扩容磁盘](#grow-disk)）。

3. 等待节点的磁盘压力状态解除。释放空间后，节点可能在最长约 5 分钟内仍报告 `DiskPressure:True`，需要调度的 Pod 会等待其解除。

4. 删除卡在拉取镜像的 Pod 可立即重试，也可等待下一次自动重试。随后工作负载会自行恢复。

::: danger 危险
不要为释放空间而手动删除 `/var/lib/rancher/k3s/storage` 下的卷或世界卷声明。世界只存在于其数据卷中，没有备份时删除即永久丢失。
:::

### 镜像未能自动恢复时 {#disk-full-images}

1. 检查镜像仓库：

   ```bash
   sudo k3s kubectl -n felis get pods -l app.kubernetes.io/component=registry
   ```

2. 检查镜像源映射：`/etc/rancher/k3s/registries.yaml` 必须将 `registry.felis.svc:5000` 映射到镜像仓库 Service 的地址。

   ```bash
   sudo cat /etc/rancher/k3s/registries.yaml
   sudo k3s kubectl -n felis get service registry -o jsonpath='{.spec.clusterIP}{"\n"}'
   ```

   两者不一致时，重新运行安装器；安装器会重写该文件，仅在内容变化时重启 k3s。

3. 服务器所需的 Java 运行时镜像缺失时，将其重新复制到镜像仓库：

   ```bash
   sudo felis mirror-build-tools
   ```

   镜像仓库问题见[故障排查](/operations/troubleshooting#registry-errors)。
