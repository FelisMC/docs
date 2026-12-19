---
title: 安装与部署
description: 在 Linux 主机上安装 Felis，完成网页初始化并创建首位所有者。
---

# 安装与部署 {#deployment}

本页说明如何在一台 Linux 主机上安装 Felis：选择发布通道、执行安装命令、完成网页初始化并创建首位所有者，以及检查安装结果。本页面向负责部署主机的运维人员。

::: danger 仅提供开发快照
当前仅提供开发快照，公开 Release 已撤下。请仅在隔离的测试主机上安装，切勿用于生产环境。
:::

## 准备工作 {#before-you-begin}

开始安装前，确认以下条件：

- 主机运行受支持的 Linux 发行版与架构（amd64 或 arm64），配置满足资源要求，参见[支持的主机](/guide/requirements#supported-hosts)与[资源规划](/guide/requirements#sizing)。
- 具有 root 权限，或可以执行 `sudo`。
- 主机使用固定 IPv4 地址（静态地址或 DHCP 地址保留），并可通过 HTTPS 访问安装所需的下载源，见[离线环境](#offline-install)。
- 计划使用自有域名时，`<根域名>`、`console.<根域名>`、`op.console.<根域名>` 与 `*.<根域名>` 均解析到主机。通配符记录不覆盖三级域名 `op.console.<根域名>`，须单独添加记录。域名在网页初始化中设置；未设置时通过主机地址访问面板。

## 发布通道 {#channels}

安装命令通过参数选择安装来源：

| 参数 | 安装来源 |
| --- | --- |
| 不指定（默认） | 最新的稳定发布版本。安装器下载该版本发布的 Helm chart，确认 chart 指向该版本且按摘要固定镜像后安装。 |
| `--version vX.Y.Z` | 指定的发布版本，可用于安装较早的版本。 |
| `--dev` | 开发快照：`main` 分支最新一次构建发布的 chart，及其按摘要固定的镜像。 |

::: info 说明
当前仅提供开发快照，安装时须显式指定 `--dev`。
:::

## 执行安装 {#install}

1. 以具有 sudo 权限的用户登录主机。
2. 执行安装命令（开发快照）：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
   ```

3. 等待安装完成。安装器依次检查端口、安装 Helm、配置防火墙、安装 k3s、以 Helm 部署 Felis，并等待 felis-api 就绪。主机上已有 k3s、Helm 等软件时的处理见[已有软件的主机](#existing-software)。
4. 安装器最后输出一次性设置链接。在浏览器中打开该链接，完成[网页初始化](#setup-wizard)。

安装命令可以重复执行。重复执行以 `helm upgrade --install` 将集群收敛到目标版本，已生成的密钥、数据卷与此前设置的 Helm 参数继续沿用；网页初始化与面板中保存的设置不受影响。升级流程见[升级](/operations/upgrade#update)。

### 安装选项 {#installer-variables}

| 参数或变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--dev`、`--version vX.Y.Z` | 最新稳定版本 | 发布通道，见[发布通道](#channels)。也可通过环境变量 `FELIS_CHANNEL` 指定，取值为 `dev` 或版本标签。 |
| `--worker` | 无 | 在工作节点上安装软件，见[分布式部署](/guide/distributed)。 |
| `--cli-sha256 <校验和>` | 无 | 与 `--worker` 和 `--version` 一同使用，按控制节点给出的校验和验证 `felis` 命令。 |
| `--ha` | 无 | 以主控高可用方式全新安装第一台控制节点，见[主控高可用](/guide/distributed#controller-ha)。 |
| `--join-controller --server <地址> --token-file <文件>` | 无 | 将本机作为又一台控制节点加入高可用集群，见[安装控制节点](/guide/distributed#controller-ha-install)。 |
| `--peer <地址>` | 无 | 与 `--join-controller` 或 `--worker` 一同使用，可重复。在本机的 firewalld 中放行该控制节点。 |
| `FELIS_NAMESPACE` | `felis` | 控制面所在的命名空间。 |
| `INSTALL_K3S_VERSION` | 安装器内置的版本 | 安装的 k3s 版本。更改时须同时以 `FELIS_K3S_INSTALL_SHA256` 提供对应 k3s 安装脚本的校验和。 |
| `HELM_VERSION` | 安装器内置的版本 | 安装的 Helm 版本。更改时须同时以 `FELIS_HELM_SHA256` 提供对应压缩包的校验和。 |

`sudo` 会重置环境变量。环境变量须写在 `sudo` 与 `bash` 之间：

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo FELIS_NAMESPACE=felis bash -s -- --dev
```

### 安装内容 {#what-gets-installed}

安装在主机上部署以下组件：

- k3s 单节点集群（未启用 Traefik 与 ServiceLB），以及管理员命令 `felis`（位于 `/usr/local/bin/felis`）。
- 命名空间 `felis` 中的控制面：PostgreSQL（`felis-postgres`）、Felis API、operator、集群内镜像仓库，以及游戏代理 Velocity（`felis-velocity`，在节点上监听游戏端口 25565）。
- 登录空间（`login`）与正式大厅（`lobby`）两个系统服务器，由 felis-api 在启动后自动创建。
- 命名空间 `minecraft` 中的归档服务（`felis-archive`），保存世界备份与回收归档。
- 每个节点上的磁盘采样服务（DaemonSet `felis-node-io`），供面板显示磁盘读写延迟。
- 定时任务（Kubernetes CronJob）：数据库每日备份（`felis-db-backup`）、看门狗巡检（`felis-watchdog`，每 5 分钟一次）、版本检查（`felis-update-check`，每天一次）、构建工具同步（`felis-build-tools`，每天一次）与世界回收（`felis-reaper`，每 15 分钟一次）。
- 网络策略：游戏服务器无法访问主机与各节点的地址。
- firewalld 已启用时，放行面板端口 30443/tcp 与游戏端口 25565/tcp。

安装结束前，安装器立即运行一次构建工具同步、数据库备份与版本检查，服务器所需的 Java 运行时因此无需等到夜间任务即可使用。管理员 kubeconfig `/etc/rancher/k3s/k3s.yaml` 仅 root 可读，使用 `sudo k3s kubectl` 访问集群。各组件的作用与数据位置见[运维概览](/operations/#components)。

### 已有软件的主机 {#existing-software}

主机上已有相关软件时，安装器按下表处理：

| 主机上已有 | 安装器的处理 |
| --- | --- |
| k3s 服务器（`k3s.service`） | 安装控制节点时沿用该 k3s，保留其启动参数、环境变量与已启用的组件（例如 Traefik、ServiceLB），并将 Felis 部署在其中。k3s 已停止时先启动它；k3s 程序文件缺失时重新下载固定版本。升级规则见[升级 k3s](/operations/upgrade#k3s)。以 `--worker` 安装时停止，工作节点须使用另一台主机。 |
| k3s 工作节点（`k3s-agent.service`） | 安装控制节点时停止，须先运行 `sudo /usr/local/bin/k3s-agent-uninstall.sh` 移除。 |
| Helm | 3.14 或更高版本（包括 Helm 4）直接使用。更早的版本使安装器在改动主机之前停止，须升级 Helm，或删除它以便安装器安装内置版本。 |
| 监听 30443/tcp 或 25565/tcp 的程序 | 首次安装时停止，并给出该程序的名称与进程号。Felis 通过 NodePort 与 hostPort 提供这两个端口，它们不在主机上监听，会接管发往这两个端口的连接。已安装 Felis 后重复执行安装命令时不再检查。 |
| 含其他镜像源的 `/etc/rancher/k3s/registries.yaml` | 保持该文件不变，并提示加入 `registry.felis.svc:5000` 一项后重启 k3s；加入之前，游戏服务器无法启动。 |
| Docker | 与 Felis 共存。Docker 网络须位于 k3s 网段之外，见[防火墙与网段](/guide/requirements#firewall)。 |

k3s 无法启动时，例如 `/etc/rancher/k3s/config.yaml` 有误，安装器在等待节点就绪超时后停止，并打印 k3s 日志中最近一条致命错误。

## 网页初始化 {#setup-wizard}

安装器输出的一次性设置链接用于创建首位所有者。链接过期或丢失时，执行以下命令生成新链接：

```bash
sudo felis setup-link
```

所有者已创建后，该命令只输出面板地址。所有者尚未配置登录方式时，执行 `sudo felis setup-link -new-link` 生成新的设置链接；所有者已有登录方式但无法登录时，该命令不生成链接，使用[应急访问](/operations/access#break-glass)恢复。

打开链接后，初始化向导依次显示以下步骤。除管理员认证外，各步骤均可跳过，并可在面板「平台设置」中随时更改：

| 步骤 | 内容 |
| --- | --- |
| 访问方式 | 面板的网络入口（直连、反向代理或 Cloudflare Tunnel）与根域名。Passkey 与外部访问均依赖此处的域名设置，见[访问方式](/operations/access#access-methods)。 |
| 上传存储 | 构建上下文等持久化数据的存储位置：本机磁盘或 S3 兼容存储桶。更改存储类型不迁移已有数据，见[上传存储](/operations/storage#upload-storage)。 |
| 运行模式 | 团队模式由管理组运维，普通用户只有被添加为协作者后才能登录面板；社区模式向玩家开放面板登录、配额认领与镜像投稿。此步骤还可启用或停用可选平台组件，见[运行模式与可选组件](/guide/administration#runtime-mode)。 |
| 邮件服务 | SMTP 中继，用于发送登录验证码、邮箱验证与看门狗告警。不配置邮件服务时，所有者须使用登录密码、Passkey 或 TOTP 动态口令登录。 |
| 管理员认证 | 为所有者配置至少一种登录凭据：Passkey、邮箱验证码、TOTP 动态口令或登录密码（至少 12 个字符）。完成后进入运维控制台，凭据可在「账户」页随时增删。 |

::: tip 提示
Passkey 与面板域名绑定，且浏览器只在受信任的证书下创建 Passkey。通过 IP 地址访问面板，或使用默认的自签名证书时，无法创建 Passkey：请改用邮箱验证码或 TOTP 动态口令完成初始化，或通过反向代理、Cloudflare Tunnel 提供受信任的证书，见[访问方式](/operations/access#access-methods)。
:::

Minecraft 角色可稍后在「账户」页关联，见[关联账户](/guide/players#account-linking)。

## 离线环境 {#offline-install}

目前不支持离线安装。安装过程需要通过 HTTPS 访问以下地址，出站访问受限的主机须放行这些地址，或设置 `https_proxy`：

- `github.com` 与 `raw.githubusercontent.com`：`felis` 命令、k3s 安装脚本与 k3s 二进制；
- `get.helm.sh`：Helm；
- `ghcr.io`：Felis 的 chart 与镜像；
- `docker.io`：PostgreSQL、镜像仓库与 cloudflared 镜像。

地址清单见[网络](/guide/requirements#network)。

## 检查安装结果 {#verify-install}

安装与初始化完成后，按以下步骤确认 Felis 正常运行：

1. 查看控制面的 Pod、Service 与定时任务，确认 Pod 均处于 `Running` 状态：

   ```bash
   sudo felis status
   ```

2. 查看 felis-api 日志（也可指定 `operator` 或 `postgres`）：

   ```bash
   sudo felis logs
   ```

3. 在浏览器中打开运维控制台，以所有者身份登录。
4. 使用 Minecraft Java 版连接游戏地址，确认进入登录空间。

安装后的访问地址如下：

| 用途 | 地址 |
| --- | --- |
| 运维控制台（所有者、管理员） | `https://op.console.<根域名>`；直连方式下为 `https://op.console.<根域名>:30443` |
| 玩家控制台 | `https://console.<根域名>`；直连方式下为 `https://console.<根域名>:30443` |
| 通过 IP 直接访问 | `https://<主机地址>:30443`，证书为自签名，浏览器首次访问时提示确认；此方式无法使用 Passkey |
| 游戏地址 | `<主机地址>:25565`，可将 `mc.<根域名>` 解析到此地址；各服务器的地址为 `<子域名>.<根域名>` |

发现问题时，参见[故障排查](/operations/troubleshooting#first-steps)。

## 后续步骤 {#next-steps}

- 跳过了邮件服务步骤时，在「平台设置 → 通知与保留 → 邮件服务」中配置邮件服务，用于发送登录验证码与告警，见[平台设置](/guide/administration#platform-settings)。
- 加入工作节点以扩充容量，见[分布式部署](/guide/distributed)。
- 设置认证源与玩家进入策略，见[认证源](/guide/players#auth-sources)与[玩家进入策略](/guide/players#entry-policy)。
- 创建第一台服务器，见[创建服务器](/guide/servers#create-server)。
