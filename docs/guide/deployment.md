---
title: 安装
description: 在 Linux 主机上安装 Felis，打开设置链接完成初始化，检查安装结果，以及安装器的参数。
searchWords:
  proxy: 国内 大陆 镜像源 下载慢 下载失败 连不上 GitHub Docker Hub 安装超时
---

# 安装 {#deployment}

Felis 通过一条命令安装到 Linux 主机，随后在浏览器中完成初始化。本页包含安装的全部步骤与选项；从准备主机到进入第一台服务器的完整示例，见[快速开始](/guide/quick-start)。

::: danger 仅供测试
Felis 处于早期开发阶段，更新可能带来不兼容的变化或数据丢失。请在没有其他重要数据的主机上安装，切勿用于生产环境。
:::

## 准备工作 {#before-you-begin}

- 主机符合[环境要求](/guide/requirements)：64 位 Linux、至少 4 GB 内存与 40 GB 磁盘、固定的 IPv4 地址。
- 具有 root 权限，或可以执行 `sudo`。
- 云服务商的安全组已放行 25565/tcp 与 30443/tcp，见[端口](/guide/requirements#ports)。
- 主机自身的防火墙为 firewalld 或 ufw 时，由安装器自动放行，无需准备。使用其他防火墙时，见[主机防火墙](/guide/requirements#firewall)。
- 使用自有域名时，已添加 DNS 记录，见[域名](/guide/requirements#dns)。域名可在安装后再设置。
- 主机上已有 k3s、Helm 或占用上述端口的程序时，先阅读[已有软件的主机](#existing-software)。

## 执行安装 {#install}

1. 通过 SSH 登录主机，执行安装命令：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
   ```

   提示 `sudo: command not found` 或 `curl: command not found` 时，先[安装 `sudo` 与 `curl`](/guide/requirements#debian)。主机无法直接访问 GitHub 或 Docker Hub 时，见[通过代理安装](#proxy)。

2. 等待安装完成。安装器按 `[1/5]` 至 `[5/5]` 显示进度，依次检查主机、准备防火墙与交换空间、安装 k3s、部署 Felis，并等待面板就绪。网络较快时约需 3 分钟。
3. 在输出末尾找到「对公网开放」一行，确认其中列出的端口已在安全组与防火墙中放行。
4. 复制设置链接，链接位于输出的最后一行。

安装器中途停止时，先处理它给出的错误，再重新执行同一条命令。重复执行不会丢失数据或已保存的设置；所有者账户已存在时，输出末尾显示面板地址。同一台主机上，安装器与卸载脚本同一时间只能运行一个。各错误信息的处理方法见[安装器停止](/operations/troubleshooting#installer-stops)。

## 打开设置链接 {#setup-link}

设置链接形如 `https://<主机地址>:30443/setup#token=……`，30 分钟内有效，只能使用一次。

1. 检查链接中的主机地址。主流云服务商的主机显示公网 IP，见[公网地址](/guide/requirements#public-address)。显示私有地址（`10.`、`172.16`–`172.31` 或 `192.168.` 开头）且须从外网访问时，替换为主机的公网 IP，保留 `:30443/setup#token=……` 部分。与主机处于同一局域网时，保留该地址。
2. 在浏览器中打开链接。Felis 默认使用自签名证书，浏览器提示证书不受信任时，选择「高级」并继续访问。

链接过期、丢失或已使用时，生成新的链接：

```bash
sudo felis setup-link
```

未设置域名时，可以附加 `-public-host <公网 IP>`，为本次生成的链接指定地址。生成新链接后，之前未使用的链接失效。所有者已有登录方式时，该命令只显示面板地址；无法登录时，见[恢复所有者登录](/operations/owner-recovery)。

链接失效而浏览器已登录其他账户时，页面说明链接被拒绝，并提供以当前账户继续的选项；该登录状态不受影响。

页面打不开时，见[面板打不开](/operations/troubleshooting#panel-unreachable)。

## 完成初始化 {#setup-wizard}

「实例初始化」页面共有五个步骤。第一步「登录方式」为必选，其余步骤均为可选，也可以在安装后通过「平台设置」修改：

| 步骤 | 内容 | 不确定时 |
| --- | --- | --- |
| 登录方式 | 所有者的登录方式，见[下文](#owner-credentials) | 选择认证器应用（TOTP） |
| 接入与域名 | 面板的访问方式与根域名，见[域名与 HTTPS](/operations/access) | 无需操作，通过 IP 地址访问 |
| 上传存储 | 镜像投稿所上传文件的保存位置：本机磁盘或 S3 兼容存储桶，与服务器世界和备份无关，见[上传存储](/operations/storage#upload-storage) | 保持本机磁盘 |
| 运行模式与组件 | 选择团队运维模式或社区托管模式，见[选择运行模式](/guide/platform-settings#runtime-mode) | 保持团队运维模式 |
| 邮件服务 | 用于发送登录验证码与告警邮件，见[配置邮件服务](/guide/platform-settings#mail-relay) | 保持「以后再配置」 |

设置任意一种登录方式后，选择页面底部的「进入控制台」即完成初始化。需要修改其余设置时，选择「继续可选设置」。

::: warning 每个步骤须单独保存
切换步骤不保存当前步骤的更改。修改设置后，先选择该步骤中的保存按钮：「应用访问方式」「设置域名」「应用存储设置」「保存模式与组件设置」或「检查并保存」。存在未保存的更改时，离开该步骤前会显示确认对话框。
:::

在「运行模式与组件」中更改运行模式并保存时，须在对话框中确认随之改变的设置，见[选择运行模式](/guide/platform-settings#runtime-mode)。

设置域名或更改访问方式后，面板会重启，并可能改用新的地址。此时按页面提示打开新地址，使用第一步设置的认证器应用或密码登录，其余设置在「平台设置」中继续。在原地址注册的 Passkey 无法在新地址使用，更改前须先设置认证器应用或密码。

### 选择管理员登录方式 {#owner-credentials}

| 登录方式 | 要求 |
| --- | --- |
| 认证器应用（TOTP） | 手机上的认证器应用 |
| 密码登录 | 至少 12 个字符 |
| 邮箱验证码 | 已配置邮件服务 |
| Passkey | 已设置域名，并使用浏览器信任的证书。通过 IP 地址打开页面时标注为「需要域名」，无法注册 |

建议至少配置两种，以免丢失其中一种后无法登录。之后可在「账户」页面增加或更换，见[所有者与管理员的登录方式](/guide/administration#staff-sign-in)。

## 检查安装结果 {#verify-install}

1. 在主机上查看各组件的状态。组件的 Pod 应为 `Running`，数据库备份、版本检查等一次性任务的 Pod 显示为 `Completed`：

   ```bash
   sudo felis status
   ```

2. 在浏览器中打开下表中的管理控制台，以所有者身份登录。
3. 使用 Minecraft Java 版连接 `<主机地址>:25565`。尚未创建服务器时，连接会被拒绝并显示原因，这表示游戏端口可以访问。

| 用途 | 使用 IP 地址 | 使用域名 |
| --- | --- | --- |
| 管理控制台（所有者、管理员） | `https://<主机地址>:30443` | `https://op.console.<根域名>:30443` |
| 面板（其他账户） | `https://<主机地址>:30443` | `https://console.<根域名>:30443` |
| 加入游戏 | `<主机地址>` | `<子域名>.<根域名>`，显示在服务器页面顶部 |

使用反向代理或 Cloudflare Tunnel 时，使用域名的面板地址不带 `:30443`。发现问题时，见[安装与平台故障](/operations/troubleshooting#first-steps)。

## 后续步骤 {#next-steps}

1. [创建服务器](/guide/create-server#create-server)。
2. 没有域名且有多台服务器时，[指定默认服务器](/guide/player-entry#single-server)，决定玩家使用 IP 地址连接时进入哪一台。
3. [配置邮件服务](/guide/platform-settings#mail-relay)并验证所有者的邮箱，以接收告警邮件。
4. [设置异地副本](/operations/offsite)，在主机损坏时恢复数据。
5. [设置域名与受信任的证书](/operations/access)。
6. [加入工作节点](/guide/distributed)，扩充容量。

## 安装参考 {#install-reference}

### 发布通道 {#channels}

| 参数 | 安装的版本 |
| --- | --- |
| `--dev` | 开发快照：`main` 分支最新一次构建 |
| 不指定 | 最新的稳定发布版本 |
| `--version vX.Y.Z` | 指定的发布版本 |

本文档说明最新开发快照的功能与界面。发布版本较早时，部分功能、界面与命令可能与本文档不同。

安装后，升级时使用相同的通道，见[升级步骤](/operations/upgrade#update)。

### 安装选项 {#installer-variables}

参数写在 `bash -s --` 之后：

| 参数 | 说明 |
| --- | --- |
| `--dev`、`--version vX.Y.Z` | 见[发布通道](#channels) |
| `--accept-eula` | 同意 Minecraft EULA，并在安装时启用正式大厅。未指定时大厅停用，可在面板中启用。 |
| `--public-ip <IPv4 地址>` | 指定设置链接与面板地址使用的公网 IP，升级时保留。填写 `none` 时使用主机的网卡地址。未指定时，在主流云服务商的主机上自动读取，见[公网地址](/guide/requirements#public-address)。已设置域名时不使用此地址。 |
| `--docker-mirror <地址>` | 优先从该加速地址下载 Docker Hub 的镜像，升级时保留。填写 `none` 时取消，见[使用镜像加速地址](#registry-mirrors)。 |
| `--no-swap` | 不创建交换文件，见[交换空间](/guide/requirements#swap) |
| `--worker` | 在工作节点上安装软件，见[多机部署与高可用](/guide/distributed) |
| `--cli-sha256 <校验和>` | 与 `--worker`、`--version` 一同使用，按控制节点给出的校验和验证 `felis` 命令 |
| `--ha` | 以主控高可用方式安装第一台控制节点，见[主控高可用](/guide/distributed#controller-ha) |
| `--join-controller --server <地址> --token-file <文件>` | 将本机作为又一台控制节点加入高可用集群，见[安装主控](/guide/distributed#controller-ha-install) |
| `--peer <地址>` | 与 `--join-controller` 或 `--worker` 一同使用，可重复。在主机的 firewalld 或 ufw 中放行该控制节点 |
| `--help` | 显示用法 |

环境变量写在 `sudo` 与 `bash` 之间，例如 `sudo FELIS_NAMESPACE=felis bash -s -- --dev`：

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `FELIS_CHANNEL` | 最新稳定版本 | `dev` 或版本标签，等同于 `--dev` 与 `--version` |
| `FELIS_ACCEPT_EULA` | `false` | `true` 等同于 `--accept-eula` |
| `FELIS_PUBLIC_IP` | 无 | 等同于 `--public-ip` |
| `FELIS_DOCKER_MIRROR` | 无 | 等同于 `--docker-mirror` |
| `FELIS_NO_SWAP` | `false` | `true` 等同于 `--no-swap` |
| `FELIS_CLI_SHA256` | 无 | 等同于 `--cli-sha256` |
| `FELIS_NAMESPACE` | `felis` | 控制面所在的命名空间。安装后记录在主机上，升级时无需再次指定。[保留数据的卸载](/operations/uninstall#reinstall)之后重新安装，以及首次在其他主控上执行安装命令时，须指定相同的值。使用其他名称时，将文档命令中的 `-n felis` 改为该名称。 |
| `FELIS_IGNORE_MAINTENANCE_WINDOW` | `0` | `1` 表示在面板中设置的维护窗口开始前也执行安装命令，见[维护窗口](/operations/upgrade#update-window) |
| `FELIS_SKIP_VERSION_CHECK` | `0` | `1` 表示无法从 GitHub 取得开发快照与发布版本的先后顺序时仍继续安装。已确定较旧的版本仍会被拒绝 |
| `INSTALL_K3S_VERSION` | 安装器内置的版本 | 更改时须同时以 `FELIS_K3S_INSTALL_SHA256` 提供 k3s 安装脚本的校验和 |
| `HELM_VERSION` | 安装器内置的版本 | 更改时须同时以 `FELIS_HELM_SHA256` 提供压缩包的校验和 |
| `FELIS_CHART_OCI` | `oci://ghcr.io/felismc/charts/felis` | Helm chart 的地址，用于自建镜像源 |
| `FELIS_REPO` | `FelisMC/Felis` | 发布版本所在的 GitHub 仓库，用于自行维护的分支 |

### 已有软件的主机 {#existing-software}

| 主机上已有 | 安装器的处理 |
| --- | --- |
| Docker | 与 Felis 共存。Docker 网络须避开 k3s 使用的网段，见[主机防火墙](/guide/requirements#firewall)。 |
| 监听 30443/tcp 或 25565/tcp 的程序 | 首次安装时停止，并给出程序名称与进程号。停止该程序或更换其端口后重新安装。 |
| k3s 服务器（`k3s.service`） | 沿用该 k3s，保留其启动参数与已启用的组件，将 Felis 部署在其中。k3s 已停止时先启动它，程序文件缺失时重新下载。以 `--worker` 安装时停止，工作节点须使用另一台主机。k3s 不是以主控高可用方式安装时，附加 `--ha` 或 `--join-controller` 的安装同样停止。 |
| k3s 中名为 `minecraft` 或 `felis-build` 的命名空间 | 首次安装时停止，命名空间保持不变。将其中的内容移至其他命名空间并删除该命名空间，再重新安装。 |
| k3s 的 `felis` 命名空间中其他软件的工作负载或存储卷 | 首次安装时停止，命名空间保持不变。使用 `FELIS_NAMESPACE` 指定其他名称，见[安装选项](#installer-variables)。 |
| k3s 工作节点（`k3s-agent.service`） | 安装控制节点时停止。先执行 `sudo /usr/local/bin/k3s-agent-uninstall.sh` 移除。 |
| Helm | 3.14 及以上版本（包括 Helm 4）直接使用。版本更早时，在改动主机之前停止，须升级或删除该 Helm。 |
| 含其他镜像仓库、账号或证书设置的 `/etc/rancher/k3s/registries.yaml` | 保持该文件不变，并在安装结束时输出须加入的内容，见[自行维护 registries.yaml](#own-registries-yaml)。加入并重启 k3s 之前，游戏服务器无法启动。 |

k3s 的升级规则见[升级 k3s](/operations/upgrade#k3s)。

### 安装内容 {#what-gets-installed}

- k3s 单节点集群，以及位于 `/usr/local/bin/felis` 的管理命令 `felis`。`/usr/bin` 中另有 `felis`、`k3s` 与 `helm` 的链接，使 `sudo` 在各发行版上都能找到这些命令；
- `felis` 命名空间中的面板、数据库、镜像仓库与游戏代理；
- `minecraft` 命名空间中的登录空间、正式大厅（启用后）、归档服务与用户创建的游戏服务器；
- 数据库每日备份、看门狗、版本检查等定时任务；
- 禁止游戏服务器访问主机与各节点的网络策略；
- firewalld 或 ufw 已启用时，放行 30443/tcp、25565/tcp 与 k3s 内部网段的规则；
- 主机没有交换空间时，位于 `/var/lib/felis/swap` 的交换文件，见[交换空间](/guide/requirements#swap)。

安装结束前，安装器立即执行一次数据库备份、版本检查与 Java 运行时同步。首次安装等待 Java 运行时同步完成，最长 10 分钟；未完成时给出提示，同步在后台继续。各组件的作用与数据位置见[组件](/operations/#components)。

### 离线环境 {#offline-install}

目前不支持离线安装。出站访问受限的主机须能通过 HTTPS 访问以下地址：

| 地址 | 用途 |
| --- | --- |
| `github.com`、`raw.githubusercontent.com`、`release-assets.githubusercontent.com` | `felis` 命令、k3s |
| `get.helm.sh` | Helm |
| `rpm.rancher.io` 与发行版的软件源 | 启用 SELinux 的 Red Hat 系主机上的 k3s-selinux 及其依赖。使用主控高可用时，各发行版都从软件源安装 iSCSI 工具 |
| `ghcr.io`、`pkg-containers.githubusercontent.com` | Felis 的 chart 与镜像 |
| `registry-1.docker.io`、`auth.docker.io`、`production.cloudflare.docker.com` | PostgreSQL、镜像仓库、cloudflared、Java 运行时与 k3s 组件 |
| `sessionserver.mojang.com`、`api.mojang.com` | 验证玩家的 Minecraft 账号 |
| `textures.minecraft.net` | 面板中的玩家头像 |
| `launcher.mojang.com`、`piston-meta.mojang.com`、`piston-data.mojang.com`、`libraries.minecraft.net` | Minecraft 原版服务端 |
| `fill.papermc.io`、`fill-data.papermc.io`、`api.purpurmc.org` | Paper 与 Purpur |
| `meta.fabricmc.net`、`maven.fabricmc.net`、`meta.quiltmc.org`、`maven.quiltmc.org` | Fabric 与 Quilt |
| `files.minecraftforge.net`、`maven.minecraftforge.net`、`maven.creeperhost.net`、`maven.neoforged.net` | Forge 与 NeoForge |
| `api.modrinth.com`、`cdn.modrinth.com` | 接入游戏代理所需的模组 |
| `repo1.maven.org`、`repo.maven.apache.org` | 服务端所需的依赖库 |
| `api.github.com` | 检查 Felis 的新版本，并比较开发快照与发布版本的先后 |
| `www.postgresql.org` | 检查数据库的新版本 |
| `mirror.gcr.io` | 镜像漏洞库，仅在启用自定义镜像时需要 |

这些服务可能将下载重定向至其他内容分发域名，须一并放行。只使用部分服务端类型时，其余类型的地址无需放行。

### 通过代理安装 {#proxy}

主机无法直接访问 GitHub 或 Docker Hub 时，可以通过 HTTP 代理安装；仅 Docker Hub 无法访问时，也可以[使用镜像加速地址](#registry-mirrors)。代理地址的格式为 `<主机>:<端口>`，须填写两处：前一处用于下载安装脚本，后一处用于安装过程。

```bash
curl -x http://<代理地址> -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo https_proxy=http://<代理地址> bash -s -- --dev
```

k3s 以及服务端软件、模组与 Java 运行时的下载也使用该代理，并在安装后保留此设置。代理无法连接时，服务端软件与模组改为直接下载。工作节点的安装命令按相同方式填写。

- 代理程序运行在同一主机上时，使其监听主机的网络地址并允许 `10.42.0.0/16` 访问，然后填写该地址，例如 `192.168.1.10:7890`。填写 `127.0.0.1` 时，集群内的 Pod 无法访问该代理，服务端软件、模组与 Java 运行时直接下载。
- 用户名或密码包含特殊字符时，使用百分号编码，例如 `#` 写作 `%23`。
- 私有网段与已知的集群节点自动排除在代理之外。节点之间使用公网地址连接时，在 `https_proxy=……` 之后附加 `no_proxy=`，列出这些网段与节点地址，以逗号分隔。
- k3s 的代理设置保存在 `/etc/systemd/system/k3s.service.env`，工作节点上为 `k3s-agent.service.env`。主机上已有 k3s 时，安装器更新该文件并重启 k3s，运行中的服务器不受影响。该文件不存在时，安装器显示警告，须在该服务存放环境变量的位置自行设置。

已经直接安装过时，执行同一条命令即可改用代理。升级 Felis 时，安装命令同样须在两处填写代理地址；省略第二处时，安装器直接下载，k3s 与集群内的下载继续使用先前的代理。需要更换代理时，填写新的地址。不再使用代理时，执行：

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo https_proxy= bash -s -- --dev
```

玩家登录验证、玩家头像、邮件与对象存储始终直接连接。主机仍须能直接访问 `sessionserver.mojang.com` 与 `api.mojang.com`，使用第三方验证站点时还包括该站点的地址。无法直接访问 `textures.minecraft.net` 时，面板以通用图标代替正版玩家的头像，其他功能不受影响。

### 使用镜像加速地址 {#registry-mirrors}

有可用的 Docker Hub 加速地址时，在安装命令中附加 `--docker-mirror`：

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev --docker-mirror https://<加速地址>
```

k3s 拉取 Docker Hub 的镜像以及同步 Java 运行时都优先使用该地址，该地址无法提供所需镜像时改用 Docker Hub。Felis 自身的镜像位于 `ghcr.io`，不经过该地址。

- 地址不含路径；省略 `https://` 时按 HTTPS 访问。
- 安装器在更改主机之前检查该地址是否可用，不可用时停止。
- 设置在升级后保留，无需再次填写。更换时填写新的地址，不再使用时填写 `none`。
- 每台主机单独设置。使用多台主机时，在各控制节点与工作节点的安装命令中分别附加该参数。
- 加速服务运行在控制节点本机时，使其监听主机的网络地址，然后填写该地址。填写 `127.0.0.1` 时，集群内的 Pod 无法访问，Java 运行时仍从 Docker Hub 下载。

该地址保存在 `/etc/rancher/k3s/registries.yaml` 中。已安装 Felis 时，更改该地址会重启 k3s，运行中的服务器不受影响。

#### 自行维护 registries.yaml {#own-registries-yaml}

`/etc/rancher/k3s/registries.yaml` 只含 `docker.io` 与平台镜像仓库的地址时，由安装器维护。含有其他镜像仓库、账号或证书等设置时，安装器保持该文件不变，附加 `--docker-mirror` 的安装会停止。此时在该文件中自行设置加速地址，并在安装结束后，将安装器输出的条目加入 `mirrors:` 之下，其中的 IP 地址以安装器的输出为准：

```yaml
mirrors:
  docker.io:
    endpoint:
      - "https://<加速地址>"
  "registry.felis.svc:5000":
    endpoint:
      - "http://<镜像仓库的 IP>:5000"
```

保存后重启 k3s，工作节点上的服务为 `k3s-agent`：

```bash
sudo systemctl restart k3s
```

安装器每次运行时，将该文件中的首个 Docker Hub 加速地址同时用于同步 Java 运行时。该地址需要账号时，Java 运行时仍从 Docker Hub 下载。
