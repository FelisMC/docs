---
title: 安装与平台故障
description: 按现象查找安装失败、面板无法访问、玩家无法加入、服务器异常、磁盘写满与备份失败的原因与处理方法。
---

# 安装与平台故障 {#troubleshooting}

本页的命令在安装 Felis 的主机上执行，多机部署时为主控主机。`<服务器>` 代表服务器的标识，在创建服务器时确定，例如 `survival`。在面板中打开服务器，网址中 `/servers/` 之后的部分即为标识。

以下两类问题可以先在面板中排查：按 Minecraft 客户端的提示查找，见[无法连接服务器](/guide/join-problems)；按服务器页面的提示查找，见[服务器无法启动](/guide/server-problems)。

## 按现象查找 {#quick-reference}

### 面板与登录 {#index-panel}

| 现象 | 处理方法 |
| --- | --- |
| 安装命令中途停止 | [安装器停止](#installer-stops) |
| 安装后打不开面板或设置链接 | [面板打不开](#panel-unreachable) |
| 面板此前可以打开，现在无法打开；主机重启后没有恢复 | [平台服务未运行](#services-down) |
| 主机更换了 IP 地址 | [主机地址发生变化](#host-address-changed) |
| 所有者忘记密码，或丢失 Passkey、认证器 | [恢复所有者登录](/operations/owner-recovery) |
| 登录页显示错误提示 | [无法登录](#sign-in-problems) |
| 收不到验证码邮件 | [邮件无法送达](#mail-problems) |
| 管理页面提示「管理功能位于管理控制台」或「当前账户无权执行此操作。」 | [管理页面提示无权执行](#admin-console-forbidden) |
| 面板提示「服务暂时不可用」或内部错误 | [面板操作报错](#panel-errors) |

### 玩家与服务器 {#index-servers}

| 现象 | 处理方法 |
| --- | --- |
| 所有玩家都无法连接 | [玩家无法加入](#players-cannot-join) |
| 玩家加入时服务器没有自动启动，游戏中显示原因 | [服务器无法自动启动](/guide/join-problems#start-refused) |
| 一直显示「启动中」 | [服务器一直处于「启动中」](#server-stuck-starting) |
| 显示「启动失败」 | [服务器启动失败](#server-failed) |
| 提示「服务器连续崩溃，已停止自动重启」 | [服务器因崩溃停止](#server-crash-stopped) |
| 提示「所需的运行环境尚未就绪」 | [运行环境不可用](#runtime-unavailable) |
| 无法停止 | [服务器无法停止](#server-wont-stop) |
| 无人在线时仍持续运行 | [服务器无人时不休眠或停止](#idle-stop) |
| 无人后停止，没有休眠 | [空闲服务器停止而没有休眠](#hibernate-fallback) |
| 提示「唤醒等待可用内存」或「唤醒等待可用 CPU」 | [唤醒等待可用内存或 CPU](#wake-waiting-memory) |
| 提示「正在恢复此服务器的世界……」「正在备份此服务器的世界……」「正在修改此服务器的文件……」「正在导出世界或下载文件……」等 | [世界正被占用](#world-busy) |
| 提示「服务器因磁盘配额限制而停止」 | [磁盘已满](/guide/server-resources#disk-full) |
| 登录空间或正式大厅不存在 | [登录空间或正式大厅不存在](#system-servers-missing) |

### 磁盘、备份与主机 {#index-host}

| 现象 | 处理方法 |
| --- | --- |
| 硬盘快满或已满 | [释放磁盘空间](/operations/storage#free-space) |
| 磁盘写满后服务停止 | [磁盘写满导致服务停止](#disk-full-symptoms) |
| 世界损坏，需要回档 | [恢复备份](/guide/server-backups#restore) |
| 世界备份失败 | [世界备份失败](#backup-failures) |
| 下载备份或导出世界失败 | [备份或世界下载失败](#download-failures) |
| 数据库备份显示「已过期」或「从未备份」 | [数据库备份过期](#database-backup-overdue) |
| 数据库无法启动，日志提示文件损坏 | [平台数据库损坏](#database-damaged) |
| 异地副本显示「需要处理」 | [异地同步停止](#offsite-stopped) |
| 主机损坏或需要更换主机 | [异地副本与换机](/operations/offsite) |
| 收到 k3s 证书过期告警 | [k3s 证书即将过期](#k3s-certificates) |
| 收到时钟告警 | [系统时钟未同步](#clock) |
| 收到世界清理失败告警 | [世界清理失败](#world-cleanup-failed) |
| 升级失败 | [升级失败时](/operations/upgrade#failed-update) |

### 文件、计划任务与镜像 {#index-files}

| 现象 | 处理方法 |
| --- | --- |
| 文件无法修改、上传或解压 | [文件操作被拒绝](#file-manager-errors) |
| 计划任务显示已跳过、错过或失败 | [计划任务没有执行](#schedule-errors) |
| 关联 Minecraft 账号或认领服务器失败 | [关联或认领失败](#account-link-errors) |
| 镜像构建失败 | [镜像构建失败](#build-failures) |
| 构建一直排队 | [构建无法开始](#build-pods-not-starting) |
| 镜像推送或拉取失败 | [镜像仓库错误](#registry-errors) |

## 首先检查 {#first-steps}

以下命令只读取状态，不修改任何内容，可以随时执行。

出现 `sudo: felis: command not found` 时，重新运行安装命令，或使用完整路径 `sudo /usr/local/bin/felis`，见[命令行参考](/reference/cli#cli)。

### 查看平台状态 {#check-status}

```bash
sudo felis status
```

`felis-api`、`felis-operator`、`felis-postgres`、`registry` 与 `felis-velocity` 应全部为 `Running`。有组件没有运行时，见[平台服务未运行](#services-down)。

### 执行健康检查 {#run-doctor}

```bash
sudo felis doctor
```

命令逐项检查平台，标为 `✗` 或 `!` 的项目附有排查方向。面板可以打开时，也可以在「维护与备份 → 诊断 → 健康检查」中选择「执行健康检查」。

面板服务（`felis-api`）未运行时，该命令无法执行。先使用 `sudo felis status`，见[平台服务未运行](#services-down)。

### 查看日志 {#logs}

| 组件 | 命令 |
| --- | --- |
| 面板 | `sudo felis logs api` |
| 服务器的启动与停止（operator） | `sudo felis logs operator` |
| 数据库 | `sudo felis logs postgres` |
| 镜像仓库 | `sudo felis logs registry` |
| 游戏代理 | `sudo felis logs velocity` |
| 某台游戏服务器 | `sudo k3s kubectl -n minecraft logs <服务器>-0 --tail=200` |
| 登录空间、大厅 | `sudo k3s kubectl -n minecraft logs login-0 --tail=200`，或 `lobby-0` |
| 看门狗 | `sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=watchdog` |
| k3s | `sudo journalctl -u k3s -n 200` |

`felis logs` 持续显示新日志，按 Ctrl+C 结束。

### 使用面板 {#panel-diagnostics}

「维护与备份 → 状态」显示各组件、内存与磁盘的状态，以及未解除的「看门狗告警」。各项说明见[监控与告警](/operations/monitoring)。

### 收集求助信息 {#collect-info}

1. 打开「维护与备份 → 诊断」，在「支持包」中选择「生成支持包」，完成后下载。支持包包含平台状态、健康检查结果、各组件的日志，以及备份、恢复等世界任务的日志，其中的密钥与邮箱地址已移除。文件管理任务的日志可能包含文件内容，不会收入支持包。
2. 说明问题出现的时间（含时区）、面板显示的完整提示与请求编号，以及问题出现前的改动。
3. 与某台服务器有关时，附上服务器名称与其日志。

面板无法打开时，提供以下命令的输出：

```bash
sudo felis status
sudo felis doctor   # felis-api 运行时可用
sudo k3s kubectl get nodes -o wide
sudo k3s kubectl -n felis get events --sort-by=.lastTimestamp
sudo k3s kubectl -n felis logs deploy/felis-api --tail=500
sudo k3s kubectl -n felis logs deploy/felis-operator --tail=500
```

::: warning 公开发布前检查内容
服务器日志包含玩家名称、IP 地址与聊天内容。不要提供 `kubectl get secret` 的输出、`felis.toml` 或数据库备份，它们包含可以控制整个平台的密钥。
:::

只能访问面板时应提供的内容，见[求助时应提供的内容](/guide/console#ask-for-help)。

## 安装与访问 {#install-problems}

### 安装器停止 {#installer-stops}

安装命令可以重复运行。在下表中查找以 `[felis] ERROR:` 开头的一行，解决问题后重新运行同一条命令。

| 提示 | 处理方法 |
| --- | --- |
| `sudo: command not found`、`curl: command not found` | 主机没有安装 `sudo` 或 `curl`，见[安装 `sudo` 与 `curl`](/guide/requirements#debian) |
| `curl: (6)`、`curl: (7)`、`curl: (28)`、`curl: (35)` | 主机无法访问 GitHub，安装尚未开始，见[通过代理安装](/guide/deployment#proxy) |
| `please run as root (e.g. via sudo)` | 在命令中的 `bash` 前添加 `sudo` |
| `Linux host required`、`unsupported architecture` | 更换为 64 位 x86 或 ARM 的 Linux 主机 |
| `this host (…) uses cgroup v1, on which k3s cannot start` | 改用 Rocky Linux 9、Debian 12、Ubuntu 22.04 或更高版本。这些系统以 cgroup v1 启动时，删除内核参数 `systemd.unified_cgroup_hierarchy=0` 后重启 |
| `the memory cgroup controller is off, and k3s needs it` | 添加内核参数后重启，见 [Raspberry Pi](/guide/requirements#raspberry-pi) |
| `this host cannot reach registry-1.docker.io …`（或 `ghcr.io`） | 检查网络，或[通过代理安装](/guide/deployment#proxy)。主机未作更改 |
| `could not read the latest release of …` | 主机无法访问 GitHub。检查网络，或[通过代理](/guide/deployment#proxy)重新运行安装命令 |
| `no stable Felis release found` | 没有找到稳定发布版本。附加 `--dev` 安装开发快照，或以 `--version` 指定版本，见[发布通道](/guide/deployment#channels) |
| `failed to download …` | 主机无法访问下载地址，检查网络后重试，见[出站访问](/guide/requirements#outbound)。无法直接访问时，见[通过代理安装](/guide/deployment#proxy) |
| `SHA256 mismatch for …` | 下载的文件不完整或被改动。重试；持续出现时，检查网络中的代理或镜像 |
| `… listens on port 30443/tcp …`（或 25565） | 其他程序占用端口。停止该程序，或将其改用其他端口 |
| `… is Helm …; Felis needs Helm 3.14 or newer` | 升级或移除主机上原有的 Helm |
| `this host is a k3s worker` | 该主机是其他集群的工作节点。更换主机，或在确认不再需要后执行 `sudo /usr/local/bin/k3s-agent-uninstall.sh` |
| `this host runs a k3s server …, which a worker cannot share` | 该主机已安装 k3s 主控，不能作为工作节点。更换主机 |
| `k3s … was not installed or did not start`、`k3s node did not become Ready in time`、`could not start k3s` | 执行 `sudo journalctl -u k3s -n 50` 查看原因。常见原因为内存不足，或残留了损坏的 k3s |
| `k3s runs on this host without /etc/rancher/k3s/k3s.yaml …` | 主机原有的 k3s 没有写入该文件。k3s 的 kubeconfig 设置在其他路径时，执行 `sudo ln -s <实际路径> /etc/rancher/k3s/k3s.yaml`；未更改过路径时，执行 `sudo systemctl restart k3s`。随后重新运行安装命令 |
| `this controller is cordoned …` | 主控处于停止调度状态。执行 `sudo k3s kubectl uncordon <节点名>`，再重新运行安装命令 |
| `the cluster already has a node named … on another host` | 集群中已有同名的节点。使用 `sudo hostnamectl set-hostname <新名称>` 更改本机名称，再以相同的选项重新运行 |
| `could not pull the Felis chart` | 主机无法访问 `ghcr.io`，检查网络后重试。无法直接访问时，见[通过代理安装](/guide/deployment#proxy) |
| `Helm deployment of … failed` | 查看该行上方的 Helm 错误。原因为镜像下载失败时，失败的镜像列在该行上方，见[通过代理安装](/guide/deployment#proxy) |
| `felis-api did not become Ready in time` | 安装器最多等待 20 分钟。该行上方列出下载失败的镜像时，主机无法访问镜像仓库，见[通过代理安装](/guide/deployment#proxy)；没有列出镜像时，数分钟后重新运行安装命令 |
| `Felis is running, but the setup link could not be created` | 安装已完成。处理该行上方的错误后，执行 `sudo felis setup-link` |
| `another run of the Felis installer or uninstaller is in progress on this host` | 主机上已有安装或卸载正在进行，等待其完成 |
| `the maintenance window … has not opened yet` | 面板中设置的维护窗口尚未开始。等待窗口开始，或按[维护窗口](/operations/upgrade#update-window)中的命令升级 |
| `the running kernel … lacks the netfilter modules k3s needs` | 出现在使用 dnf 的系统（Rocky、AlmaLinux、CentOS、RHEL）上。执行 `sudo dnf install -y kernel-modules-extra && sudo reboot`，重启后重新运行安装命令，见[系统要求](/guide/requirements#red-hat-family) |
| `the namespace … already holds what Felis did not create` | 该命名空间中有其他软件的内容，安装器未作更改。在命令的 `sudo` 之后加入 `FELIS_NAMESPACE=<其他名称>`，见[安装选项](/guide/deployment#installer-variables) |
| `this cluster already has a namespace minecraft …`（或 `felis-build`） | Felis 需要使用该命名空间。将其中的内容迁移到其他命名空间，并删除该命名空间 |
| `Felis is installed in the namespace …` | Felis 已安装在另一个命名空间中。在命令的 `sudo` 之后加入提示中的 `FELIS_NAMESPACE=…` |
| `Felis on this cluster was installed without --ha …` | 该集群的 Felis 未以 `--ha` 安装，不能加入新主控。依次执行提示中的两条命令，将该主机移出集群；多台主控的安装方法见[主控高可用](/guide/distributed#controller-ha) |

输出 `WARNING: the iptables or nftables rules of this host reject connections …` 时，主机的防火墙须手动设置：在其规则中放行随后列出的端口与网段，见[端口](/guide/requirements#ports)。未放行网段 `10.42.0.0/16` 与 `10.43.0.0/16` 时，平台无法启动。

### 面板打不开 {#panel-unreachable}

安装完成后无法打开面板或设置链接时，依次检查：

1. **地址**：必须以 `https://` 开头。未使用反向代理或 Cloudflare Tunnel 时，必须包含端口 `:30443`。
2. **私有地址**：从外网访问，且链接中的地址以 `10.`、`172.16`–`172.31` 或 `192.168.` 开头时，将其替换为主机的公网 IP，链接的其余部分保持不变。与主机处于同一局域网时，保留该地址。需要让之后的链接都使用公网 IP 时，在安装命令中附加 `--public-ip <公网 IP>` 重新运行，见[公网地址](/guide/requirements#public-address)。
3. **证书警告**：浏览器提示连接不安全属于正常现象，选择「高级」后继续访问。
4. **浏览器**：在微信或 QQ 中打开的链接，须改用系统浏览器打开。
5. **端口**：在云服务商的安全组与主机防火墙中放行 30443/tcp。主机防火墙的命令如下：

   ::: code-group

   ```bash [firewalld（Rocky、CentOS、Fedora 等）]
   sudo firewall-cmd --permanent --add-port=30443/tcp
   sudo firewall-cmd --reload
   ```

   ```bash [ufw（Ubuntu、Debian）]
   sudo ufw allow 30443/tcp
   ```

   :::

   <span id="firewalld-zone"></span>firewalld 的命令作用于默认区域。网卡属于其他区域时，端口须在该区域中放行：执行 `sudo firewall-cmd --get-zone-of-interface=<网卡名>` 查看区域，再为 `--add-port` 命令附加 `--zone=<区域>`。

6. **服务状态**：在主机上执行：

   ```bash
   curl -k -o /dev/null -w '%{http_code}\n' https://127.0.0.1:30443/
   ```

   返回数字状态码（`000` 除外）表示面板正常，问题位于防火墙、安全组或地址。返回 `000` 或连接失败时，见[平台服务未运行](#services-down)。

其他情况：

| 现象 | 处理方法 |
| --- | --- |
| 「设置链接无效或已被使用」 | 所有者尚未设置登录方式时，执行 `sudo felis setup-link` 获取新链接。已设置时直接登录，无法登录时见[恢复所有者登录](/operations/owner-recovery) |
| 命令显示 `Owner account is already configured` 或 `already has a sign-in method` | 所有者已设置登录方式，直接登录。无法登录时见[恢复所有者登录](/operations/owner-recovery) |
| 「所有者账户未初始化，登录不可用」 | 执行 `sudo felis setup-link`，打开显示的链接 |
| 「初始化启动失败」 | 选择「重试」。随后提示链接无效时，执行 `sudo felis setup-link` 获取新链接 |
| 「平台尚未配置域名，管理页面仅可通过 IP 地址访问。……」 | 将设置链接中的主机名替换为主机的 IP 地址，再重新打开。该链接尚未使用 |
| 使用域名时无法打开，使用 IP 可以打开 | DNS 记录尚未生效或有误，见[域名](/guide/requirements#dns) |
| 使用 Cloudflare Tunnel 后 `:30443` 无法打开 | 该方式会关闭 30443 端口，使用域名访问。域名也无法打开时，在 Cloudflare 中检查两条 Published application 与 Access 应用，见 [Cloudflare Tunnel](/operations/access#cloudflare)。隧道无法恢复时，执行 `sudo felis access local -yes` 切换到直接访问，见 [`felis access`](/reference/cli#access) |

### 平台服务未运行 {#services-down}

主机重启后，平台自动恢复，通常需要数分钟。长时间没有恢复时：

1. 确认 k3s 正在运行：

   ```bash
   sudo systemctl status k3s
   sudo systemctl start k3s
   ```

   无法启动时，执行 `sudo journalctl -u k3s -n 200` 查看原因。

2. 查看哪个组件没有就绪：

   ```bash
   sudo felis status
   ```

   全部组件就绪而面板仍无法打开时，主机的 IP 地址可能已变化。查询主机当前的地址，即输出中 `src` 之后的地址：

   ```bash
   ip -4 route get 1.1.1.1
   ```

   未设置域名且从同一局域网访问时，面板地址为 `https://<当前地址>:30443`。地址与原来不同时，见[主机地址发生变化](#host-address-changed)。

3. 查看未就绪组件的原因：

   ```bash
   sudo k3s kubectl -n felis describe pod <Pod 名称>
   sudo k3s kubectl -n felis logs <Pod 名称> --previous
   ```

4. 按显示的内容处理：

   | 内容 | 处理方法 |
   | --- | --- |
   | `Evicted`、`DiskPressure` | [磁盘写满导致服务停止](#disk-full-symptoms) |
   | `ImagePullBackOff`、`ErrImagePull` | 恢复主机对 `ghcr.io` 与 Docker Hub 的访问，见[出站访问](/guide/requirements#outbound)，或[通过代理安装](/guide/deployment#proxy) |
   | `Insufficient memory` | 主机内存不足，停止其他程序或增加内存 |
   | `felis-postgres` 没有就绪，或 `felis-api` 停留在 `Init:` | [数据库不可用](#database-unavailable) |
   | `CreateContainerConfigError` | 缺少密钥。重新运行[安装命令](/operations/upgrade#update)，自动重新创建 |

数据库没有运行时，也可以重新运行安装命令进行修复。唯一的例外是 `felis db recover` 中途停止之后：须先将该命令执行完成，见[平台数据库损坏](#database-damaged)。

### 主机地址发生变化 {#host-address-changed}

主机更换 IP 地址后，节点可能显示 `NotReady`，或新的服务器无法启动。主机当前的地址为以下命令输出中 `src` 之后的地址：

```bash
ip -4 route get 1.1.1.1
```

未设置域名时，面板改用 `https://<新 IP>:30443` 打开。

建议恢复原来的地址；无法恢复时，改用新地址。云主机仅公网 IP 变化时，平台继续运行，执行「改用新地址」的第 1、2 步更新链接与域名记录。

**恢复原地址**：在路由器中设置 DHCP 保留，或为主机设置固定地址，然后执行：

```bash
sudo systemctl restart k3s
sudo k3s kubectl -n felis rollout restart deploy/felis-api deploy/felis-velocity
```

使用[主控高可用](/guide/distributed#controller-ha)时，将命令中的 `deploy/felis-velocity` 替换为 `daemonset/felis-velocity`。

**改用新地址**：

1. 在主控主机上重新运行安装命令，见[升级步骤](/operations/upgrade#update)。该操作可能同时升级 Felis。安装时附加过 `--public-ip` 的主机，须同时附加 `--public-ip <新公网 IP>`，否则链接与额外端口仍显示原来的地址。
2. 更新域名的 DNS 记录。根域名形如 `<旧 IP>.nip.io` 时，执行：

   ```bash
   sudo felis domain set -yes <新 IP>.nip.io
   ```

   更换根域名的影响见[设置或更换根域名](/operations/access#change-domain)。
3. 多机部署且主控的地址变化时，在主控上创建令牌：

   ```bash
   sudo felis node token
   ```

   在每台工作节点上以新地址重新加入。执行后粘贴令牌，再按回车键：

   ```bash
   sudo felis node join --server https://<主控的新 IP>:6443 --token-file -
   ```

   工作节点沿用原来的名称，命令的输出会显示该名称，其应与 `sudo felis node list` 中的一致。工作节点上的 `felis` 命令版本较早、没有显示名称时，附加 `--name <节点名>`；名称不一致时，主机会登记为新节点，原节点上的服务器无法启动。

4. 工作节点的地址变化时，按[开放端口](/guide/distributed#add-worker-steps)一步，在主控上放行工作节点的新地址。然后在工作节点上执行 `sudo systemctl restart k3s-agent`，最后在主控上重新运行安装命令。
5. 执行 `sudo felis doctor`，确认不再出现 `node/<节点名>/address`。

## 登录与面板 {#panel-problems}

### 无法登录 {#sign-in-problems}

| 提示 | 处理方法 |
| --- | --- |
| 该管理员账户已设置 Passkey，不能使用邮箱验证码登录。…… | 保存有当前域名的 Passkey 时，管理员与所有者不能使用邮箱验证码。Passkey 不可用时，改用认证器、所有者密码或「管理员登录」。没有其他方式时，所有者见[恢复所有者登录](/operations/owner-recovery)，管理员由所有者在「用户管理」中生成登录链接，见[处理用户账户](/guide/administration#user-details) |
| 该 Minecraft 账号属于平台所有者或管理员，不能使用绑定码登录。…… | 选择「返回其他登录方式」，使用该账户已设置的 Passkey、认证器或所有者密码登录。管理员尚无登录方式时，由所有者生成登录链接，见[处理用户账户](/guide/administration#user-details) |
| 验证码不正确。请输入认证器应用当前显示的 6 位验证码。…… | 手机或服务器的时间不准时，验证码无法通过。在手机上启用自动设置时间；服务器的时间见[系统时钟未同步](#clock) |
| 验证码与本页的密钥不匹配。…… | 出现在设置认证器时。使用认证器中最后添加的 Felis 条目，或选择「重新生成密钥」后重新扫描 |
| 操作过于频繁，请稍后重试。 | 等待一分钟后重试。所有用户同时出现时，见[所有人同时被限流](#sign-in-rate-limited) |
| 邮件服务未配置，无法发送验证码。 | 使用其他方式登录，然后[配置邮件服务](/guide/platform-settings#mail-relay) |
| 验证码邮件发送失败 | [邮件无法送达](#mail-problems) |
| 验证码错误次数过多，请重新获取验证码。 | 重新获取验证码 |
| 24 小时内验证码错误次数已达上限，此账户的邮箱验证码暂时停用，将在……后恢复。 | [邮箱验证码被锁定](#email-code-locked) |
| 该账户的错误尝试次数过多，新浏览器上的此登录方式已暂停 | [TOTP 与密码登录被暂停](#factor-sign-in-paused) |
| 等待游戏内批准…… | [管理员登录等待批准](#operator-sign-in) |
| 当前部署已禁用本地登录 | 执行 `sudo felis break-glass`，见[恢复所有者登录](/operations/owner-recovery#break-glass) |
| 登录服务当前不可用。 | [数据库不可用](#database-unavailable) |

更换面板域名后，在原域名注册的 Passkey 失效，须重新注册。平台已配置邮件服务且账户的邮箱已验证时，可以先使用邮箱验证码登录；其他情况见[更换域名后无法登录](/operations/access#locked-out-after-change)。

### 所有人同时被限流 {#sign-in-rate-limited}

面板位于反向代理或 Cloudflare 之后，而访问方式仍为「直接访问」时，所有用户被视为同一地址，共用一份登录次数。

1. 打开「平台设置 → 访问与安全 → 访问方式与域名」，将访问方式改为实际使用的方式，见[选择访问方式](/operations/access#access-methods)。
2. 自有反向代理位于其他机器或 CDN 之后时，在同一页面的「额外信任的代理地址」中填写其出口地址或 CIDR 网段。

确认限流依据的地址：

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'sign-in rate limit keys on'
```

每个地址每分钟可以发起 20 次登录请求，每次登录需要两至三次。使用同一公网地址的用户还共用一份登录验证码的发信额度，该额度随「每小时发信上限」提高。遭受大量登录请求时，可在 Cloudflare 中为 `/api/v1/auth/` 添加速率限制规则。

### 邮箱验证码被锁定 {#email-code-locked}

同一账户 24 小时内输错邮箱验证码 10 次后，邮箱验证码登录停用，至首次输错后满 24 小时恢复。其他登录方式不受影响。

- 使用 Passkey 或 TOTP 登录，或改用曾经登录过该账户的浏览器。
- 确认为本人误操作后，可以在主机上提前解除：

  ```bash
  sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c \
    "DELETE FROM otp_failure_windows WHERE user_id = (SELECT id FROM users WHERE username = '<用户名>');"
  ```

### TOTP 与密码登录被暂停 {#factor-sign-in-paused}

在没有登录过该账户的浏览器中，24 小时内尝试 TOTP 或密码 5 次后，该方式在新浏览器中暂停，至首次尝试后满 24 小时恢复。

- 使用 Passkey 登录，或改用曾经登录过该账户的浏览器。
- 普通用户与管理员：由所有者在「用户管理」中生成登录链接，见[处理用户账户](/guide/administration#user-details)。
- 所有者：在主机上解除暂停，登录名使用小写：

  ```bash
  sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c \
    "DELETE FROM auth_factor_attempts WHERE bucket_key IN ('totp-login:anon:<登录名>', 'pw-login:anon:<登录名>');"
  ```

### 管理员登录等待批准 {#operator-sign-in}

使用「管理员登录」时，须在游戏中批准。批准者可以是任一管理员或所有者，也可以是登录者本人，其 Minecraft 账号须已在游戏中通过 `/link` 确认：

1. 批准者在游戏中执行 `/felis web op approve <页面显示的代码>`，查看请求所属的账户与确认码。
2. 核对无误后，执行 `/felis web op approve <代码> <账户名> <确认码>`。

没有收到验证码，或批准者收到没有待处理登录的提示时，选择「重新开始」并核对邮箱。

无法在游戏中批准时，改用 Passkey、TOTP 或密码登录。没有任何管理员可以登录时，见[恢复所有者登录](/operations/owner-recovery)。

### 查找登录失败记录 {#sign-in-audit}

在「平台 → 审计日志」的「动作」中输入 `auth.`，可以查看被拒绝的登录及其原因、来源地址。面板无法打开时，在主机上查询最近一小时的记录：

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c "
  SELECT created_at, action, actor, client_ip, payload->>'reason' AS reason
  FROM audit_logs
  WHERE action LIKE 'auth.%' AND created_at > now() - interval '1 hour'
  ORDER BY created_at DESC LIMIT 50;"
```

### 管理页面提示无权执行 {#admin-console-forbidden}

管理功能只能在管理控制台中使用。从其他地址打开管理页面时，面板显示「管理功能位于管理控制台」与管理控制台的地址，选择「前往管理控制台」并重新登录即可。未配置域名时，该地址为主机的 IP 地址。

所有者或管理员看到「当前账户无权执行此操作。」，或「当前账户无平台管理权限，无法访问此页面。」时：

1. 检查浏览器地址栏，确认域名与「平台设置 → 访问与安全」中的「管理控制台域名」一致。默认为 `op.console.<根域名>`，接入 Cloudflare Tunnel 时为 `op-console.<根域名>`。
2. 尚未设置任何域名时，管理功能仅在使用主机的 IP 地址打开面板时可用。将地址栏中的主机名替换为 IP 地址。
3. 管理控制台域名尚未解析时，在本机的 hosts 文件中添加一行 `<公网 IP> <管理控制台域名>`，再使用该域名访问。`sudo felis setup-link` 与 `sudo felis break-glass` 会显示该行内容。
4. 通过 SSH 隧道访问 `127.0.0.1` 时同样会被拒绝。在本机的 hosts 文件中将管理控制台域名指向隧道地址，再使用该域名访问。

管理控制台返回 `access_denied` 与 `operator console requests require the configured edge access path` 时，请求没有经过所设置的 Cloudflare Access 或反向代理。具体原因见面板的日志，该日志每 30 秒最多记录一条：

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'admin console request refused'
```

| 日志 | 处理方法 |
| --- | --- |
| `… which is no trusted proxy` | 请求没有经过受信任的代理。使用域名访问；自有反向代理须填入「额外信任的代理地址」，见[选择访问方式](/operations/access#access-methods) |
| `the request carries no Cloudflare Access assertion` | 请求没有经过 Cloudflare Access。检查 Access 应用是否包含管理控制台域名 |
| 其他内容 | Access 的凭据未通过验证。检查应用程序受众标签（AUD）是否与面板中的设置一致，以及主机能否访问 Cloudflare 下载签名密钥 |

### 面板操作报错 {#panel-errors}

| 提示 | 处理方法 |
| --- | --- |
| 会话已过期——请重新登录。 | 重新登录。连续 12 小时没有使用后，会话失效 |
| 当前账户无权执行此操作。 | 使用具有权限的账户，或见[管理页面提示无权执行](#admin-console-forbidden) |
| 无法连接 Felis。请检查网络…… | 刷新页面并重新登录。使用 Cloudflare Access 时，重新登录 Access |
| 服务暂时不可用，请稍后重试。 | 面板正在重启，或组件已停止。持续出现时见[平台服务未运行](#services-down) |
| 登录服务当前不可用。 | [数据库不可用](#database-unavailable) |
| 平台的部分组件暂时没有响应…… | 数秒后重试。提交过更改时，先确认其是否已生效。持续出现时见[平台服务未运行](#services-down) |
| 另一项平台任务正在执行…… | 等待当前的平台任务完成，进度显示在发起该任务的页面中 |
| 操作失败，平台内部出错……请求编号：… | 根据请求编号查找日志，见下文 |

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep '<请求编号>'
```

使用 [Felis-nano](/guide/nano) 时，在部署目录中执行 `sudo docker compose logs felis-nano`。

## 玩家与连接 {#player-problems}

### 玩家无法加入 {#players-cannot-join}

只有个别玩家无法加入时，按客户端的提示查找，见[无法连接服务器](/guide/join-problems)。所有玩家都无法加入时：

1. **确认端口**：在安全组与主机防火墙中放行 25565/tcp，见[端口](/guide/requirements#ports)。主机防火墙的命令如下：

   ::: code-group

   ```bash [firewalld（Rocky、CentOS、Fedora 等）]
   sudo firewall-cmd --permanent --add-port=25565/tcp
   sudo firewall-cmd --reload
   ```

   ```bash [ufw（Ubuntu、Debian）]
   sudo ufw allow 25565/tcp
   ```

   :::

   使用 firewalld 且网卡不属于默认区域时，须附加 `--zone=<区域>`，见[面板打不开](#firewalld-zone)。

2. **确认地址**：域名应解析到主机的公网 IP，不能经过 Cloudflare 代理（橙色云朵）。已设置根域名且有多台服务器时，使用 IP 地址连接须先[指定默认服务器](/guide/player-entry#single-server)；未设置根域名时进入最早创建的一台。
3. **确认游戏代理**：

   ```bash
   sudo k3s kubectl -n felis get pods -l app.kubernetes.io/component=velocity -o wide
   sudo felis logs velocity --tail=200
   ```

   | 现象 | 处理方法 |
   | --- | --- |
   | Pod 为 `Pending`，提示端口冲突 | 其他程序占用 25565 端口，停止该程序 |
   | 日志出现 `OutOfMemoryError` | 在「平台设置 → 访问与安全 → 游戏代理」中增加内存。代理会重启并断开全部玩家 |
   | 日志出现 `server list refresh failed` | 代理无法连接面板，见[内部接口错误](#internal-api-errors) |
   | 日志没有错误，但玩家仍无法连接 | 执行 `sudo k3s kubectl -n felis rollout restart deploy/felis-velocity`；使用[主控高可用](/guide/distributed#controller-ha)时，目标为 `daemonset/felis-velocity` |

4. **确认登录空间与大厅**：打开「管理 → 登录与大厅」（未启用正式大厅时，菜单名称为「登录空间」）。登录空间应为「运行中」；启用了正式大厅时，正式大厅也应为「运行中」。页面提示尚未创建时，见[登录空间或正式大厅不存在](#system-servers-missing)。
5. **确认进入策略**：在「平台设置 → 玩家进入」中检查，见[玩家进入策略的选项](/guide/player-entry#entry-policy)。更改后 15 秒内生效。

### 玩家加入时无法启动服务器 {#wake-refused}

玩家连接未运行的服务器而服务器没有启动时，游戏中显示原因。各条提示的处理方法见[服务器无法自动启动](/guide/join-problems#start-refused)。

提示「不久前刚启动过」表示服务器处于启动冷却中。玩家继续排队，冷却结束后服务器自动启动，无需处理。

### <span id="account-linking"></span>关联或认领失败 {#account-link-errors}

| 面板提示 | 处理方法 |
| --- | --- |
| 绑定码无效、已使用或已过期。请在游戏中执行 /link 获取新的绑定码。 | 在游戏中重新执行 `/link`，10 分钟内在「账户」页面输入新的绑定码 |
| 该 Minecraft 账号已关联至另一个面板账户。…… | 在登录页输入过绑定码时，平台会自动创建一个以该账号 UUID 为用户名的账户，可以直接登录该账户。需要关联其他账户时，由平台所有者在「用户管理」中打开该账户并选择「解除关联」，再在游戏中重新执行 `/link`。该账户名下已有服务器时，先转移服务器，见[处理用户账户](/guide/administration#user-details) |
| 请先关联 Minecraft 账号 | 先[关联账号](/guide/account#account-linking)，再认领服务器 |
| 超出配额。内存：已用……，操作后……，上限……<br>超出配额上限（服务器数量、CPU、内存或存储）。 | 由所有者提高服务器所属账户的[配额](/guide/administration#quotas) |
| 该服务器已被其他账户认领。 | 刷新服务器列表 |
| 服务器已进入放弃或删除流程…… | 在面板中选择「撤销」 |

在游戏中执行 `/link` 没有反应时，见[内部接口错误](#internal-api-errors)。

### <span id="internal-api"></span>内部接口错误 {#internal-api-errors}

游戏代理与登录空间通过集群内部的接口与面板通信。通信中断时，玩家看到「登录验证暂时不可用，请稍后重试。」，代理日志出现 `server list refresh failed`。

1. 确认面板正在运行，见[平台服务未运行](#services-down)。
2. 确认内部接口存在：

   ```bash
   sudo k3s kubectl -n felis get svc felis-api-internal
   ```

   不存在时，重新运行[安装命令](/operations/upgrade#update)。
3. 日志出现 `401` 时，两端的令牌不一致。重新启动两端，使其读取相同的令牌。该操作会断开全部玩家：

   ```bash
   sudo k3s kubectl -n felis rollout restart deploy/felis-api deploy/felis-velocity
   sudo k3s kubectl -n minecraft delete pod login-0
   ```

   使用[主控高可用](/guide/distributed#controller-ha)时，将命令中的 `deploy/felis-velocity` 替换为 `daemonset/felis-velocity`。

| 日志 | 含义 |
| --- | --- |
| `FELIS_…_TOKEN unset` | 缺少该令牌。重新运行安装命令 |
| `403 wrong_caller` | 令牌用于错误的组件。检查自行修改过的 Secret |
| `the X and Y tokens are the same value` | 两个组件的令牌相同。删除其中一个 Secret，重新运行安装命令 |

令牌的说明见 [Secret](/reference/configuration#secrets)。

## 服务器 {#server-problems}

### 服务器一直处于「启动中」 {#server-stuck-starting}

启动通常在 5 分钟内完成，首次启动与大型整合包耗时较长。

1. 打开服务器的「控制台」标签页，查看当前阶段、「技术详情」与安装输出。
2. 在主机上查看原因：

   ```bash
   sudo k3s kubectl -n minecraft describe pod <服务器>-0
   sudo k3s kubectl -n minecraft logs <服务器>-0 --tail=200
   ```

3. 按显示的内容处理：

   | 内容 | 处理方法 |
   | --- | --- |
   | `Insufficient memory`、可调度内存不足 | 降低服务器的内存，或停止其他服务器 |
   | `Insufficient cpu` | 停止其他服务器，或增加主机的 CPU |
   | 平台暂不启动此服务器 | 网络隔离规则缺失，或尚未包含主机当前的地址。在主控主机上重新运行[安装命令](/operations/upgrade#update)，完成后服务器自动继续启动 |
   | 服务端软件未能安装完成 | [服务端安装失败](#software-install) |
   | `ImagePullBackOff`、`ErrImagePull`、「主机无法从平台镜像仓库获取 Java 运行环境」 | [镜像仓库错误](#registry-errors) |
   | 日志中的插件、模组或配置错误 | 见[反复崩溃](/guide/server-problems#crash) |
   | `Permission denied`、`AccessDeniedException` | 自定义镜像在 `/data` 之外写入了文件，须修改镜像 |
   | 存储卷为 `Pending` | 检查主机的磁盘空间与存储类：`sudo k3s kubectl -n minecraft get pvc` |

4. 没有明显错误时，查看平台记录的原因：

   ```bash
   sudo k3s kubectl -n minecraft get minecraftserver <服务器> -o jsonpath='{.status.conditions}'
   ```

   | 原因 | 含义与处理方法 |
   | --- | --- |
   | `PodNotReady` | 游戏尚未开放端口。按第 3 步查看日志 |
   | `RconNotReachable` | 游戏已启动，但 RCON 无法连接。检查 `server.properties` 中的 RCON 设置是否被修改；自定义镜像须支持 RCON，并监听 25575 端口 |
   | `RconSecretUnavailable` | RCON 密码缺失，消息中给出缺少的 Secret |
   | `NodeAddressReachable` | 主机地址发生变化后尚未更新，见[主机地址发生变化](#host-address-changed)；或 Helm 参数 `networkPolicies.serverEgressAllowCIDRs` 的网段包含 Felis 主机或工作节点的地址，见[Helm 参数](/reference/configuration#helm-values) |
   | `NodeUnavailable` | 服务器所在的节点离线，见[故障切换](/guide/distributed#failover) |
   | `NetworkPolicyMissing`、`EgressGateUnavailable` | 网络隔离没有生效。重新运行[安装命令](/operations/upgrade#update) |
   | `MaintenanceInProgress` | [世界正被占用](#world-busy) |

长时间没有任何变化时，执行 `sudo felis logs operator`，确认 operator 正常运行。

### 服务器启动失败 {#server-failed}

状态为「启动失败」，表示服务器在时限内没有完成启动，且 3 次自动重试均已用完。

1. 打开服务器的「控制台」标签页，按日志与[服务器一直处于「启动中」](#server-stuck-starting)查找并排除原因。
2. 在「控制台」标签页选择「重试启动」。

服务器可以正常启动，但需要更长的时间时，在服务器的「设置」中延长[启动时限](/guide/server-settings#change-settings)。保存后当前的启动继续进行，无须选择「重试启动」。时限默认为 5 分钟，最长 60 分钟。

需要平台记录的完整原因时，在主机上查看：

```bash
sudo k3s kubectl -n minecraft describe minecraftserver <服务器>
```

原因为 `InvalidSpec` 时，服务器的设置无效，消息中给出具体的字段。

### 服务器因崩溃停止 {#server-crash-stopped}

服务器连续崩溃超过设定的次数后，平台不再自动重启，玩家加入也不会启动它。次数默认为 3，在服务器设置的「崩溃后自动重启」中修改；1 小时内未再崩溃时重新计数。

1. 在「控制台」标签页查看「进程退出前的最后输出」。
2. 提示「内存不足，进程被终止」时，在「设置 → 资源」中增加内存。
3. 其他情况按[反复崩溃](/guide/server-problems#crash)处理。
4. 选择「启动」，崩溃次数重新计算。

### 服务端安装失败 {#software-install}

选择服务端软件时提示「主机未能从服务端软件的官方下载站（……）读取版本信息」，表示主机未能访问括号中的地址。稍后重试；持续出现时，在网络中放行该地址，见[须放行的地址](/guide/deployment#offline-install)。

服务端文件在启动前下载并校验，安装过程的输出显示在服务器的「控制台」标签页中。需要完整输出或面板无法使用时，在主机上查看：

```bash
sudo k3s kubectl -n minecraft logs <服务器>-0 -c install-server
```

| 日志 | 处理方法 |
| --- | --- |
| `HTTP 403`、`HTTP 5xx` 或超时 | 下载站暂时不可用，或主机无法访问互联网。稍后重试 |
| `content does not match its published digest` | 下载的文件损坏。重试启动 |
| `the custom jar … is not in the server's files yet` | 在「文件」中上传 jar，或在「设置 → 服务端」中更正路径 |
| `the forge installer failed`（或 `neoforge`） | 查看安装器的输出。常见原因为内存不足，或无法访问 Maven 仓库 |
| `a forwarding mod … not found` | 该游戏版本没有可用的转发组件，更换游戏版本 |

已经安装完成的服务器再次启动时不需要下载。

### 运行环境不可用 {#runtime-unavailable}

服务器与程序使用的 Java 运行时和 frp 客户端在安装 Felis 后自动从 Docker Hub 复制，每天更新。复制依次处理 frp 客户端与 Java 25、21、17、8，首次通常需要数分钟，完成一项后即可创建使用该项的服务器或程序。

提示「所需的运行环境尚未就绪」时，等待数分钟后重试。持续出现时：

1. 查看复制进度：

   ```bash
   sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=build-tools --tail=50
   ```

2. 日志出现 `timeout`、`connection reset` 或 `connection refused` 时，主机无法访问 Docker Hub。按[通过代理安装](/guide/deployment#proxy)或[使用镜像加速地址](/guide/deployment#registry-mirrors)重新运行安装命令，或按[无法访问互联网的主机](#offline-build-tools)手动推送 `mirror/eclipse-temurin` 与 `mirror/frpc`。
3. 重新执行复制，完成后再次创建服务器或保存服务端设置：

   ```bash
   sudo felis mirror-build-tools
   ```

### 服务器无法停止 {#server-wont-stop}

有玩家在线时，服务器先通知玩家并等待 30 秒，期间可以[取消停止](/guide/server-power#stop)，随后保存世界。世界较大或正在备份时，需要数分钟。仍然无法停止时：

1. 在服务器的「设置 → 危险操作」中选择「强制结束」，见[强制结束](/guide/server-power#force-stop)。上次保存之后的改动可能丢失。
2. 仍无响应时，平台所有者在同一位置选择「应急停止」。世界不会被删除，但最近尚未保存的改动可能丢失。
3. 面板无法使用时，在主机上执行：

   ```bash
   sudo k3s kubectl patch minecraftserver <服务器> -n minecraft --type=merge -p '{"spec":{"desiredState":"Stopped"}}'
   sudo k3s kubectl scale statefulset <服务器> -n minecraft --replicas=0
   sudo k3s kubectl get pods -n minecraft -l felis.lolicon.best/server=<服务器>
   ```

状态显示「状态已过期」时，面板暂时无法读取服务器的状态，显示的内容可能不准确。面板会自动重试；持续出现时见[平台服务未运行](#services-down)。

::: danger 不要强制删除 Pod 或存储卷
强制删除后，游戏进程可能仍在运行并写入世界，造成世界损坏。
:::

### 服务器无人时不休眠或停止 {#idle-stop}

服务器默认在无人 10 分钟后休眠。没有休眠或停止时，检查：

| 原因 | 处理方法 |
| --- | --- |
| 「空闲自动处理」已关闭 | 在服务器的「设置」中启用，见[空闲处理](/guide/server-power#idle) |
| 提示「在线人数读取失败，空闲自动处理已暂停」 | 插件改变了 `/list` 命令的输出。恢复其默认格式，或更换插件 |
| 在线人数始终为 0，控制台无响应 | 服务器没有启用 RCON，见[为旧服务器补全设置](#system-server-fields) |
| 正在备份，或启动未满 3 分钟 | 等待 |

可以识别的 `/list` 输出为 `There are 3 of a max of 20 players online`、`There are 3/20 players online` 与 `There are 3 out of maximum 20 players online`。

### 空闲服务器停止而没有休眠 {#hibernate-fallback}

休眠会将服务器的内存移入主机的交换空间。交换空间不足、主机内核不支持或世界无法保存时，平台改为正常停止服务器，世界不受影响。

1. 查看原因：

   ```bash
   sudo k3s kubectl -n minecraft get events --field-selector involvedObject.name=<服务器> | grep -i hibernat
   ```

   查看主机的交换空间：

   ```bash
   sudo swapon --show
   ```

2. 按原因处理：

   | 原因 | 处理方法 |
   | --- | --- |
   | `insufficient_swap` | [添加交换空间](/guide/requirements#manual-swap)，大小不小于所有休眠服务器的内存之和 |
   | `unsupported_kernel` | 主机的内核无法按需将内存移入交换空间，增加交换空间没有作用。升级至 Linux 5.19 或更高版本的内核 |
   | `HibernateSkipped` | 世界无法保存。确认服务器已启用 RCON，见[服务器无人时不休眠或停止](#idle-stop) |
   | `incomplete` | 交换空间不足以容纳全部内存。增加交换空间 |

### 唤醒等待可用内存或 CPU {#wake-waiting-memory}

服务器休眠期间，空出的内存与 CPU 分配给了其他服务器。停止其他服务器后，唤醒自动继续，无需重新操作。等待可用内存且不需要保留运行状态时，也可以停止该服务器再重新启动，平台按当前设置重新申请资源。世界已经保存。

### 世界正被占用 {#world-busy}

备份、恢复、文件修改或下载期间，服务器不能启动，也不能执行其他世界操作。提示「请先完全停止服务器，再执行此操作。」时，服务器仍在关闭。

1. 在服务器「备份」标签页的「最近操作」与「文件」标签页中查看进行中的操作，等待其完成。正在下载的文件须等待浏览器完成传输，或在「最近操作」中选择「终止下载」。节点迁移失败时，由管理员[重试或放弃迁移](/guide/distributed#migrate-server)，后续步骤不适用。
2. 长时间没有完成时，在主机上查看任务：

   ```bash
   sudo k3s kubectl -n minecraft get jobs -l felis.lolicon.best/server=<服务器>
   ```

3. 确认任务已卡住后，将其删除。任务正在写入的内容会丢失；删除恢复任务后，须重新[恢复一个备份](/operations/backup#restore-worlds)，服务器才能启动：

   ```bash
   sudo k3s kubectl -n minecraft delete job <任务名称>
   ```

4. 没有任务，但仍提示被占用时，等待两分钟后重试；仍未恢复时，清除占用标记：

   ```bash
   sudo k3s kubectl -n minecraft annotate minecraftserver <服务器> felis.lolicon.best/maintenance-
   ```

### 登录空间或正式大厅不存在 {#system-servers-missing}

登录空间与正式大厅在安装时创建。「登录与大厅」（或「登录空间」）页面提示尚未创建时，由平台所有者选择「重新创建」，创建后自动启动。

提示「当前安装未配置登录空间与正式大厅的镜像」时，Helm 参数 `velocity.enabled` 为 `false`，该平台没有启用游戏代理。

### <span id="configuration"></span>为旧服务器补全设置 {#system-server-fields}

从早期版本升级的平台中，部分服务器可能没有空闲自动处理或 RCON，表现为无人时一直运行、在线人数始终为 0、控制台无响应。

打开「平台设置 → 访问与安全 → 系统服务器补全」：

1. 选择「执行补全」，为没有空闲设置的服务器设置默认值（无人 10 分钟后休眠）。已有的设置不会改变。
2. 需要启用 RCON 时，打开「为旧用户服务器启用 RCON」，再次选择「执行补全」。设置在服务器下次启动时生效。

使用自定义镜像的服务器不支持 RCON 时，启用后将无法启动，执行前须确认。

### 创建服务器或更换镜像被拒绝 {#game-images}

以下错误仅出现在使用自定义镜像的服务器中：

| 错误码 | 处理方法 |
| --- | --- |
| `image_not_in_registry` | 镜像不存在或已被清理。重新构建或推送该镜像 |
| `registry_unavailable` | [镜像仓库错误](#registry-errors) |
| `the registry no longer holds build …` | 该构建已被清理，在「设置」中重新选择镜像。需要长期保留的镜像，应加入白名单 |
| `image_change_unconfirmed` | 备份世界后，勾选「我已备份世界，确认更换镜像」 |

更换为更高的 Minecraft 版本后，世界不能再由旧版本打开。更换前应[创建备份](/guide/server-backups#back-up-now)。

### 删除服务器后世界仍然保留 {#world-volume-kept}

在面板中删除的服务器，由清理任务归档世界，随后移除属于该服务器的全部存储卷。使用 `kubectl` 直接删除服务器时，世界会保留，并继续占用该名称，创建同名服务器时提示 `world_volume_exists`。以下步骤仅适用于后一种情况。

服务器已不存在时，面板与「立即备份世界」均无法备份该世界，须在主机上手动处理：

1. 查询世界所在的卷，记下 `NAME` 与 `VOLUME` 两列的内容：

   ```bash
   sudo k3s kubectl -n minecraft get pvc -l felis.lolicon.best/server=<服务器>
   ```

2. 需要保留世界时，将其打包，第二条命令应列出世界目录中的 `level.dat`。多机部署时，在服务器原来所在的节点上执行：

   ```bash
   sudo tar -czf /root/<服务器>.tar.gz -C /var/lib/rancher/k3s/storage/<VOLUME>_minecraft_<NAME> .
   sudo tar -tzf /root/<服务器>.tar.gz | grep 'level\.dat$'
   ```

3. 删除该卷：

   ```bash
   sudo k3s kubectl -n minecraft delete pvc <NAME>
   ```

   ::: danger 该操作无法撤销
   未打包的世界将永久丢失。
   :::

4. 面板中仍显示该服务器时，将其删除，然后创建同名服务器。
5. 按[从下载的备份恢复](/guide/server-backups#restore-download)，将压缩包放回新服务器。

## 磁盘与主机 {#host-problems}

### 磁盘写满导致服务停止 {#disk-full-symptoms}

磁盘写满时，系统会停止部分组件以保护主机。常见现象包括面板无法打开、服务器停止、备份提示「磁盘空间不足」，以及组件状态为 `Evicted`。

1. 确认剩余空间：

   ```bash
   df -h / /var/lib/rancher/k3s
   ```

2. 按[释放磁盘空间](/operations/storage#free-space)腾出空间。
3. 等待约 5 分钟，组件自动恢复。执行 `sudo felis status` 确认。在此期间，该节点上的文件操作与离线修改白名单、封禁名单返回 `node_disk_full`。
4. 组件停留在 `ImagePullBackOff` 时，见[镜像未能自动恢复时](/operations/storage#disk-full-images)。

### k3s 证书即将过期 {#k3s-certificates}

k3s 的内部证书有效期为一年，重启 k3s 时自动续期。收到告警后，重启 k3s：

```bash
sudo systemctl restart k3s
sudo k3s certificate check --output table
```

服务器与玩家不受影响，面板约一分钟内恢复。多机部署时，工作节点上执行 `sudo systemctl restart k3s-agent`。

证书在剩余有效期不足 120 天时才会续期。CA 证书有效期为十年，更换方法见 [k3s 文档](https://docs.k3s.io/cli/certificate)。面板自身的证书见[使用自有证书](/operations/access#own-certificate)。

### 系统时钟未同步 {#clock}

时钟不准确会导致验证码失效、登录异常与异地副本同步失败。

1. 启用时间同步：

   ```bash
   sudo timedatectl set-ntp true
   timedatectl
   ```

   应显示 `System clock synchronized: yes`。
2. 仍未同步时，在防火墙中放行出站的 123/udp。

多机部署时，节点之间的时钟相差 90 秒或以上会触发告警，须在时钟不准确的节点上执行以上步骤。

时钟曾经超前时，每日备份、世界清理等定时任务的上次执行时间可能晚于当前时间，任务在到达该时间前不再执行。时钟恢复准确后，面板在 5 分钟内自动更正。面板没有运行时，手动更正：

```bash
sudo k3s kubectl get cronjobs -A
sudo k3s kubectl -n <命名空间> patch cronjob <名称> --subresource=status --type=merge \
  -p '{"status":{"lastScheduleTime":null,"lastSuccessfulTime":null}}'
```

## 备份与数据库 {#backups-database}

### 世界备份失败 {#backup-failures}

在服务器「备份」标签页的「最近操作」中查看失败原因。将指针移到失败原因上，可以查看日志中的原文。

| 提示、日志原文或错误码 | 处理方法 |
| --- | --- |
| 磁盘空间不足：世界大小……<br>磁盘空间不足，操作已停止……<br>`not enough free disk` | [释放磁盘空间](/operations/storage#free-space)。运行中的服务器需要更多空间，也可以停止后再备份，见[占用空间](/operations/backup#backup-contents) |
| 磁盘空间不足，恢复未开始，世界保持原样……<br>`not enough free disk to restore` | [释放磁盘空间](/operations/storage#free-space)后重试 |
| 复制世界超过 5 分钟，备份未完成。 | 停止服务器后再备份 |
| 服务器在世界副本得到确认前停止或重启，备份未完成。 | 重新创建备份 |
| 无法确认复制世界期间自动保存始终处于关闭状态，备份未完成。 | 重新创建备份 |
| 上一次恢复没有完成，世界可能不完整，无法备份……<br>`the last restore into … did not finish` | 世界可能新旧混杂。重新恢复一个备份；确认保留当前世界时，在「文件」中删除 `.felis-restore-incomplete` |
| `backup_store_full` | 备份总量达到上限。删除不需要的备份，或提高[备份存储上限](/guide/platform-settings#retention) |
| `backup_cooldown` | 距上次手动备份的时间过短，等待后重试 |
| `live_backup_console` | 无法与运行中的游戏通信。稍后重试，或停止服务器后备份 |
| `not_stopped` | 服务器正在启动或停止，稍后重试 |
| `maintenance_in_progress` | [世界正被占用](#world-busy) |
| 文件与文件夹超过……个，无法备份……<br>`more than 2000000 files and folders` | 世界目录中的文件与目录总数超过 200 万。删除不需要的文件后重新备份 |
| 备份归档未通过校验，任务未完成。 | 重新创建备份，或选择其他备份恢复。反复出现时，检查磁盘是否正常 |
| 任务内存不足，已被系统终止。 | 停止不需要的服务器后重试 |
| 任务超出时限，已被系统终止。 | 约 30 分钟后失败且没有日志时，任务未能启动。执行 `sudo k3s kubectl -n minecraft describe pod <Pod 名称>` 查看原因，常见原因为镜像缺失、存储卷不可用或所在节点离线 |
| `restore_in_progress` | 尚未结束的恢复、迁移或故障切换需要该备份，结束后再删除 |
| 备份标为「已损坏」 | 该备份无法恢复，请重新创建备份 |
| 任务失败，未留下具体原因……<br>`Job has reached the specified backoff limit` | 重试。反复失败时，查看下文的任务日志 |

任务结束后保留 24 小时。查看任务日志：

```bash
sudo k3s kubectl -n minecraft get jobs -l felis.lolicon.best/server=<服务器>
sudo k3s kubectl -n minecraft logs job/<任务名称>
```

### 备份或世界下载失败 {#download-failures}

| 提示或错误码 | 处理方法 |
| --- | --- |
| `export_busy` | 同时进行的下载过多。每个用户同时最多一个，全平台最多四个，每个用户每小时最多十二个。稍后重试 |
| `export_expired`、`this export has expired` | 下载准备完成后没有及时打开。重新下载，并允许浏览器下载文件 |
| `the download ended before the archive did` | 下载被取消、连接中断或速度过慢。重新下载，保持页面打开直至完成 |
| `backup_corrupt` | 该备份已损坏，选择其他备份 |
| `no such export` | 面板在下载期间重启。重新下载 |

中断的文件下载仍占用世界时，在「备份」标签页的「最近操作」中选择「终止下载」；面板无法使用时，在主机上释放：

```bash
sudo k3s kubectl -n minecraft delete job -l app.kubernetes.io/managed-by=felis-export,felis.lolicon.best/server=<服务器>
```

### 世界清理失败 {#world-cleanup-failed}

清理失败时世界不会丢失，任务在 15 分钟后再次运行。查看日志中的错误：

```bash
sudo k3s kubectl -n minecraft get jobs | grep felis-reaper
sudo k3s kubectl -n minecraft logs job/<任务名称>
```

日志末尾的汇总行给出各类结果的数量：

| 计数 | 含义与处理方法 |
| --- | --- |
| `skipped` | 处理失败的服务器，原因见上方的日志 |
| `corrupt` | 已损坏的备份，标为「已损坏」，应重新创建备份 |
| `verify_failed`、`expire_failed` | 无法读取或删除的备份，下次运行时重试。检查磁盘是否正常 |
| `store_full` | 备份存储已满，世界暂时保留。释放空间或提高上限 |
| `awaiting_stop` | 等待停止的服务器。持续数天时，检查该服务器是否反复启动 |
| `awaiting_node` | 世界位于失联节点上的服务器。世界保留至节点恢复，或所有者在服务器页面确认世界已丢失。该计数不会使任务失败 |

`felis.toml` 的 `[archive]` 内容有误，或面板中的保留策略无法读取时，任务不移除任何世界，并持续失败，直至问题解决。更正配置，或在「平台设置 → 通知与保留」中重新保存保留策略。

正在使用的世界被判定为闲置时，检查玩家加入记录是否正常上报，见[内部接口错误](#internal-api-errors)。

### 数据库备份过期 {#database-backup-overdue}

「控制面数据库备份」以红色显示「已过期」或「从未备份」，表示每日备份超过 26 小时没有成功。灰色的「从未备份」表示平台安装未满 26 小时，首次每日备份尚未执行，无需处理。升级提示 `pre-upgrade hooks failed` 时，原因相同。

1. 查看原因：

   ```bash
   sudo k3s kubectl -n felis get cronjob felis-db-backup
   sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
   ```

2. 按原因处理：

   | 原因 | 处理方法 |
   | --- | --- |
   | `connection refused` | [数据库不可用](#database-unavailable) |
   | 磁盘已满 | [释放磁盘空间](/operations/storage#free-space) |
   | `SUSPEND` 为 `True` | 执行 `sudo k3s kubectl -n felis patch cronjob felis-db-backup -p '{"spec":{"suspend":false}}'` |

3. 立即执行一次每日备份，成功后告警解除。在面板中选择「立即备份」不会解除该告警：

   ```bash
   sudo k3s kubectl -n felis create job felis-db-backup-$(date +%s) --from=cronjob/felis-db-backup
   ```

### 数据库不可用 {#database-unavailable}

数据库不可用时，登录、面板与服务器管理均无法使用，运行中的服务器不受影响。面板对请求返回 503 与 `platform_unavailable`；数据库仅短暂中断时，数秒后重试即可，并确认中断前提交的更改是否已生效。中断期间的审计记录保存在内存中（最多 5000 条），恢复后写入。

1. 查看状态与日志：

   ```bash
   sudo k3s kubectl -n felis get pods -l app.kubernetes.io/component=postgres
   sudo k3s kubectl -n felis describe deploy/felis-postgres | tail -n 30
   sudo k3s kubectl -n felis logs deploy/felis-postgres --tail=60
   sudo k3s kubectl -n felis logs deploy/felis-postgres -c upgrade-restore --tail=20
   sudo k3s kubectl -n felis logs deploy/felis-api -c migrate
   ```

2. 按显示的内容处理：

   | 内容 | 处理方法 |
   | --- | --- |
   | `Evicted`、`No space left on device` | [磁盘写满导致服务停止](#disk-full-symptoms) |
   | `ImagePullBackOff`、`ErrImagePull` | 恢复主机对 Docker Hub 的访问 |
   | `Insufficient memory` | 释放主机内存 |
   | `CreateContainerConfigError` | [重建数据库密钥](#recreate-db-secrets) |
   | `database files are incompatible with server` | [PostgreSQL 大版本](/operations/upgrade#postgresql-major) |
   | `database schema is newer than this felis build` | 当前版本低于数据库的版本，重新运行[安装命令](/operations/upgrade#update) |
   | 存储卷为 `Pending` | 集群没有默认存储类。执行 `sudo k3s kubectl get storageclass` 检查，并将其中一个存储类[设为默认](https://kubernetes.io/docs/tasks/administer-cluster/change-default-storage-class/) |
   | `… holds files and no PG_VERSION …` | 数据库目录不完整，平台没有改动其中的内容。见[平台数据库损坏](#database-damaged) |
   | `invalid page in block`、`could not locate a valid checkpoint record`、`PANIC` | 数据库文件损坏，见[平台数据库损坏](#database-damaged) |
   | `canceling statement due to statement timeout` | 查询过慢，执行下方的命令查看 |

   没有对应的内容时，可以重新运行[安装命令](/operations/upgrade#update)进行修复，数据库没有运行时同样适用。`felis db recover` 中途停止后除外，须先将其执行完成。

查看正在执行的查询：

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c \
  "SELECT pid, state, wait_event, left(query, 120) AS query FROM pg_stat_activity;"
```

数据库可以运行、但其中的数据有误时，[恢复数据库备份](/operations/backup#restore-database)。

#### 重建数据库密钥 {#recreate-db-secrets}

- **`felis-postgres-superuser` 或 `felis-db-jobs` 缺失**：重新运行安装命令，自动重新创建。
- **`felis-db-password` 缺失**：须使用原密码重新创建，再重新运行安装命令。先查看 `felis.toml` 中的数据库地址，其格式为 `postgres://felis:<密码>@felis-postgres…`：

  ```bash
  sudo k3s kubectl -n felis get secret felis-config -o jsonpath='{.data.felis\.toml}' | base64 -d | grep 'postgres://'
  ```

  将地址中的密码保存为文件，文件只包含密码，末尾没有换行。然后执行以下命令，并删除该文件：

  ```bash
  sudo k3s kubectl -n felis create secret generic felis-db-password --from-file=password=<文件> \
    --dry-run=client -o yaml | sudo k3s kubectl apply -f -
  ```

### 平台数据库损坏 {#database-damaged}

断电或磁盘故障可能损坏数据库文件，使数据库无法启动，此时面板中的恢复功能不可用。`felis db recover` 使用本机的数据库备份建立新的数据库，损坏的文件予以保留。

::: warning 仅在数据库确实损坏时使用
数据库因磁盘写满、镜像缺失或密钥缺失而无法启动时，先按[数据库不可用](#database-unavailable)处理，数据不会丢失。备份之后的账户、归属变更与设置在恢复后均会丢失，世界文件不受影响。
:::

在主控上执行：

1. 列出可用的备份与恢复步骤。该命令不会更改任何内容：

   ```bash
   sudo felis db recover
   ```

2. 使用列出的备份名称开始恢复：

   ```bash
   sudo felis db recover -yes felis-db-<时间>-<后缀>.tar
   ```

   命令先校验备份，再停止面板、operator 与数据库，随后恢复备份并重新启动平台。运行中的服务器不受影响。

3. 命令中途停止时，再次执行同一命令，或改用另一份备份。命令成功之前，不得手动启动平台的组件，也不得重新运行安装命令。
4. 重新登录并检查服务器：

   - 所有用户须重新登录。
   - 备份之后创建的服务器仍然存在，开启「服务器保护」且没有所有者，须[重新分配](/guide/administration#assign-server)。
   - 备份之后创建的世界备份不会出现在列表中。

5. 损坏的文件保存在数据库卷的 `pgdata-damaged-<时间>` 目录中，占用的空间与原数据库相同。确认平台运行正常后删除：

   ```bash
   sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- \
     sh -c 'rm -r /var/lib/postgresql/data/pgdata-damaged-*'
   ```

主控上的 `felis` 命令版本较早时没有该功能，须先重新运行一次[安装命令](/operations/upgrade#update)。本机没有可用的备份时，[从异地副本重建](/operations/offsite#rebuild)。

### 异地同步停止 {#offsite-stopped}

在「维护与备份 → 异地副本」中查看提示：

| 提示 | 处理方法 |
| --- | --- |
| `endpoint unreachable or credentials rejected` | 服务地址或访问密钥有误。选择「更换存储桶」更正，再选择「保存并检查」 |
| `bucket … does not exist` | 在存储服务中创建该存储桶 |
| `the credentials cannot write to the bucket`、`the credentials cannot delete … from the bucket` | 访问密钥缺少权限。在存储服务中授予读取、写入与删除权限 |
| 存储桶中的对象使用的加密密钥与本机不同 | 见[加密密钥](/operations/offsite#offsite-key) |
| 本机处于待命状态 | 本机由该存储桶重建。确定替代原主机时，选择「接管存储桶」 |
| 已接管此存储桶 | 另一台主机正在写入该存储桶。对方为演练主机时，在本机选择「接管存储桶」 |
| 最近成功同步为「从未」，且没有日志 | 同步任务被停用。检查 `sudo k3s kubectl -n felis get cronjob felis-offsite` |

处理后选择「立即同步」，状态变为「同步正常」时告警解除。查看日志：

```bash
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=offsite --tail=100
```

## 邮件与告警 {#mail-alerts}

### 邮件无法送达 {#mail-problems}

1. 打开「平台设置 → 通知与保留 → 邮件服务」，确认显示「面板设置」。显示「未配置」时，先[配置邮件服务](/guide/platform-settings#mail-relay)。
2. 选择「发送测试邮件」，并检查收件箱与垃圾邮件文件夹。
3. 按提示处理：

   | 提示或错误码 | 处理方法 |
   | --- | --- |
   | `smtp_unreachable`、`smtp_tls`、`smtp_auth`、`smtp_auth_unencrypted`、`smtp_sender_refused`、`smtp_recipient_refused`、`smtp_failed` | 见[邮件中继的错误码](/operations/monitoring#mail-relay) |
   | `mail_rate_limited` | 每小时发信数量达到上限（默认 120），或某一类邮件达到其份额。上限计入全部邮件，包括账户通知与服务器通知；登录验证码与服务器通知各自只能使用其中一部分，另有少量额度留给账户通知。稍后重试，或提高「每小时发信上限」 |
   | `mail_undeliverable` | 邮件服务器拒绝了邮件，在日志中查看原因 |
   | `mail_settings_changed` | 设置已被其他人修改，刷新页面后重新填写 |

4. 可以收到测试邮件，但收不到告警时，确认所有者已在「账户 → 邮箱验证」中验证邮箱。告警只发送给所有者。
5. 可以收到测试邮件，但收不到登录验证码时，确认该邮箱已在账户中验证。登录验证码只发送到已验证的邮箱，登录页对任何地址都显示相同的提示。首次登录或尚未绑定邮箱时，使用[游戏绑定码](/guide/account#account-linking)登录。

查看邮件服务器返回的内容：

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep -i smtp
```

## 文件与计划任务 {#files-schedules}

### 文件操作被拒绝 {#file-manager-errors}

| 错误码 | 处理方法 |
| --- | --- |
| `server_transitioning`、`not_stopped` | 服务器正在启动或停止，稍后重试 |
| `maintenance_in_progress` | [世界正被占用](#world-busy) |
| `file_changed` | 文件已被其他人或服务器修改。选择「载入最新内容」后重新编辑，或选择「仍然覆盖」 |
| `file_exists` | 已有同名文件。更换名称，或选择「替换」 |
| `volume_full` | 服务器的磁盘配额已用完，或主机磁盘空间不足。先在「监控」中查看磁盘用量：接近配额时删除文件或增加存储，见[磁盘已满](/guide/server-resources#disk-full)；明显低于配额时释放主机磁盘空间，见[释放磁盘空间](/operations/storage#free-space) |
| `upload_staging_full` | 主机的剩余空间不足 10%，见[释放磁盘空间](/operations/storage#free-space) |
| `node_disk_full` | 服务器所在节点的磁盘已满，或数分钟前曾满。[释放该磁盘的空间](/operations/storage#free-space)，约 5 分钟后重试 |
| `too_large` | 文件超过 5 MiB，不能在线编辑。下载修改后重新上传 |
| `path_protected` | `server.properties`、`config` 与 `config/paper-global.yml` 由平台管理，不能移动或重命名 |
| `bad_path` | 路径不合法，或该文件不能读取，例如 `config/paper-global.yml` |
| `archive_unsafe`、`archive_symlink` | 压缩包包含链接或指向目录之外的文件。在本机解压并重新打包 |
| `archive_invalid` | 压缩包损坏，重新打包 |
| `archive_encrypted` | 压缩包设有密码。重新打包为无密码的压缩包后上传 |
| `type_conflict` | 文件与目录同名，先删除或改名其中之一 |
| `bad_url`、`download_failed` | 地址不是公开的 HTTP(S) 地址，或下载失败。检查地址 |
| `source_is_page` | 网址返回的是网页，文件未下载。使用文件的直接下载地址 |
| `proxy_dns` | 主机的 DNS 将域名解析为代理软件的虚拟地址（`198.18.0.0/15`）。关闭代理软件的 fake-IP 模式，或为主机设置常规 DNS |
| `too_many_file_ops` | 正在进行的文件操作过多，等待其中一个完成后重试 |
| `too_many_uploads` | 同时进行的大文件上传超过 4 个，等待其中一个完成 |
| `upload_not_found` | 上传已取消，或中断超过 6 小时。重新上传 |
| `export_busy` | 同时进行的下载过多。每个用户同时最多 4 个，全平台最多 8 个，每个用户每小时最多 120 个 |
| `files_timeout` | 操作可能仍在进行。约两分钟后选择「刷新」确认结果 |
| `files_interrupted` | 操作中途终止，可能只完成了一部分。选择「刷新」检查结果后重试 |
| `files_no_room` | 主机的内存或 CPU 不足，稍后重试，或停止其他服务器 |
| `rollback_incomplete` | 解压或复制中断，原有内容保留在提示的目录中。检查该目录后再重试 |

大文件上传与解压在后台进行，最长 2 小时，关闭页面后仍会继续。查看任务日志：

```bash
sudo k3s kubectl -n minecraft get jobs -l felis.lolicon.best/server=<服务器>,app.kubernetes.io/managed-by=felis-files
sudo k3s kubectl -n minecraft logs job/<任务名称>
```

### 计划任务没有执行 {#schedule-errors}

在「计划任务」标签页查看最近一次的结果与详情：

| 结果 | 详情 | 处理方法 |
| --- | --- | --- |
| 已跳过 | 「服务器未在运行，控制台命令与重启未执行。」「服务器处于休眠状态，休眠期间的控制台命令与重启未执行。」「服务器已经是关闭状态。」「服务器已经在运行。」「服务器尚未创建世界存档。」 | 执行时服务器不处于所需的状态，无需处理。需要在休眠或停止时执行命令，在命令之前添加启动步骤，见[计划任务](/guide/schedules) |
| 部分执行 | 「服务器处于休眠状态，休眠期间的控制台命令与重启未执行。」 | 其余步骤已经执行，处理方法同上 |
| 已跳过 | 「服务器所有者已变更，任务已自动停用。……」「最后保存此任务的账户已无权管理该服务器，任务已自动停用。……」 | 由现任所有者或有权限的账户检查后重新保存 |
| 错过 | 「计划时间点平台服务未在运行。」「任务在计划时间后的 10 分钟内未能开始执行。」 | 下次照常执行，一次性任务须重新设置 |
| 失败 | 「平台服务在执行过程中停止。」 | 执行期间面板重启，检查服务器的状态 |
| 失败 | 「服务器在 15 分钟内未能停止。」 | [服务器无法停止](#server-wont-stop) |
| 失败 | 「世界被其他操作占用超过 15 分钟。」「服务器或其所在节点在 2 小时内持续被占用或未就绪，该步骤未执行。」 | [世界正被占用](#world-busy)；所在节点离线时，见[故障切换](/guide/distributed#failover) |
| 失败 | 「备份失败：……」「备份未能在等待时限内完成。」「备份存储已满，请联系管理员清理空间。」 | [世界备份失败](#backup-failures) |
| 失败 | 「服务器所有者的备份存储份额已用尽。……」 | 删除该所有者的旧备份，或提高[备份存储上限](/guide/platform-settings#retention) |
| 失败 | 「无法启动服务器：……」「服务器未能在等待时限内就绪。」「服务器启动失败。」 | [服务器启动失败](#server-failed) |
| 失败 | 「备份任务在读取结果前已被移除。……」 | 在「备份」标签页的备份列表中确认是否已生成新的备份 |
| 失败 | 「备份已完成，为备份停止的服务器未能恢复运行：……」 | 备份可以使用。按提示中的原因处理后，手动启动服务器 |
| 失败 | 「无法连接服务器控制台。」 | 服务器没有启用 RCON，见[为旧服务器补全设置](#system-server-fields)；或服务器暂时没有响应，查看控制台日志 |
| 失败 | 「服务器未能执行控制台命令，请检查命令内容。」「命令执行失败：……」 | 在「控制台」中执行该命令，按服务器的答复更正 |
| 失败 | 「服务器未在时限内答复该命令，命令可能已经执行。……」 | 在控制台日志中确认结果后，再决定是否重新执行 |

执行时间与预期不符时，检查任务的时区，见[计划任务](/guide/schedules)。

## 自定义镜像与构建 {#builds-images}

本节仅适用于启用[自定义容器镜像](/guide/platform-settings#runtime-mode)的平台。

### 镜像构建失败 {#build-failures}

在「构建流水线」中打开失败的构建，选择「扫描与日志」查看原因：

| 原因 | 处理方法 |
| --- | --- |
| `the scan blocked the image` | 镜像包含严重漏洞或泄露的密钥。升级相关组件后重新构建；确认可以接受时，将编号加入 `[registry] scan_accept` |
| 下载基础镜像或软件包失败 | 构建期间不能访问互联网。Dockerfile 须基于内部镜像仓库中的镜像，例如 `mirror/eclipse-temurin:21-jre`，并包含全部所需的文件 |
| `it changed after approval`、`context_changed` | 投稿在审核后被修改。重新下载、审核并批准 |
| `uploads_full`、`submission_quota_exceeded` | 删除不需要的投稿，或提高[上传限制](/operations/storage#upload-limits) |
| `must target the internal registry` | 镜像名称须指向内部镜像仓库 |
| `push` 返回 `403` | 目标位于保留的 `felis/` 或 `mirror/` 下，更换名称 |
| `push` 返回 `401` | 重新运行安装命令，自动重新创建推送凭据 |
| `the node stopped the build pod: …` | 提示中包含 `build_disk_limit` 时，构建占用的磁盘超过该值（默认 12Gi），提高该值并确认主机空间充足；其他情况下[释放主机的磁盘空间](/operations/storage#free-space) |
| `… ran out of memory (build_mem_limit = …)` | 构建占用的内存超过 `build_mem_limit`，在 `[registry]` 中提高该值 |
| `the build ran past its … deadline; …`、`no node could take the pod: …` | 分号或冒号之后的内容为具体原因。`ImagePullBackOff` 表示构建工具缺失，执行 `sudo felis mirror-build-tools` |
| `NetworkPolicy is not enforced` | 集群没有执行网络策略。检查 k3s 是否以 `--disable-network-policy` 启动 |

查看各步骤的完整日志：

```bash
sudo k3s kubectl -n felis-build get jobs,pods
sudo k3s kubectl -n felis-build logs job/<构建任务> --all-containers --prefix
```

`[registry]` 设置的修改方法见[手动修改](/reference/configuration#manual-edit)。镜像通过扫描后不会再次扫描；需要重新扫描时，执行 `sudo felis mirror-build-tools` 更新漏洞库，再重新构建。

### 构建无法开始 {#build-pods-not-starting}

| 现象 | 处理方法 |
| --- | --- |
| 一直显示「排队中」 | 同时进行的构建达到上限（默认 2 个），等待其他构建完成。面板重启后，构建须等待用户命名空间的检查得出结果；检查每分钟重复一次，未通过的原因见 `sudo felis logs api` |
| `build_not_started` | 投稿已批准，但构建没有启动。在「构建流水线」的构建表单中导入该投稿并开始构建 |
| `mirror/buildkit` 或 `mirror/trivy` 出现 `ImagePullBackOff` | 构建工具尚未复制到镜像仓库。确认主机可以访问互联网，执行 `sudo felis mirror-build-tools` |
| `failed to download vulnerability DB`，或漏洞库过期的告警 | 执行 `sudo felis mirror-build-tools` |
| `rootlesskit` 错误，例如 `operation not permitted` | 主机禁止普通用户创建用户命名空间，见下文 |
| 设置 `build_user_namespaces = "on"` 后无法构建 | 主机不支持该功能，改为 `"auto"` |

允许普通用户创建用户命名空间，按主机的系统执行。该设置影响主机上的全部程序：

::: code-group

```bash [Rocky、CentOS、RHEL、Fedora]
echo 'user.max_user_namespaces = 28633' | sudo tee /etc/sysctl.d/99-zz-felis-build.conf
sudo sysctl --system
```

```bash [Ubuntu 23.10 及更高版本]
echo 'kernel.apparmor_restrict_unprivileged_userns = 0' | sudo tee /etc/sysctl.d/60-felis-build.conf
sudo sysctl --system
```

:::

- Rocky Linux、CentOS、RHEL 与 Fedora 默认允许，仅在 `sudo sysctl user.max_user_namespaces` 的结果为 0 时需要该设置。
- Ubuntu 24.04 及更高版本通常无需该设置，保持 `build_user_namespaces = "auto"` 即可。

#### 无法访问互联网的主机 {#offline-build-tools}

在可以访问互联网的计算机上获取以下镜像，再推送到内部镜像仓库。未启用自定义容器镜像时，只需推送 `eclipse-temurin`，以及 [frp 客户端](/guide/programs#frp)使用的 `frpc`。镜像的处理器架构须与主机相同。来源为 `docker.io` 的镜像可以经[加速地址](/guide/deployment#registry-mirrors)自动复制，主机能访问加速地址时无需手动推送。

| 内部名称 | 来源 |
| --- | --- |
| `mirror/buildkit:v0.35.2` | `docker.io/moby/buildkit:v0.35.2` |
| `mirror/buildkit:v0.35.2-rootless` | `docker.io/moby/buildkit:v0.35.2-rootless` |
| `mirror/trivy:0.77.0` | `ghcr.io/aquasecurity/trivy:0.77.0` |
| `mirror/trivy-db:2` | `mirror.gcr.io/aquasec/trivy-db:2` |
| `mirror/trivy-java-db:1` | `mirror.gcr.io/aquasec/trivy-java-db:1` |
| `mirror/eclipse-temurin:<8、17、21 或 25>-jre` | `docker.io/library/eclipse-temurin:<版本>-jre` |
| `mirror/frpc:0` | `docker.io/fatedier/frpc:v0.73.0` |

以下步骤在主控上执行：

1. 查看 `platform` 用户的密码：

   ```bash
   sudo k3s kubectl -n felis get secret felis-registry-auth -o jsonpath='{.data.platform}' | base64 -d
   ```

2. 转发镜像仓库的端口，推送完成前保持该命令运行：

   ```bash
   sudo k3s kubectl -n felis port-forward svc/registry 5000:5000
   ```

3. 打开另一个终端，以 `platform` 用户将镜像推送到 `localhost:5000/<内部名称>`。

两个漏洞库须定期重新推送。

### 镜像仓库错误 {#registry-errors}

1. 检查镜像仓库是否运行，以及主机的地址设置是否正确：

   ```bash
   sudo k3s kubectl -n felis get pods -l app.kubernetes.io/component=registry
   sudo k3s kubectl -n felis get svc registry -o jsonpath='{.spec.clusterIP}{"\n"}'
   sudo cat /etc/rancher/k3s/registries.yaml
   ```

2. 按现象处理：

   | 现象 | 处理方法 |
   | --- | --- |
   | 拉取 `registry.felis.svc:5000/…` 时无法解析名称，或 `registries.yaml` 中的地址与上面的地址不同 | 重新运行安装命令，自动更新该文件。文件中有其他自定义内容时，按[手动添加镜像仓库地址](#registries-yaml)操作。工作节点须在该节点上重新运行[工作节点的安装命令](/guide/distributed#add-worker-steps)，无需新的令牌 |
   | 推送返回 `401` | 重新运行安装命令，然后执行 `sudo k3s kubectl -n felis rollout restart deploy/registry deploy/felis-api` |
   | 推送较大的镜像时中断 | 镜像仓库的内存不足（上限 2Gi），减小单层的大小 |
   | 镜像全部丢失 | 执行 `sudo felis mirror-build-tools` 恢复 Java 运行时与构建工具，再从投稿重新构建用户镜像 |
   | 存储卷为 `Pending` | 集群没有默认存储类。执行 `sudo k3s kubectl get storageclass` 检查，并将其中一个存储类[设为默认](https://kubernetes.io/docs/tasks/administer-cluster/change-default-storage-class/) |

#### 手动添加镜像仓库地址 {#registries-yaml}

`/etc/rancher/k3s/registries.yaml` 含有[其他设置](/guide/deployment#own-registries-yaml)时，安装器保持该文件不变。编辑该文件，在已有的 `mirrors:` 之下加入以下条目，`<地址>` 为上述命令显示的 IP 地址：

```yaml
mirrors:
  "registry.felis.svc:5000":
    endpoint:
      - "http://<地址>:5000"
```

保存后重启 k3s，运行中的服务器不受影响：

```bash
sudo systemctl restart k3s
```

工作节点上的服务为 `k3s-agent`。
