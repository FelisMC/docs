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

### 选项 {#uninstall-options}

| 选项 | 说明 |
| --- | --- |
| `--purge` | 删除 Felis 的全部数据。k3s 中只有 Felis 时，同时卸载 k3s |
| `--keep-k3s` | 与 `--purge` 一起使用，删除数据但保留 k3s |
| `--remove-k3s` | 卸载 k3s 及其中的全部程序。不附加 `--purge` 时，数据移动到 `/var/lib/felis/retained/`，仅供手动取回，重新安装时不会使用 |
| `--no-backup` | 不创建数据库备份 |
| `--yes` | 不要求确认 |

### 保留与删除的内容 {#kept-data}

| 内容 | 默认 | `--remove-k3s` | `--purge` |
| --- | --- | --- | --- |
| 世界、备份、数据库与上传内容 | 保留 | 移动到 `/var/lib/felis/retained/` | 删除 |
| 密钥与服务器配置 | 保留 | 删除 | 删除 |
| k3s | 保留 | 卸载 | 只有 Felis 使用时卸载 |
| `/var/lib/felis` | 保留 | 保留 | 删除 |
| Helm | 保留 | 保留 | 保留 |

各方式都会移除 `felis` 命令、安装器写入的 k3s 配置、安装器在 firewalld 中开放的 30443 与 25565 端口，以及安装器创建的[交换文件](/guide/requirements#swap)。交换文件中的内容超出主机的可用内存时，脚本保留该文件，并输出重启后用于移除它的命令。自行添加的交换空间保持不变。

使用 `--purge` 时，k3s 中存在其他命名空间、Helm 发布，或 `default` 命名空间中存在用户创建的对象，脚本会列出这些内容并保留 k3s。

### 卸载失败时 {#uninstall-problems}

| 现象 | 处理方法 |
| --- | --- |
| 数据库备份失败或超过 15 分钟 | 见[数据库不可用](/operations/troubleshooting#database-unavailable)，或附加 `--no-backup` |
| k3s 无法响应 | 按显示的 k3s 错误修复，或附加 `--remove-k3s` |
| 提示缺少 Helm | 安装 Helm 3.14 或更高版本后重新执行 |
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

1. 为 Felis 创建的隧道（Zero Trust → Networks → Tunnels）；
2. 面板与管理控制台域名（默认为 `console` 与 `op-console`）的 DNS 记录与 Public Hostname；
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
| 移除一台主控，平台继续运行 | 在该主控上附加 `--remove-k3s` 执行，再[移除主控](/guide/distributed#controller-ha-remove) |
| 停用整个平台，保留数据 | 在任意一台主控上执行，不附加选项 |
| 删除整个平台与全部数据 | 在每台主控上依次附加 `--purge` 执行，最后一台须使用 `--purge --remove-k3s` |

没有其他在线的主控时，`--remove-k3s` 会被拒绝，因为数据将无法再读取。

## 重新安装 {#reinstall}

使用与原来相同的通道，重新运行[安装命令](/guide/deployment#install)：

- **默认卸载后**：账户、服务器、世界与设置全部恢复，无需重新初始化。通过 Helm 修改过的参数须[重新设置](/reference/configuration#helm-values)。
- **使用 `--purge` 或 `--remove-k3s` 后**：得到一套全新的平台，须重新[完成初始化](/guide/deployment#setup-wizard)。已配置异地副本时，可以[从异地副本重建](/operations/offsite#rebuild)；下载到电脑的世界须重新[导入](/guide/import-world)。
