---
title: 卸载与重装
description: 从主控主机和工作节点上卸载 Felis、各卸载方式保留与删除的内容，以及卸载后重新安装。
---

# 卸载与重装 {#uninstall-and-reinstall}

本页面向运维人员，说明如何从主控主机和工作节点上卸载 Felis、各卸载方式分别保留和删除哪些内容，以及卸载后如何重新安装。

## 卸载前保存数据 {#before-uninstall}

默认卸载保留 k3s 以及 Felis 的命名空间、数据卷与 Secret，并在卸载前创建一份数据库备份包；之后在同一主机上重新运行安装命令，即恢复原有的账户、服务器与世界，见[重新安装](#reinstall)。

使用 `--purge` 或卸载 k3s 时，数据被删除或离开集群。此时须先将需要保留的数据复制到主机之外：

1. 立即创建一份数据库备份包，并将备份包复制到其他机器，见[数据库备份](/operations/backup#bundle-schedule)与[复制到主机之外](/operations/backup#copy-off-host)。
2. 在各服务器页面下载需要保留的世界备份，见[恢复与导出世界](/operations/backup#restore-worlds)。

## 卸载 {#uninstall}

卸载脚本 `deploy/uninstall.sh` 移除安装器在主机上安装的内容。它先打印将移除的内容并要求确认：不带 `--purge` 时须输入 `yes`，带 `--purge` 时须输入 `purge`；`--yes` 跳过确认。

```bash
# 卸载 Felis，保留数据与 k3s
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --yes
# 卸载 Felis 并删除全部数据
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --purge
```

| 选项 | 说明 |
| --- | --- |
| `--purge` | 删除 Felis 的命名空间（`felis`、`minecraft`、`felis-build`）及其中全部数据卷（数据库、数据库备份包、镜像仓库、上传文件、世界与世界归档）、MinecraftServer CRD，以及 `/var/lib/felis`（包括之前卸载时移出的卷目录）。k3s 中只有 Felis 时同时卸载 k3s，见下文 |
| `--keep-k3s` | 保留 k3s。不带 `--purge` 时这是默认行为；与 `--purge` 一起使用时，删除 Felis 的全部数据并保留 k3s |
| `--remove-k3s` | 运行 k3s 自带的卸载程序，删除 k3s 及其中的全部工作负载；k3s 中还有 Felis 以外的内容时，确认前逐项列出。不带 `--purge` 时，数据卷目录先移至 `/var/lib/felis/retained/` |
| `--no-backup` | 卸载前不创建数据库备份包 |
| `--yes` | 不要求确认 |

不带选项时，脚本依次执行以下步骤：

1. 运行 Job `felis-db-backup-uninstall-<时间>`，在卷 `felis-backups` 中创建一份数据库备份包，并打印该卷在主机上的目录。备份失败或 15 分钟内未完成时，脚本停止，不移除任何内容；确认不需要这份备份包时，以 `--no-backup` 重新运行。
2. 将 Felis 数据卷的回收策略改为 `Retain`。
3. 卸载 Helm 发布 `felis`，felis-api、felis-operator、游戏代理、PostgreSQL、镜像仓库等组件停止。命名空间、数据卷、Secret 与 MinecraftServer 资源留在集群中。
4. 停止全部游戏服务器，包括登录空间与大厅，服务器关闭前保存世界；删除命名空间 `felis-build` 中未完成的构建。
5. 移除主机上的 `felis` 命令与安装器写入的设置，见下文。

各卸载方式都会移除：

- 主控主机上的 `felis` 命令（`/usr/local/bin/felis`）与 `/etc/profile.d/felis.sh`；
- 安装器写入的 k3s 节点配置（`/etc/rancher/k3s/config.yaml.d/` 中的 `10-felis-*.yaml`）；
- 安装器在 firewalld 中开放的面板端口 30443/tcp 与游戏端口 25565/tcp；k3s 的端口、集群网段与 `felis node allow-peer` 添加的规则只在卸载 k3s 时移除。

带 `--purge` 而不指定 `--keep-k3s` 或 `--remove-k3s` 时，脚本按集群内容决定是否卸载 k3s。k3s 中只有 Felis 时，卸载 k3s。出现以下任一内容时，脚本列出这些内容并保留 k3s：

- k3s 与 Felis 以外的命名空间；
- 命名空间 `default` 中由用户创建的对象；
- `felis` 以外的 Helm 发布。

保留 k3s 时，脚本删除 Felis 的命名空间与 CRD。`/etc/rancher/k3s/registries.yaml` 只含安装器写入的镜像源时，脚本删除该文件并重启 k3s；该文件还含其他镜像源时保持不变，脚本提示手动删除其中 `registry.felis.svc:5000` 一项。

k3s 服务已停止时，脚本先启动 k3s，并最多等待两分钟。k3s 仍无法响应时，脚本重新停止 k3s，打印 k3s 日志中最近一条致命错误，并提示修复 k3s 或指定 `--remove-k3s`。集群中存在 Helm 发布 `felis` 而主机上没有 `helm` 命令时，脚本停止并提示先安装 Helm 3.14 或更高版本。

::: danger 危险
`--purge` 删除数据库、数据库备份包、所有世界和世界归档，无法恢复。执行前确认已按[卸载前保存数据](#before-uninstall)将需要的数据复制到主机之外。
:::

### 保留与删除的内容 {#kept-data}

| 内容 | 默认 | `--remove-k3s` | `--purge` |
| --- | --- | --- | --- |
| Felis 的命名空间、Secret 与服务器配置 | 保留在集群中 | 随 k3s 删除 | 删除 |
| 数据卷（数据库、数据库备份包、镜像仓库、上传文件、世界与世界归档） | 保留在集群中，回收策略为 `Retain` | 停止全部 Pod 后，卷目录 `/var/lib/rancher/k3s/storage` 整体移至 `/var/lib/felis/retained/k3s-storage-<时间>/` | 删除 |
| 卸载前的数据库备份包 | 写入卷 `felis-backups` | 写入卷 `felis-backups`，随卷目录移动 | 不创建 |
| k3s | 保留 | 卸载 | k3s 中只有 Felis 时卸载 |
| `/var/lib/felis` | 保留 | 保留 | 删除 |
| Helm（`/usr/local/bin/helm`） | 保留 | 保留 | 保留 |

移至 `/var/lib/felis/retained/` 的卷目录仅供手动取回文件，重新安装不会使用它们。确认不再需要后删除该目录。主控高可用集群的处理方式见[高可用集群](#uninstall-ha)。

### 卸载工作节点 {#uninstall-worker}

1. 将该节点上的服务器迁移到其他节点，见[停服迁移](/guide/distributed#migrate-server)。节点已无法恢复上线时，改用[手动故障切换](/guide/distributed#manual-failover)，并跳过第 2 步。
2. 在工作节点上运行卸载脚本。工作节点无法查询集群，须指定 `--remove-k3s`：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --remove-k3s --yes
   ```

3. 在主控主机上从集群中删除该节点，并撤销其防火墙放行规则：

   ```bash
   sudo k3s kubectl delete node <节点名>
   sudo felis node revoke-peer <工作节点 IP>
   ```

### 高可用集群 {#uninstall-ha}

主控高可用集群的数据库与世界保存在各控制节点之间复制的 Longhorn 卷上。在任一控制节点上运行卸载脚本时：

- 默认卸载与 `--purge` 作用于整个集群：默认卸载移除 Helm 发布 `felis` 并将数据卷保留在集群中；`--purge` 删除 Felis 的命名空间与全部数据卷，包括其他控制节点上的 Longhorn 副本。安装器部署的 Longhorn（命名空间 `longhorn-system` 与 Helm 发布 `longhorn`）属于 Felis，不计入 Felis 以外的内容。
- `--remove-k3s` 不带 `--purge` 时，只将本控制节点移出集群：Felis 与数据卷继续在其余控制节点上运行，脚本不创建数据库备份包。完成后按脚本提示，在其余任一控制节点上删除该节点并收回放行，见[移除控制节点](/guide/distributed#controller-ha-remove)。没有其他在线控制节点时，脚本拒绝执行，因为卸载 k3s 后 Longhorn 副本无法再读取；此时改用默认卸载保留数据，或先将数据复制到主机之外再使用 `--purge`。
- `--purge` 卸载本主机的 k3s 时，脚本先通过集群删除 Felis 的数据卷，再卸载 k3s 并删除本主机的 `/var/lib/longhorn`。随后在其余每台控制节点上以 `--purge` 运行卸载脚本。最后一台控制节点因集群已失去多数成员而无法响应，须使用 `--purge --remove-k3s`。

### 清理主机软件包 {#remove-packages}

各卸载方式都保留 Helm 与发行版软件包，因为其他软件可能在使用它们。需要将主机恢复为空白状态时，删除 `/usr/local/bin/helm`，并按发行版的方式移除其余不再需要的软件包。

### 清理 Cloudflare 资源 {#cloudflare-cleanup}

Cloudflare 上的资源独立于主机存在。确定不再重装后，在 Cloudflare 中删除：

1. 为 Felis 创建的隧道：Zero Trust → Networks → Tunnels。
2. 面板域名和管理控制台域名的 DNS 记录与 Public Hostname。
3. 管理控制台的 Access 应用。

## 重新安装 {#reinstall}

按[安装与部署](/guide/deployment#install)运行安装命令即可重新安装。

默认卸载后，重新安装在保留的命名空间、数据卷与 Secret 上恢复原有安装：数据库、密钥、平台配置 `felis.toml` 与面板中保存的设置保持卸载前的内容，账户、服务器与世界随之恢复，无须重新完成网页初始化。卸载前运行中的服务器由 felis-operator 重新启动。卸载前通过 Helm 设置的参数随 Helm 发布一同删除，须在重新安装后再次设置，见[Helm 参数](/reference/configuration#helm-values)。

使用 `--purge` 或卸载 k3s 后，重新安装创建一套全新的安装：生成新的密钥与空数据库，并输出新的一次性设置链接，须重新完成[网页初始化](/guide/deployment#setup-wizard)。账户、服务器与世界不会自动恢复。
