---
title: 环境要求
description: Felis 主机支持的操作系统、硬件规划、磁盘、网络、DNS 与时间要求。
---

# 环境要求 {#requirements}

本页面向规划 Felis 主机的管理员，列出支持的操作系统、应准备的 CPU、内存与磁盘、Felis 使用的端口、网段与 DNS 记录，以及对地址和时钟的要求。安装步骤见[安装与部署](/guide/deployment#install)。

## 支持的主机 {#supported-hosts}

Felis 默认安装在单台 Linux 主机上。将游戏服务器分布到多台机器为可选功能，见[多机部署](/guide/distributed#overview)。

主机须满足：

- 64 位 x86（`x86_64`）或 ARM（`aarch64`）处理器，不支持 32 位主机；
- 以 systemd 作为 init 系统，并启用 k3s 所需的内存 cgroup 控制器；
- 具有 root 权限；
- 提供 `curl`、`tar` 与 `sha256sum`。

安装器只下载并安装 k3s、Helm 与 `felis` 命令，其余组件均以容器运行在 k3s 中，因此对发行版的包管理器没有要求。Ubuntu 24.04 LTS（x86_64）与 CentOS Stream 9（aarch64，启用 firewalld 且 SELinux 为 enforcing）为参考平台。在启用 SELinux 的 Red Hat 系或 SUSE 系主机上，k3s 安装脚本另外安装 k3s-selinux。

PostgreSQL 以 `felis-postgres` Deployment 运行在 k3s 中，数据保存在持久卷上。主机上已安装 k3s 服务端时，安装器复用该集群，在其中添加 Felis 的命名空间。在 Raspberry Pi 上启用内存 cgroup 控制器，须在 `/boot/firmware/cmdline.txt` 中添加 `cgroup_memory=1 cgroup_enable=memory` 并重启。

## 资源规划 {#sizing}

### 平台自身的资源占用 {#platform-usage}

平台空闲时的大致内存占用：

| 组件 | 内存 |
| --- | --- |
| k3s（API server、控制器、调度器、kubelet） | 约 370 MiB |
| k3s 的 containerd 及 Pod shim | 约 170 MiB |
| CoreDNS 及 local-path 存储供应器 | 约 105 MiB |
| 游戏代理 Velocity（空闲时；随玩家增加） | 约 175 MiB |
| felis-api、felis-operator | 合计约 85 MiB |
| 镜像仓库 | 约 25 MiB |
| PostgreSQL | 约 40 MiB，另有页面缓存 |
| **基础设施合计** | **约 1 GB** |

系统服务器另计：登录空间（Limbo，实际占用约 0.16 GB）和可选的正式大厅（Paper，启用时实际占用约 0.7–0.85 GB）。安装时带 `--accept-eula` 即同意 Minecraft EULA 并启动正式大厅；否则大厅保持停用，可在安装后于[玩家进入策略](/guide/players#entry-policy)中随时开关。每台游戏服务器另需其所有者分配的内存：Pod 的 limit 等于 request，Java 堆大小据此计算。每位用户可用的内存受配额限制（见[配额](/guide/administration#quotas)）。

### 配置建议 {#recommendations}

| 同时在线玩家 | 同时运行的游戏服务器 | CPU | 内存 | 游戏代理堆内存 |
| --- | --- | --- | --- | --- |
| 不超过 20 | 1–2 台小型服务器 | 2 vCPU | 4 GB + 2 GB swap | 512M（默认） |
| 不超过 100 | 3–5 台 | 4 vCPU | 8–16 GB | 1G |
| 不超过 300 | 5–10 台 | 8 vCPU | 16–32 GB | 2G |
| 300 以上 | 更多 | 8 vCPU 以上 | 32 GB 以上 | 3G–4G |

玩家数为规划估算值：Minecraft 服务器的开销主要取决于玩家行为（视距、红石、模组）。内存按以下方式估算：基础设施约 1 GB，登录空间约 0.2 GB（启用正式大厅时合计约 1 GB），加上预计同时运行的各服务器内存之和，再增加四分之一供页面缓存和 PostgreSQL 使用。

部分云厂商的系统镜像将 `vm.swappiness` 设为 0，此时内核在内存耗尽前不使用交换空间，主机会因反复回收页面缓存而失去响应。启用交换空间的主机应将该值保持为内核默认值 60。

### 小内存主机 {#small-hosts}

在系统可见内存约 1.6 GiB 的 2 GB 云主机上，平台空载后剩余的内存不足以运行一台 Paper 服务器：服务器启动时主机持续换页，平台随之失去响应。因此，单节点安装中主机内存低于 3.5 GiB 时只运行平台：面板与 API 拒绝新建游戏服务器（错误码 `host_too_small`），已有服务器不受影响。运行游戏服务器需要至少 4 GB 内存的主机（见[配置建议](#recommendations)），或在[多机部署](/guide/distributed)中添加工作节点。该判断依据主机的实际内存，主机增加内存后即可新建服务器。

### 游戏代理内存 {#proxy-heap}

游戏代理（Velocity）每位玩家所需内存很少，其堆内存上限默认为 `512M`。代理日志（`sudo k3s kubectl -n felis logs deploy/felis-velocity`）出现较长的垃圾回收停顿或 `OutOfMemoryError` 时，应调高该值。

所有者在「平台设置 → 访问与安全」的「游戏代理」中修改内存上限，格式为 `<n>M` 或 `<n>G`，取值 256M 至 4G。修改以 `platform.host.host-settings` 记入审计日志。在面板中设置的值优先于 Helm 参数 `velocity.xmx`（见[Helm 参数](/reference/configuration#helm-values)），升级与重新运行安装器后保留。

::: warning 注意
修改内存上限会重启游戏代理，所有在线玩家都会被断开。请在玩家较少时操作。
:::

## 磁盘 {#disk}

磁盘至少准备 **40 GB**；世界和自定义镜像增多后，建议 60 GB 以上。世界、世界归档、数据库、镜像仓库、上传内容和容器镜像都存放在 `/var/lib/rancher/k3s` 下，共用同一个文件系统，卷的申请容量不会强制生效。如需将这些数据与系统盘分开，可将 `/var/lib/rancher/k3s` 放到独立磁盘上（见[将数据迁移到独立磁盘](/operations/storage#move-data)）。

各部分占用的空间以及之后的扩容方法，见[存储与磁盘](/operations/storage#disk-layout)。

## 网络 {#network}

### 端口 {#ports}

| 端口 | 协议 | 用途 | 访问来源 |
| --- | --- | --- | --- |
| 25565 | TCP | 游戏代理，玩家由此连接 | 玩家 |
| 30443 | TCP | 面板和 API（HTTPS） | 面板用户，或面板前方的反向代理；由 Cloudflare Tunnel 提供面板时不对公网开放 |
| 6443 | TCP | Kubernetes API（k3s） | 本机及其 Pod；多机部署中的工作节点 |
| 8472 | UDP | k3s 节点间的 VXLAN 流量 | 多机部署中的其他节点 |
| 6444、10248–10259 | TCP | k3s 的 supervisor、kubelet、kube-proxy、controller manager 和调度器 | 仅本机 |

面板的访问方式（直接访问、自有反向代理或 Cloudflare Tunnel）见[访问方式](/operations/access#access-methods)。节点之间的网络要求见[隔离与网络要求](/guide/distributed#isolation)。

### 防火墙与网段 {#firewall}

安装器在启用 firewalld 的主机上添加放行规则：开放面板端口 30443/tcp 与游戏端口 25565/tcp，并将 k3s 的 Pod 网段和 Service 网段加入 trusted 区域。6443/tcp 与 8472/udp 保持对公网关闭，加入远程工作节点前用 `sudo felis node allow-peer <工作节点地址>` 放行。未启用 firewalld 时，安装器给出警告，须自行在防火墙中放行相同的流量；主机前方的其他防火墙也须放行。

k3s 使用 `10.42.0.0/16` 作为 Pod 网段，`10.43.0.0/16` 作为 Service 网段。主机地址及其路由的网络必须位于这两个网段之外，常见冲突来自 Docker 网络。覆盖范围更大的路由（例如 `10.0.0.0/8` VPN）会使主机无法访问这两个网段内的地址。

### 出站访问 {#outbound}

主机须能直接或经 `https_proxy` 以 HTTPS 访问安装所需的下载源，清单见[离线环境](/guide/deployment#offline-install)。安装完成后，以下任务仍需访问外网：

| 任务 | 访问内容 |
| --- | --- |
| 构建工具同步（`felis-build-tools`） | 服务器所需的 Java 运行时与漏洞扫描数据库 |
| 版本检查（`felis-update-check`） | GitHub 上的 Felis 发布版信息 |
| 创建或更新服务器 | 服务端核心与所选版本的下载源 |

为进行时间同步，还须放行出站 UDP 123（见[时间同步](#time-sync)）。

## DNS {#dns}

Felis 的全部服务都位于同一个根域名下，根域名在网页初始化的「访问方式」步骤中设置，之后可在面板中更换（见[更换根域名](/operations/access#change-domain)）。未设置根域名时，通过主机地址访问面板与游戏。

| 名称 | 用途 |
| --- | --- |
| `<name>.<root>` | 玩家连接各游戏服务器时使用的地址 |
| `console.<root>` | 面板 |
| `op.console.<root>` | 管理控制台 |

使用自有域名时，为 `<root>`、`*.<root>`、`console.<root>` 和 `op.console.<root>` 创建指向主机的记录。通配符记录不覆盖三级名称 `op.console.<root>`，须为其单独创建记录。由 Cloudflare Tunnel 提供面板时，只需让 `<root>` 和 `*.<root>` 指向主机。玩家的加入方式见[玩家接入](/guide/players#joining)。

## 固定地址 {#static-address}

安装与主机的地址绑定：k3s 节点使用安装时的地址；安装器把主机与各节点的全部地址写入游戏服务器的出站拒绝列表，使游戏服务器无法访问主机。安装前应为主机设置静态地址或 DHCP 保留。主机地址变化后，重新运行安装命令，使出站拒绝列表包含新地址。安装器将 k3s 节点名固定为安装时的主机名（`/etc/rancher/k3s/config.yaml.d/05-node-name.yaml`），此后修改主机名不影响节点。节点名固定之前修改过主机名、k3s 已以新名称注册节点时，重新运行安装命令：单控制节点的安装恢复使用原节点名，并删除以新名称注册的节点；即使主机名此后又改回原名，安装器也按 k3s 实际运行的节点名判断。

## 公网地址 {#public-address}

玩家与浏览器通过主机的公网 IPv4 地址访问主机。云主机自身的地址通常为私有地址（位于 `10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16` 或 `100.64.0.0/10`），由云服务商将公网地址转发到该地址；家庭或办公网络中的主机由路由器的端口转发提供公网访问。此时须在云服务商的安全组或路由器中转发游戏端口 25565 与面板端口 30443，并在域名记录中填写公网地址。

## 时间同步 {#time-sync}

主机时钟必须由 NTP 同步。登录验证码和会话按时钟过期，时钟偏差过大还会导致证书校验失败。

- 启用发行版自带的时间同步服务，例如 `timedatectl set-ntp true` 或 chrony。
- 放行出站 UDP 123；防火墙丢弃该流量时，时钟将无法同步。
- 可用 `timedatectl`（应显示 `System clock synchronized: yes` 和 `NTP service: active`）检查同步状态。
