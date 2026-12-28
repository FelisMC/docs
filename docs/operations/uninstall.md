---
title: 卸载与重装
description: 选择卸载方式，保存需要保留的数据，从主机或工作节点上卸载 Felis，以及卸载后重新安装。
---

# 卸载与重装 {#uninstall-and-reinstall}

## 选择卸载方式 {#choose}

| 目的 | 命令选项 | 世界与账户 |
| --- | --- | --- |
| 暂时停用，或准备在同一主机上重新安装 | 不附加选项 | 保留，重新安装后恢复 |
| 彻底删除 Felis 与全部数据 | `--purge` | 永久删除 |
| 从集群中移除一台工作节点 | 见[卸载工作节点](#uninstall-worker) | 须先迁移 |

更换主机时，先按[更换主机](/operations/offsite#move-host)在新主机上恢复，再卸载旧主机。

## 保存数据 {#before-uninstall}

使用 `--purge` 或 `--remove-k3s` 之前，按需要选择：

- **只保留世界**：在各服务器的「备份」标签页中选择「导出世界」，见[下载备份](/guide/server-backups#download)。
- **保留账户、服务器与世界**：配置[异地副本](/operations/offsite#offsite-configure)并完成一次同步。重新安装后，可以从异地副本重建。

## 卸载 {#uninstall}

::: code-group

```bash [保留数据]
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --yes
```

```bash [删除全部数据]
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --purge
```

:::

脚本先列出将要移除的内容。使用 `--purge` 时，须输入 `purge` 确认。

::: danger `--purge` 无法撤销
该选项删除全部世界、备份与账户。执行前确认已[保存数据](#before-uninstall)。
:::

保留数据的卸载先创建一份数据库备份，再停止全部服务器并保存世界。备份失败时，脚本停止，不移除任何内容，服务器继续运行；确认不需要该备份时，附加 `--no-backup` 重新执行。

`--purge` 中断后，重新执行同一条命令，脚本会删除剩余的内容。

v0.1.0 与 2026-12-12 之前的开发快照不支持保留数据的卸载，脚本会停止并保持原状。先重新运行[安装命令](/operations/upgrade#update)升级 Felis，再卸载。

### 选项 {#uninstall-options}

| 选项 | 说明 |
| --- | --- |
| `--purge` | 删除 Felis 的全部数据。k3s 中只有 Felis 时，同时卸载 k3s |
| `--keep-k3s` | 与 `--purge` 一起使用，删除数据但保留 k3s |
| `--remove-k3s` | 卸载 k3s 及其中的全部程序。不附加 `--purge` 时，数据移动到 `/var/lib/felis/retained/`，仅供[手动取回](#retained-worlds)，重新安装时不会使用 |
| `--no-backup` | 不创建数据库备份 |
| `--yes` | 不要求确认 |

集群中有多台 k3s 服务器时，`--remove-k3s` 只卸载本机的 k3s，并输出在其他服务器上删除本机节点的命令。不附加 `--purge` 时，对 Felis 的影响取决于存储卷的位置：

- 存储卷位于 Longhorn（例如使用[主控高可用](/guide/distributed#controller-ha)）：Felis 在其他服务器上继续运行。本机上的用户服务器保存世界并停止，其存储卷移动到 `/var/lib/felis/retained/`，仅供[手动取回](#retained-worlds)。需要继续使用这些服务器时，先将其[迁移](/guide/distributed#migrate-server)到其他节点。
- 存储卷位于服务器的本机磁盘：Felis 从整个集群中移除，全部游戏服务器保存世界并停止。

附加 `--purge` 时，先删除整个集群中 Felis 的命名空间与存储卷；使用主控高可用时，脚本随后列出其余主控，须在这些主控上逐台执行，见[卸载高可用集群](#uninstall-ha)。

集群中只有一台主控并有工作节点时，在主控上卸载 k3s 后，工作节点失去主控，须在每台工作节点上再执行一次脚本。所需的命令在卸载结束时列出：

- 附加 `--purge`：工作节点上的存储卷先通过集群删除，工作节点上使用 `--purge --remove-k3s`。
- 不附加 `--purge`：工作节点上的服务器同时停止，世界留在工作节点上，工作节点上使用 `--remove-k3s`。

脚本只处理所在主机的 k3s，环境变量 `KUBECONFIG` 不起作用。

### 保留与删除的内容 {#kept-data}

| 内容 | 默认 | `--remove-k3s` | `--purge` |
| --- | --- | --- | --- |
| 世界、备份、数据库与上传内容 | 保留 | 移动到 `/var/lib/felis/retained/` | 删除 |
| 密钥与服务器配置 | 保留 | 删除 | 删除 |
| k3s | 保留 | 卸载 | 只有 Felis 使用时卸载 |
| `/var/lib/felis` | 保留 | 保留 | 删除 |
| Helm | 保留 | 保留 | 保留 |

各方式都会移除 `felis` 命令、安装器写入的 k3s 配置、安装器在 firewalld 各区域中为面板与游戏开放的端口（默认为 30443 与 25565），以及安装器创建的[交换文件](/guide/requirements#swap)。交换文件中的内容超出主机的可用内存时，脚本保留该文件，并输出重启后用于移除它的命令。自行添加的交换空间，以及首次安装前已在 firewalld 中开放的端口保持不变。

`--purge` 同时删除先前使用 `--remove-k3s` 时保存在 `/var/lib/felis/retained/` 中的存储卷。仍需要其中的世界时，先将其复制到其他位置。

使用 `--purge` 时，k3s 中存在其他命名空间、Helm 发布，`default` 命名空间中存在用户创建的对象，或集群中有未通过[主控高可用](/guide/distributed#controller-ha)加入的 k3s 服务器，脚本会列出这些内容并保留 k3s。

游戏服务器的命名空间由管理员创建，或通过 Helm 参数改用 `minecraft` 以外的名称时，`--purge` 停止其中的服务器，并保留该命名空间、服务器与存储卷。不再需要时，须手动删除该命名空间。

### 卸载失败时 {#uninstall-problems}

| 现象 | 处理方法 |
| --- | --- |
| 数据库备份失败或超过 15 分钟 | 见[数据库不可用](/operations/troubleshooting#database-unavailable)，或附加 `--no-backup` |
| k3s 无法响应 | 按显示的 k3s 错误修复，或附加 `--remove-k3s` |
| 提示缺少 Helm | 安装 Helm 3.14 或更高版本后重新执行 |
| 提示命名空间 `felis` 中存在并非由 Felis 创建的内容 | `--purge` 会删除整个命名空间。先将列出的内容移至其他命名空间，或不附加 `--purge` 卸载 |
| `this version of Felis cannot be uninstalled with its data kept` | 当前版本不支持保留数据的卸载。重新运行安装命令升级 Felis（没有更新的发布版本时附加 `--dev`）后再卸载，或[保存数据](#before-uninstall)后附加 `--purge` |
| `game servers in … still run` | 游戏服务器尚未停止，k3s 保留至世界保存完成。检查列出的 Pod，再执行同一条命令。提示中还包含不保存世界而直接结束服务器的命令 |
| `some volumes are not deleted yet` | 存储卷所在的节点离线。节点恢复后自动删除，使用 `sudo k3s kubectl get pv` 确认 |
| `k3s still holds what is named above` | 部分命名空间、存储卷或资源定义未能删除。使用提示中的选项重新执行 |
| `… takes no new Pods now` | 脚本在主机停止接受新的 Pod 之后中止。解决上方显示的错误后执行同一条命令；需要将该主机留在集群中时，执行 `sudo k3s kubectl uncordon <节点名>` |
| `removing k3s here would leave … controllers running` | 在线的主控须超过半数，否则集群停止运行；正在卸载 k3s 的主控计为离线。先恢复提示中的主控（已停止调度的主控执行 `sudo k3s kubectl uncordon <节点名>`），以 `sudo k3s kubectl delete node <节点名>` 删除不再使用的主控，或先增加一台主控 |
| `the node … is another host of this cluster` | 集群中另一台主机使用相同的名称，本机从未成功加入。使用 `sudo hostnamectl set-hostname <新名称>` 更改本机名称，以原来的选项重新运行安装命令，然后再卸载 |
| 提示没有其他在线的主控，`--remove-k3s` 被拒绝 | 存储卷位于 Longhorn，卸载 k3s 后数据无法读取。不附加 `--remove-k3s` 执行，或[保存数据](#before-uninstall)后附加 `--purge` |
| 提示 `/var/lib/felis` 的可用空间不足 | `--remove-k3s` 须将存储卷复制到另一个文件系统。清理该文件系统，或[保存数据](#before-uninstall)后附加 `--purge` |
| 提示安装器或卸载脚本正在运行 | 等待其结束后重新执行 |
| 提示手动删除 `registry.felis.svc:5000` | 该文件包含其他镜像源。编辑 `/etc/rancher/k3s/registries.yaml`，删除该项，再重启 k3s |

## 清理其他内容 {#remove-packages}

脚本保留 Helm 与系统软件包，因为其他程序可能正在使用。不再需要 Helm 时，删除 `/usr/local/bin/helm`，以及指向它的链接 `/usr/bin/helm`。

### 主机防火墙的规则 {#firewall-cleanup}

使用 firewalld 时，脚本自动移除安装器添加的规则。使用 ufw 时，规则由管理员添加，须自行删除：

::: code-group

```bash [仅限 Ubuntu、Debian（ufw）]
sudo ufw delete allow 25565/tcp
sudo ufw delete allow 30443/tcp
```

:::

k3s 已一并卸载时，再删除内部网段的规则。k3s 仍保留时，这两条规则须继续存在：

::: code-group

```bash [仅限 Ubuntu、Debian（ufw）]
sudo ufw delete allow from 10.42.0.0/16
sudo ufw delete allow from 10.43.0.0/16
```

:::

### Cloudflare 资源 {#cloudflare-cleanup}

使用过 Cloudflare Tunnel 且不再重新安装时，在 Cloudflare 中删除：

1. 为 Felis 创建的隧道（Networking → Tunnels）；
2. 面板与管理控制台域名（默认为 `console` 与 `op-console`）的 DNS 记录与 Published application；
3. 管理控制台的 Access 应用。

## 卸载工作节点 {#uninstall-worker}

1. 将该节点上的服务器[迁移](/guide/distributed#migrate-server)到其他节点。节点已无法恢复时，使用[手动故障切换](/guide/distributed#manual-failover)，并跳过第 2 步。
2. 在工作节点上执行：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --remove-k3s --yes
   ```

3. 在主控上删除该节点：

   ```bash
   sudo k3s kubectl delete node <节点名>
   ```

4. 在主控上，按主控的防火墙移除为该节点添加的放行规则：

   ::: code-group

   ```bash [firewalld（Rocky、CentOS、Fedora 等）]
   sudo felis node revoke-peer <工作节点地址>
   ```

   ```bash [ufw（Ubuntu、Debian）]
   sudo ufw delete allow from <工作节点地址> to any port 6443 proto tcp
   sudo ufw delete allow from <工作节点地址> to any port 8472 proto udp
   ```

   :::

## 卸载高可用集群 {#uninstall-ha}

以下内容仅适用于[主控高可用](/guide/distributed#controller-ha)：

| 目的 | 操作 |
| --- | --- |
| 移除一台主控，平台继续运行 | 将该主控上的用户服务器[迁移](/guide/distributed#migrate-server)到其他节点，在该主控上附加 `--remove-k3s` 执行，再[移除主控](/guide/distributed#controller-ha-remove)。其余在线的主控须超过半数。脚本先将平台移至其他主控，再停止 k3s，期间面板可能有数分钟无法使用 |
| 停用整个平台，保留数据 | 在任意一台主控上执行，不附加选项 |
| 删除整个平台与全部数据 | 在每台主控上依次附加 `--purge` 执行，最后一台须使用 `--purge --remove-k3s` |

没有其他在线的主控时，不附加 `--purge` 的 `--remove-k3s` 会被拒绝，因为数据将无法再读取。

## 重新安装 {#reinstall}

使用与原来相同的通道，重新运行[安装命令](/guide/deployment#install)。结果取决于卸载方式：

- **默认卸载后**：账户、服务器、世界与设置全部恢复，无需重新初始化。原安装使用 [`FELIS_NAMESPACE`](/guide/deployment#installer-variables) 指定了命名空间时，须指定相同的值。通过 Helm 修改过的参数须[重新设置](/reference/configuration#helm-values)。卸载中途停止后重新运行安装命令，结果相同。平台包含工作节点时，镜像仓库的地址可能改变，安装器会列出须处理的工作节点与命令，在每台工作节点上执行该命令，工作节点无需重新加入；使用主控高可用时，还须在每台主控上重新运行安装命令。
- **使用 `--purge` 或 `--remove-k3s` 后**：得到一套全新的平台，须重新[完成初始化](/guide/deployment#setup-wizard)。已配置异地副本时，可以[从异地副本重建](/operations/offsite#rebuild)；下载到电脑的世界须重新[导入](/guide/import-world)。使用 `--remove-k3s` 时保留在主机上的世界，见[取回保留的世界](#retained-worlds)。

### 取回保留的世界 {#retained-worlds}

使用 `--remove-k3s` 且不附加 `--purge` 卸载后，每台服务器的文件位于 `/var/lib/felis/retained/` 下名称以 `world-<服务器>-0` 结尾的目录中，`<服务器>` 为服务器的[标识](/guide/glossary#servers)。服务器原来位于工作节点时，在该工作节点上执行以下命令。取回之前不要使用 `--purge`，它会删除这些目录。

1. 列出保留的目录：

   ```bash
   sudo find /var/lib/felis/retained -maxdepth 2 -name '*_world-*'
   ```

2. 将服务器的目录打包，`<目录>` 为第 1 步列出的完整路径。第二条命令应列出世界目录中的 `level.dat`：

   ```bash
   sudo tar -czf /root/<服务器>.tar.gz -C <目录> .
   sudo tar -tzf /root/<服务器>.tar.gz | grep 'level\.dat$'
   ```

3. 将压缩包下载到电脑，按[从下载的备份恢复](/guide/server-backups#restore-download)放入新平台中的服务器。
