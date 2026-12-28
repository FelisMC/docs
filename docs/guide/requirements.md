---
title: 环境要求
description: 选择主机的配置，放行所需的端口，以及对系统、磁盘、交换空间、域名与时间同步的要求。
---

# 环境要求 {#requirements}

安装 Felis 前，按下表准备一台主机：

| 项目 | 最低要求 | 说明 |
| --- | --- | --- |
| 系统 | 64 位 Linux，使用 systemd | 推荐 Ubuntu 24.04 LTS，见[支持的系统](#supported-hosts) |
| CPU | 2 核 | 见[配置建议](#sizing) |
| 内存 | 4 GB | 低于 3.5 GiB 时无法创建游戏服务器 |
| 交换空间 | 2 GB | 主机没有交换空间时由安装器创建，见[交换空间](#swap) |
| 磁盘 | 40 GB | 世界较多时 60 GB 以上，见[磁盘](#disk) |
| 地址 | 固定的 IPv4 地址 | 见[固定地址](#static-address) |
| 入站端口 | 25565/tcp、30443/tcp | 见[端口](#ports) |

域名为可选项。没有域名时，使用主机的 IP 地址访问面板和加入游戏。

## 配置建议 {#sizing}

### 按玩家人数选择 {#recommendations}

| 同时在线玩家 | 同时运行的游戏服务器 | CPU | 内存 | 游戏代理堆内存 |
| --- | --- | --- | --- | --- |
| 不超过 20 | 1–2 台小型服务器 | 2 vCPU | 4 GB + 2 GB 交换空间 | 512M（默认） |
| 不超过 100 | 3–5 台 | 4 vCPU | 8–16 GB | 1G |
| 不超过 300 | 5–10 台 | 8 vCPU | 16–32 GB | 2G |
| 300 以上 | 更多 | 8 vCPU 以上 | 32 GB 以上 | 3G–4G |

表中数值为估算值，实际开销取决于视距、红石与模组。所需内存按以下方式计算：平台自身约 1.2 GB（启用正式大厅时约 2 GB），加上同时运行的各服务器的内存，再增加四分之一。

单台主机无法满足需求时，可以加入其他机器，见[多机部署与高可用](/guide/distributed)。

### 小内存主机 {#small-hosts}

主机内存低于 3.5 GiB 时，面板拒绝创建游戏服务器（错误码 `host_too_small`），已有的服务器不受影响。标称 2 GB 的云主机可以运行面板，但剩余内存不足以运行 Paper 服务器。增加主机内存后即可创建，无需重新安装。

### 平台自身的资源占用 {#platform-usage}

| 组件 | 空闲时的内存 |
| --- | --- |
| k3s（API server、控制器、调度器、kubelet） | 约 370 MiB |
| k3s 的 containerd 及 Pod shim | 约 170 MiB |
| CoreDNS 及 local-path 存储供应器 | 约 105 MiB |
| 游戏代理 Velocity（随玩家增加） | 约 175 MiB |
| felis-api、felis-operator | 合计约 85 MiB |
| 镜像仓库 | 约 25 MiB |
| PostgreSQL | 约 40 MiB，另有页面缓存 |
| **合计** | **约 1 GB** |
| 登录空间（Limbo） | 另约 0.16 GB |
| 正式大厅（可选，默认停用） | 另约 0.7–0.85 GB |

## 端口与防火墙 {#network}

### 端口 {#ports}

在云服务商的安全组与主机的防火墙中，对公网放行以下端口：

| 面板的访问方式 | 需要放行 |
| --- | --- |
| 直接访问（默认） | 25565/tcp、30443/tcp |
| 自有反向代理 | 25565/tcp、80/tcp、443/tcp |
| Cloudflare Tunnel | 25565/tcp |

25565/tcp 用于玩家连接游戏，30443/tcp 用于打开面板。各访问方式的区别见[选择访问方式](/operations/access#access-methods)。

为服务器添加[额外端口](/guide/server-settings#extra-ports)（例如语音聊天）时，还须放行面板显示的外部端口，范围为 30000–32767。

以下端口不得对公网开放：

| 端口 | 用途 | 允许的来源 |
| --- | --- | --- |
| 6443/tcp | Kubernetes API（k3s） | 本机；多机部署中的其他节点 |
| 8472/udp | k3s 节点间的网络流量 | 多机部署中的其他节点 |
| 2379–2380/tcp、10250/tcp | etcd 与 kubelet | 本机；主控高可用部署中的其他主控 |
| 6444/tcp、10248–10249/tcp、10256–10259/tcp | k3s 内部组件 | 仅本机 |

### 主机防火墙 {#firewall}

- **firewalld**（Rocky Linux、AlmaLinux、CentOS、RHEL、Fedora）：安装器自动放行 25565/tcp 与 30443/tcp，并信任 k3s 的内部网段，无需手动操作。规则写入连接互联网的网络接口所属的区域。使用自有反向代理时，80/tcp 与 443/tcp 须自行放行，见[使用反向代理取得证书](/operations/access#reverse-proxy)。
- **ufw**（Ubuntu、Debian）：安装器不修改 ufw。`sudo ufw status` 输出 `Status: active` 时，在安装前执行：

  ::: code-group

  ```bash [仅限 Ubuntu、Debian（ufw）]
  sudo ufw allow 25565/tcp
  sudo ufw allow 30443/tcp
  sudo ufw allow from 10.42.0.0/16
  sudo ufw allow from 10.43.0.0/16
  ```

  :::

  首次安装时，ufw 未放行 10.42.0.0/16，安装器会在更改主机之前停止，并列出所需的命令。

- **iptables 或 nftables 规则拒绝未列出的连接**（部分云服务商的系统镜像）：安装器不修改这些规则，并输出须放行的端口与网段。
- **未启用防火墙**：主机上无需操作，但仍须在云服务商的安全组中放行端口。安装器提示的 6443/tcp 与 8472/udp 仅与多机部署有关。

加入工作节点前，须在主控与该节点之间放行 6443/tcp 与 8472/udp，ufw 与 firewalld 的命令见[接入工作节点](/guide/distributed#add-workers)。

k3s 使用 `10.42.0.0/16` 与 `10.43.0.0/16` 两个内部网段。主机地址、Docker 网络与 VPN 路由须避开这两个网段，否则主机无法访问平台组件。

### 公网地址 {#public-address}

云主机的网卡通常只有私有地址，公网 IP 由云服务商转发。安装器在阿里云、腾讯云、AWS、Google Cloud 与 Azure 的主机上自动读取公网 IP，并用于设置链接与面板地址。其他云服务商的主机须在安装命令中附加 `--public-ip <公网 IP>`，见[安装选项](/guide/deployment#installer-variables)。安装器未能读取公网 IP 时，设置链接中显示私有地址，此时附加 `--public-ip <公网 IP>` 重新运行安装命令，再执行 `sudo felis setup-link` 获取新链接。使用[主控高可用](/guide/distributed#controller-ha)时，安装器不读取公网 IP，须附加 `--public-ip` 或设置域名。

主机位于家庭或办公网络且需要从外网访问时，在路由器中将 25565/tcp 与 30443/tcp 转发到该主机，并[确认宽带具有公网 IPv4 地址](/guide/faq#no-public-ip)。

### 固定地址 {#static-address}

安装前为主机设置静态地址或 DHCP 保留。k3s 与网络隔离规则使用安装时的主机地址，地址变化后须重新运行安装命令，见[主机地址发生变化](/operations/troubleshooting#host-address-changed)。安装后修改主机名不影响 Felis。

### 出站访问 {#outbound}

主机须能通过 HTTPS 访问安装所需的下载源，清单见[离线环境](/guide/deployment#offline-install)。无法直接访问 GitHub 或 Docker Hub 时，见[通过代理安装](/guide/deployment#proxy)。安装完成后，创建服务器、同步 Java 运行时与检查更新仍需访问外网，时间同步需要出站 UDP 123。

## 磁盘 {#disk}

至少准备 40 GB。世界、备份、数据库与容器镜像都存放在 `/var/lib/rancher/k3s` 下，共用同一个文件系统。

- 世界较多、保留备份较久或使用自定义镜像时，准备 60 GB 以上。
- 需要将数据与系统盘分开时，在安装前将 `/var/lib/rancher/k3s` 放到独立磁盘，或安装后[迁移数据](/operations/storage#move-data)。

各部分占用的空间与扩容方法见[存储与磁盘](/operations/storage#disk-layout)。

## 交换空间 {#swap}

交换空间有两个用途：避免内存紧张时主机失去响应，以及存放休眠服务器的内存（休眠是默认的[空闲处理](/guide/server-power#idle)方式）。空间不足时，空闲的服务器改为停止。

休眠另外要求 Linux 5.19 或更高版本的内核，RHEL 9 及其衍生发行版自带的内核同样支持。Debian 11 的内核与 Ubuntu 22.04 的标准内核低于此版本，空闲的服务器改为停止；Ubuntu 22.04 可以改用 HWE 内核。`uname -r` 显示当前的内核版本。

主机没有交换空间，或只有内存压缩设备 zram（Fedora 的默认设置）时，安装器创建交换文件 `/var/lib/felis/swap/swapfile`，并在开机时自动启用。其大小等于主机的内存，且不超过可用磁盘空间的一半；磁盘中另外保留总容量的五分之一，不少于 10 GiB。磁盘空间不足以创建 2 GiB 的交换文件时，安装器跳过此步骤并给出提示。

已有交换分区或交换文件的主机保持原样。安装时附加 `--no-swap` 可以停用此功能，之后的升级同样不创建交换文件。

### 自行添加交换空间 {#manual-swap}

需要指定大小或使用其他磁盘时，在安装前自行添加。所需的大小不小于会同时休眠的服务器的内存之和，且不低于 2 GB：

| 主机 | 会休眠的服务器 | 建议大小 |
| --- | --- | --- |
| 4 GB 内存 | 一台 2 GB 的服务器 | 4 GB |
| 8 GB 内存 | 两台 3 GB 的服务器 | 8 GB |
| 任意 | 不使用休眠 | 2 GB |

先检查现有的交换空间：

```bash
sudo swapon --show
```

没有输出，或只列出 `/dev/zram` 开头的设备时，创建交换文件。命令取决于根目录的文件系统，使用以下命令查看：

```bash
stat -f -c %T /
```

输出为 `btrfs` 时使用「btrfs」中的命令，其他情况使用「ext4、XFS」中的命令。两者都创建 4 GB 的交换文件，并在开机时自动启用。需要其他大小时，修改其中的 `4G` 或 `4g`：

::: code-group

```bash [ext4、XFS]
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

```bash [btrfs]
sudo btrfs subvolume create /swap
sudo btrfs filesystem mkswapfile --size 4g /swap/swapfile
sudo swapon /swap/swapfile
echo '/swap/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

:::

btrfs 的命令需要 btrfs-progs 6.1 或更高版本。

部分云服务商的系统镜像将 `vm.swappiness` 设为 0，使交换空间不起作用。安装器将其恢复为内核默认值 60。使用 `--no-swap` 安装时须自行检查：

```bash
sudo sysctl vm.swappiness
```

结果为 0 时执行：

```bash
echo 'vm.swappiness = 60' | sudo tee /etc/sysctl.d/99-zz-swappiness.conf
sudo sysctl -p /etc/sysctl.d/99-zz-swappiness.conf
```

## 域名（可选） {#dns}

使用自有域名时，在域名服务商处添加以下 DNS 记录，全部指向主机的公网 IP：

| 类型 | 主机记录 | 记录值 | 用途 |
| --- | --- | --- | --- |
| A | `@` | 主机的公网 IP | `<根域名>`，未指定服务器时的游戏地址，进入[默认服务器](/guide/player-entry#single-server) |
| A | `*` | 主机的公网 IP | `*.<根域名>`，各服务器的地址，例如 `survival.example.com` |
| A | `console` | 主机的公网 IP | `console.<根域名>`，面板 |
| A | `op.console` | 主机的公网 IP | `op.console.<根域名>`，管理控制台。添加 `console` 记录后，通配符不再覆盖这一级，须单独添加。 |

以 `mc.example.com` 这类子域名作为根域名时，在 `example.com` 中添加的主机记录为 `mc`、`*.mc`、`console.mc` 与 `op.console.mc`。

域名在网页初始化或面板中设置，步骤见[设置或更换根域名](/operations/access#change-domain)。使用中国大陆的云主机时，域名须先完成 ICP 备案，见[选择访问方式](/operations/access#access-methods)。

使用 Cloudflare 的 DNS 时，上述记录的代理状态须设为「仅 DNS」。`console` 与 `op.console` 只有在使用 Cloudflare Tunnel 或 443 端口的反向代理时才可以经过 Cloudflare 的代理。由 Cloudflare Tunnel 提供面板时，只有 `<根域名>` 与 `*.<根域名>` 指向主机。接入隧道期间还需要 `op.console.<根域名>`，见[接入隧道](/operations/access#cloudflare-panel)。

## 时间同步 {#time-sync}

验证码、会话与证书均依赖准确的时间。使用 `timedatectl` 检查，应显示 `System clock synchronized: yes`。未同步时启用系统自带的时间同步：

```bash
sudo timedatectl set-ntp true
```

防火墙限制出站流量时，放行 UDP 123。时间未同步时，安装器显示警告并继续安装。

## 支持的系统 {#supported-hosts}

主机须满足：

- 64 位 x86（`x86_64`）或 ARM（`aarch64`）处理器；
- 以 systemd 作为 init 系统；
- 使用 cgroup v2，并启用内存控制器。`stat -f -c %T /sys/fs/cgroup` 应输出 `cgroup2fs`；
- 具有 root 权限；
- 提供 `curl`、`tar` 与 `sha256sum`。

安装器在更改主机之前检查 cgroup v2 与内存控制器，不满足时停止并说明处理方法。内存或磁盘低于最低要求时，安装器显示警告并继续安装。

Ubuntu 22.04、Debian 11、Rocky Linux 9、AlmaLinux 9、CentOS Stream 9、RHEL 9 及各自更高的版本默认使用 cgroup v2。Rocky Linux 8 等 Red Hat 系 8 版默认使用 cgroup v1，k3s 无法启动，须先升级系统。

Ubuntu 24.04 LTS（x86_64）与 CentOS Stream 9（aarch64，启用 firewalld 与 SELinux）为参考平台。安装器不检查发行版版本，其他较新的发行版通常也可使用。在启用 SELinux 的 Red Hat 系或 SUSE 系主机上，k3s 安装脚本另外安装 k3s-selinux。

主机上已有 k3s、Helm、Docker 等软件时，见[已有软件的主机](/guide/deployment#existing-software)。

### Rocky Linux、AlmaLinux、CentOS 与 RHEL {#red-hat-family}

最小化安装的系统可能没有 `tar`，安装 Felis 前执行：

```bash
sudo dnf install -y tar
```

10 版将 k3s 所需的部分内核模块放在单独的软件包中，还须安装该软件包并重启主机：

```bash
sudo dnf install -y kernel-modules-extra
sudo reboot
```

正在运行的内核缺少这些模块时，安装器在改动主机之前停止，并给出以上命令。工作节点同样适用。

### Debian 与 Ubuntu {#debian}

以 root 登录的 Debian 可能没有安装 `sudo` 或 `curl`，执行安装命令时提示 `command not found`。安装 Felis 前，以 root 身份执行：

```bash
apt update && apt install -y sudo curl
```

Ubuntu 桌面版可能没有安装 `curl`，执行：

```bash
sudo apt update && sudo apt install -y curl
```

### Raspberry Pi {#raspberry-pi}

在 Ubuntu 或 Raspberry Pi OS（基于 Debian 12 及更高版本）中，编辑 `/boot/firmware/cmdline.txt`，在唯一一行的末尾添加 `cgroup_memory=1 cgroup_enable=memory`，然后重启。

## 调整游戏代理内存 {#proxy-heap}

游戏代理（Velocity）的堆内存上限默认为 512M。玩家较多，或代理日志（`sudo felis logs velocity`）出现 `OutOfMemoryError` 时调高：

1. 打开「平台设置 → 访问与安全」，找到「游戏代理」。
2. 填写「内存上限」，格式为 `<n>M` 或 `<n>G`，范围为 256M 至 4G，选择「应用」。

::: warning 注意
修改内存上限会重启游戏代理，断开所有在线玩家。
:::

面板中的设置优先于 Helm 参数 `velocity.xmx`，升级后保留。
