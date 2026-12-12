---
title: 卸载与重装
description: 从主控主机和工作节点上卸载 Felis、卸载时保留与删除的内容，以及卸载后重新安装。
---

# 卸载与重装 {#uninstall-and-reinstall}

本页面向运维人员，说明如何从主控主机和工作节点上卸载 Felis、两种卸载模式分别保留和删除哪些内容，以及卸载后如何重新安装。

## 卸载前保存数据 {#before-uninstall}

卸载脚本不创建数据库备份包，重新安装也不会接管卸载时保留的数据卷。需要保留的数据须在卸载前复制到主机之外：

1. 立即创建一份数据库备份包，并将备份包复制到其他机器，见[数据库备份](/operations/backup#bundle-schedule)与[复制到主机之外](/operations/backup#copy-off-host)。
2. 在各服务器页面下载需要保留的世界备份，见[恢复与导出世界](/operations/backup#restore-worlds)。

## 卸载 {#uninstall}

卸载脚本 `deploy/uninstall.sh` 移除安装器在主机上安装的内容。它先打印将移除的内容并要求确认：默认模式须输入 `yes`，`--purge` 模式须输入 `purge`；`--yes` 跳过确认。

```bash
# 卸载 Felis 并保留数据卷
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --yes
# 卸载 Felis 并删除数据卷
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --purge
```

| 选项 | 说明 |
| --- | --- |
| `--purge` | 同时删除全部数据卷（数据库、数据库备份包、镜像仓库、上传文件、世界与世界归档），以及之前卸载时保留在 `/var/lib/felis` 中的内容 |
| `--keep-k3s` | 保留 k3s，只从集群中删除 Felis |
| `--remove-k3s` | 即使集群中还有其他工作负载，也运行 k3s 自身的卸载程序 |
| `--yes` | 不要求确认 |

两种模式都会移除：

- 主控主机上的 `felis` 命令（`/usr/local/bin/felis`）与 `/etc/profile.d/felis.sh`；
- 安装器写入的 k3s 节点配置（`/etc/rancher/k3s/config.yaml.d/` 中的 `10-felis-*.yaml`）；
- 安装器在 firewalld 中开放的面板端口 30443/tcp 与游戏端口 25565/tcp；k3s 的端口、集群网段与 `felis node allow-peer` 添加的规则只在卸载 k3s 时移除。

k3s 的处理方式：集群中除 k3s 自身的命名空间外只有 Felis 的命名空间（`felis`、`minecraft`、`felis-build`）时，脚本用 k3s 自带的 `k3s-uninstall.sh` 卸载 k3s；集群中还运行其他工作负载时，保留 k3s，只卸载 Helm 发布 `felis`，删除上述命名空间、MinecraftServer CRD 与 Felis 的集群角色，并移除安装器写入的 `/etc/rancher/k3s/registries.yaml` 后重启 k3s。`--keep-k3s` 和 `--remove-k3s` 可覆盖这一选择。k3s 无法响应时，脚本无法判断集群中是否有其他工作负载，会停止并提示启动 k3s（`systemctl start k3s`）或指定其中一个选项。

::: danger 危险
`--purge` 删除数据库、数据库备份包、所有世界和世界归档，无法恢复。执行前确认已按[卸载前保存数据](#before-uninstall)将需要的数据复制到主机之外。
:::

### 保留与删除的内容 {#kept-data}

| 内容 | 默认（保留数据卷） | `--purge` |
| --- | --- | --- |
| 数据卷（数据库、数据库备份包、镜像仓库、上传文件、世界与世界归档） | 卸载 k3s 时，先停止 felis-postgres 与全部 Pod，再将卷目录 `/var/lib/rancher/k3s/storage` 整体移至 `/var/lib/felis/retained/k3s-storage-<时间>/`；保留 k3s 时，将这些卷的回收策略改为 `Retain`，卷目录留在原处 | 删除 |
| `/var/lib/felis` | 保留 | 删除 |
| Helm（`/usr/local/bin/helm`） | 保留 | 保留 |

保留的卷目录仅供手动取回文件，重新安装不会使用它们。确认不再需要后删除 `/var/lib/felis/retained/`。

### 卸载工作节点 {#uninstall-worker}

1. 将该节点上的服务器迁移到其他节点，见[停服迁移](/guide/distributed#migrate-server)。
2. 在工作节点上运行卸载脚本。工作节点无法查询集群，须指定 `--remove-k3s`：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --remove-k3s --yes
   ```

3. 在主控主机上从集群中删除该节点，并撤销其防火墙放行规则：

   ```bash
   sudo k3s kubectl delete node <节点名>
   sudo felis node revoke-peer <工作节点 IP>
   ```

### 清理主机软件包 {#remove-packages}

两种模式都不卸载 Helm 与发行版软件包，因为其他软件可能在使用它们。需要将主机恢复为空白状态时，删除 `/usr/local/bin/helm`，并按发行版的方式移除其余不再需要的软件包。

### 清理 Cloudflare 资源 {#cloudflare-cleanup}

Cloudflare 上的资源独立于主机存在。确定不再重装后，在 Cloudflare 中删除：

1. 为 Felis 创建的隧道：Zero Trust → Networks → Tunnels。
2. 面板域名和管理控制台域名的 DNS 记录与 Public Hostname。
3. 管理控制台的 Access 应用。

## 重新安装 {#reinstall}

卸载后按[安装与部署](/guide/deployment#install)运行安装命令即可重新安装。重新安装创建一套全新的安装：生成新的密钥与空数据库，并输出新的一次性设置链接，须重新完成[网页初始化](/guide/deployment#setup-wizard)。账户、服务器与世界不会自动恢复。
