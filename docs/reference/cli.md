---
title: 命令行参考
description: 主控主机上的 felis 管理员命令：各子命令的用法、主要参数及其影响。
---

# 命令行参考 {#cli}

本页说明运维人员在 Felis 主控主机上使用的 `felis` 命令：命令的工作方式、各子命令的作用、用法与主要参数，以及会更改哪些内容。需要组合多条命令的操作步骤见各条目链接的运维页面。

## 管理员命令 {#wrapper}

安装器在主控主机上写入管理员命令 `/usr/local/bin/felis`。它是一个调用 `k3s kubectl` 的脚本，以两种方式执行子命令：

- **在主机上执行**：`status`、`logs`、`mirror-build-tools`、`db recover` 与 `node` 的 `list`、`token`、`allow-peer`、`revoke-peer`、`allow-controller`、`revoke-controller` 直接调用 `k3s kubectl`、`k3s token`、`firewall-cmd` 或 `ufw`。
- **在 felis-api 中执行**：其余子命令通过 `kubectl exec` 在 Deployment `felis-api` 的 `api` 容器中运行同名的 `felis` 子命令。终端可交互时以交互方式运行，因此 `break-glass` 等全屏控制台可以直接使用。这类命令要求 felis-api 正在运行。

`converge`、`domain` 与 `node` 的 `approve`、`fence` 以[平台任务](/operations/#task-rules)的形式交给 felis-api 执行：与面板共用同一个任务位，任务出现在面板的任务记录中，审计记录的执行者为 `command-line`。命令等待任务结束后输出任务日志，任务成功时退出状态为 0，失败时为 1。

通用约定：

- 管理员 kubeconfig `/etc/rancher/k3s/k3s.yaml` 仅 root 可读，所有子命令都须以 `sudo` 运行，否则输出 `felis: this command must run as root` 与正确的写法，退出状态为 1。
- felis-api 没有运行时，在其中执行的子命令输出 `felis: the panel service (felis-api) is not running, so this command cannot run now.`，退出状态为 1，处理方法见[平台服务未运行](/operations/troubleshooting#services-down)。
- `felis`、`k3s` 与 `helm` 位于 `/usr/local/bin`。Rocky Linux、AlmaLinux、CentOS 与 RHEL 的 `sudo` 不搜索该目录，因此安装器在 `/usr/bin` 中创建指向它们的链接。仍出现 `command not found` 时，重新运行安装命令，或使用完整路径，例如 `sudo /usr/local/bin/felis status`。
- `felis -h` 列出管理员命令的子命令；在 felis-api 中执行的子命令支持 `felis <子命令> -h` 显示其用法。
- 在 felis-api 中执行的子命令，参数可使用一个或两个短横线：`-new-link` 与 `--new-link` 等价。
- 控制面命名空间默认为安装时的 `FELIS_NAMESPACE`（默认 `felis`），运行时可用同名环境变量覆盖，例如 `sudo FELIS_NAMESPACE=felis felis status`。
- 退出状态：成功为 0；失败或检查发现问题为 1；用法错误为 2。
- 在 felis-api 中执行的子命令读写的是容器内的文件系统。需要保存输出时，重定向标准输出到主机上的文件，不要使用写入文件的参数。

工作节点上的 `felis` 是完整的二进制，只用于[加入集群](/guide/distributed#add-workers)。

## 命令一览 {#overview}

| 命令 | 执行位置 | 用途 | 面板对应位置 |
| --- | --- | --- | --- |
| [`felis setup-link`](#setup-link) | felis-api | 生成创建首位所有者的一次性设置链接 | 无 |
| [`felis break-glass`](#break-glass) | felis-api | 无所有者能够登录时使用的应急控制台 | 无 |
| [`felis version`](#version) | felis-api | 显示 felis-api 的版本 | 无 |
| [`felis status`](#status) | 主机 | 列出控制面的 Pod、Service 与定时任务，以及各服务器的状态 | 「维护与备份 → 状态」 |
| [`felis logs`](#logs) | 主机 | 跟踪控制面组件的日志 | 无 |
| [`felis doctor`](#doctor) | felis-api | 执行一次全部健康检查 | 「维护与备份 → 诊断 → 健康检查」 |
| [`felis update`](#update) | felis-api | 检查 felis-api 的已安装版本与可用版本 | 「维护与备份 → 版本更新」 |
| [`felis db audit-export`](#audit-export) | felis-api | 导出审计日志 | 「维护与备份 → 备份」 |
| [`felis db recover`](#db-recover) | 主机 | 数据库损坏时，以备份建立新的数据库 | 无 |
| [`felis mirror-build-tools`](#mirror-build-tools) | 主机 | 立即运行一次构建工具同步 | 无 |
| [`felis converge`](#converge) | felis-api | 修复玩家入口，为较早创建的服务器补全默认设置 | 「平台设置 → 访问与安全」→「系统服务器补全」 |
| [`felis domain`](#domain) | felis-api | 检查或更换根域名 | 「平台设置 → 访问与安全」→「访问方式与域名」→「根域名」 |
| [`felis access`](#access) | felis-api | 将访问方式切换为直接访问 | 「平台设置 → 访问与安全」→「访问方式与域名」 |
| [`felis node`](#node) | 主机；`approve`、`fence` 在 felis-api | 列出节点、生成接入令牌、维护节点的防火墙放行规则，批准工作节点与隔离失联节点 | 「平台设置 → 分布式」 |
| [`felis server-migrate`](#server-migrate) | felis-api | 将停止的服务器迁移到另一个节点 | 「服务器」列表右侧的「停服迁移」 |
| [`felis nano setup`](#nano-setup) | Felis-nano 容器 | 在 Felis-nano 上创建所有者并输出一次性初始化链接 | 无 |

## 安装与访问 {#setup-and-access}

### felis setup-link {#setup-link}

所有者尚未设置登录方式时，签发创建所有者的一次性设置链接，有效期 30 分钟，之前未使用的链接失效。所有者已有任何登录方式（包括密码）时，只显示面板地址。

```bash
sudo felis setup-link [-new-link] [-proxy-settings] [-public-host <地址>]
```

- 登录空间和大厅系统服务器不存在时先创建它们；未能就绪时输出问题列表，不影响设置链接。
- 面板地址为内网地址时，同时提示从外部网络访问的方法。
- 指定 `-new-link` 时，若所有者已有登录方式，命令报错，退出状态为 1。无法登录时，使用 [`felis break-glass`](#break-glass)。
- 未设置根域名时，`-public-host` 指定本次链接使用的 IP 地址。省略时使用平台记录的[公网地址](/guide/requirements#public-address)，没有公网地址时使用节点地址。此时管理控制台只能通过 IP 地址打开，因此不接受主机名；需要以域名打开时，先运行 `sudo felis domain set <根域名>`，见[设置或更换根域名](/operations/access#change-domain)。
- 签发的设置链接是最后一项输出。已设置根域名且不经过反向代理或 Tunnel 时，链接之前有一行 hosts 文件内容，供域名尚未解析时在浏览器所在的计算机上使用。
- 指定 `-proxy-settings` 时，只显示 Velocity 运行在其他主机时所需的设置，不签发链接。
- 安装器在安装结束时运行一次该命令。

**更改内容**：签发新链接时，之前签发的未使用链接失效。

**另见**：[网页初始化](/guide/deployment#setup-wizard)。

### felis break-glass {#break-glass}

在 felis-api 中打开应急控制台，在没有所有者能够登录时恢复访问。控制台直接操作数据库，要求 felis-api 与 PostgreSQL 正在运行。

```bash
sudo felis break-glass
```

控制台提供四项操作：

| 操作 | 作用 |
| --- | --- |
| **Provision or reset the Owner account** | 创建或重置所有者，输出一次性设置链接，并重新启用本地会话登录。 |
| **Add an Operator account** | 新增一个管理员账户，不改变全局登录设置。 |
| **Halt a running server** | 停止一台服务器，执行前须确认。正在执行且稍后会重新启动该服务器的计划任务随之结束。 |
| **Back up a world now (Sync)** | 归档一台服务器的世界。 |

已存在管理人员账户时，控制台先通过邮件验证码确认执行者；无法验证时须输入 `OVERRIDE` 才能继续。每次运行都写入来源为 `break-glass` 的审计记录。控制台 30 分钟没有按键时自动关闭。

**面板**：无。该控制台按设计在没有面板时也能使用。

**另见**：[应急访问](/operations/owner-recovery#break-glass)。

### felis version {#version}

显示 felis-api 所运行二进制的版本、构建所用的 Go 版本与平台，以及已知时的源码修订号。

```bash
sudo felis version
```

该命令不更改任何内容。

## 状态与诊断 {#status-and-diagnostics}

### felis status {#status}

列出控制面命名空间中的 Pod、Service 与 CronJob，以及每台服务器的期望状态（`WANTED`）、当前状态（`STATE`）与在线人数（`PLAYERS`）。

```bash
sudo felis status
```

**面板**：「维护与备份 → 状态」显示节点、内存、控制面组件与游戏代理的状态。

**另见**：[检查安装结果](/guide/deployment#verify-install)。

### felis logs {#logs}

持续输出控制面组件的日志，按 Ctrl+C 结束。

```bash
sudo felis logs [api|operator|postgres|velocity|artifacts|registry] [kubectl logs 参数]
```

- 未指定组件时输出 felis-api 的日志；组件名称不在上述范围内时，退出状态为 2。游戏服务器的日志在面板中该服务器的「控制台」标签页查看。
- 组件之后的参数原样传给 `kubectl logs`，例如 `sudo felis logs operator --tail=100`。
- 启用主控高可用后，`velocity` 输出全部主控上游戏代理的日志，每行以 Pod 名称开头。

### felis doctor {#doctor}

执行一次全部健康检查，按领域分组输出结果，并给出进一步排查的位置。

```bash
sudo felis doctor
```

- 按看门狗 CronJob 的参数执行看门狗的全部检查，另外检查该 CronJob 是否被暂停或最近一次运行失败、告警能否送达，以及是否已设置心跳地址。告警邮件处于暂停状态时，报告给出恢复发送的时间。
- 不发送邮件，不发送心跳，也不改变看门狗的状态，可随时运行。
- 最后一行为结果汇总，例如 `checks finished: 2 problem(s): 1 critical, 1 warning(s)`，没有问题时为 `no problems found`。
- 退出状态：全部检查通过为 0，发现任何问题为 1。没有配置邮件服务时，告警一项显示为未检查，不影响退出状态；无法读取记录的项目同样显示为未检查。

**面板**：「维护与备份 → 诊断 → 健康检查」。

**另见**：[诊断](/operations/monitoring#diagnostics)、[故障排查](/operations/troubleshooting#first-steps)。

## 版本与数据 {#versions-and-data}

### felis update {#update}

检查 felis-api 的已安装版本与可用版本，不做任何更改。

```bash
sudo felis update [--window-check]
```

- 发布版比较已安装版本与最新的稳定发布版；开发快照比较构建所用的提交与最新已发布的开发快照。
- CronJob `felis-update-check` 每天以 `felis update --record` 运行，并保存结果供面板显示。
- 集群安装通过在主控主机上重新运行安装命令升级。存在可用更新时，检查结束后给出完整的升级命令，开发快照的命令附带 `--dev`；`--apply` 会被拒绝。
- 只有 felis-api 有版本检查。以参数选择其他组件（`--all` 选择全部组件）时，命令只说明该组件随安装命令一起升级。`--velocity-jar` 不产生任何作用。
- `--window-check` 只检查面板中设置的维护窗口：窗口已设置且尚未开始时，退出状态为 1。安装命令在升级前执行该检查。

**面板**：「维护与备份 → 版本更新」的「组件版本」卡片。

**另见**：[查看可用版本](/operations/upgrade#component-versions)、[升级 Felis](/operations/upgrade#update)。

### felis db audit-export {#audit-export}

以 JSON Lines 格式按时间从旧到新输出审计记录。

```bash
sudo felis db audit-export [-since 日期] [-until 日期] > audit.jsonl
```

- `-since`（含）和 `-until`（不含）接受日期（`2026-01-31`，按 UTC 零点）或 RFC 3339 时间点。
- 记录输出到标准输出，以重定向保存到主机上的文件。
- 输出超过 10 分钟无人读取时，命令以退出状态 1 结束。

**面板**：「维护与备份 → 备份」→「导出审计日志」。

**另见**：[导出审计日志](/operations/monitoring#audit-export)。

### felis db recover {#db-recover}

平台数据库的文件损坏、数据库无法启动时，以本机的数据库备份建立新的数据库。

```bash
sudo felis db recover [-yes] [备份名称]
```

- 未指定 `-yes` 时只说明恢复步骤并列出可用的备份，不做任何更改。
- 指定 `-yes` 与备份名称时，依次校验备份、停止 felis-api、operator 与数据库、保留损坏的文件、恢复备份并重新启动平台。运行中的服务器不受影响。
- 中途停止时，再次执行同一命令，或改用另一份备份。命令成功之前，平台保持停止。
- 需要 CronJob `felis-db-backup` 存在。

**更改内容**：备份之后产生的账户、设置与世界备份列表丢失，世界文件保持不变，所有用户须重新登录。

**另见**：[平台数据库损坏](/operations/troubleshooting#database-damaged)。

### felis mirror-build-tools {#mirror-build-tools}

以 CronJob `felis-build-tools` 为模板立即创建一个 Job，将服务器与程序所需的 Java 运行时和 frp 客户端复制到集群内镜像仓库；启用自定义容器镜像时，同时复制 BuildKit、Trivy 及其漏洞库。复制使用[安装时指定的代理](/guide/deployment#proxy)。

```bash
sudo felis mirror-build-tools [-only 工具,…]
```

指定 `-only` 时只同步列出的工具，名称以英文逗号分隔。可用的名称按复制顺序为 `frpc`、`runtime-java25`、`runtime-java21`、`runtime-java17`、`runtime-java8`、`buildkit`、`buildkit-rootless`、`trivy`、`trivy-db` 与 `trivy-java-db`。名称有误时 Job 失败，其日志列出全部可用名称。

命令创建 Job 后输出 `job.batch/<Job 名称> created` 并立即返回。使用其中的 Job 名称查看进度：

```bash
sudo k3s kubectl -n felis logs -f job/<Job 名称>
```

没有任何输出，或提示 `ContainerCreating` 时，Job 尚未启动，数秒后再次执行。

## 平台维护 {#maintenance}

### felis converge {#converge}

修复玩家入口，并为较早创建的服务器补全后来加入的默认设置。

```bash
sudo felis converge [-user-rcon]
```

- 创建或修复登录空间与大厅，将其切换到配置中的镜像，并把控制台域名同步给游戏代理。在面板中为系统服务器选择的镜像保持不变。
- 为从未设置空闲策略的用户服务器补上默认的空闲停止设置。
- 指定 `-user-rcon` 时，为未设置 RCON 的用户服务器开启 RCON；未指定时只列出这些服务器。仅在其镜像提供 RCON 时使用该参数。

**面板**：「平台设置 → 访问与安全」→「系统服务器补全」→「执行补全」。

### felis domain {#domain}

检查或更换根域名。

```bash
sudo felis domain check
sudo felis domain set [-yes] [-default-server <服务器名>] <根域名>
```

- `check` 逐项报告配置 Secret、运行中的 felis-api、登录空间、游戏代理与 DNS 是否已使用当前域名；仍有项目落后时退出状态为 1。DNS 一行列出每个名称解析到的地址；域名没有解析、经过 Cloudflare 代理或指向其他公网地址时显示为 `warn`，不影响退出状态。
- `set` 未指定 `-yes` 时只列出更换的影响、新的地址、事前准备与恢复命令，不做任何更改；指定 `-yes` 时执行更换。felis-api 在保存更改后重启，命令可能因此提前结束，约 1 分钟后运行 `sudo felis domain check` 确认结果。登录空间与游戏代理在 felis-api 恢复后更新，在此之前显示为 `FAIL`；持续显示时执行 `sudo felis converge`。
- `-default-server` 同时将该服务器设为[默认服务器](/guide/player-entry#single-server)，供使用 IP 地址或根域名加入的玩家进入。更换域名失败时，默认服务器恢复为原来的设置。

**更改内容**：更换域名会重启 felis-api 与游戏代理，断开所有在线玩家，所有用户须重新登录。前提条件与后续处理见[设置或更换根域名](/operations/access#change-domain)。

**面板**：「平台设置 → 访问与安全」→「访问方式与域名」→「根域名」。

### felis access {#access}

反向代理或 Cloudflare Tunnel 失效、面板无法打开时，将访问方式切换为直接访问。

```bash
sudo felis access local [-yes]
```

- 未指定 `-yes` 时只列出切换的影响、事前准备与管理控制台的新地址，不做任何更改；指定 `-yes` 时执行切换。
- 执行前，在安全组与防火墙中放行 30443/tcp。
- 域名的 DNS 记录须指向主机，并关闭 Cloudflare 代理（仅 DNS）。记录更新之前，将输出中的一行加入浏览器所在设备的 hosts 文件，即可打开管理控制台。
- felis-api 在保存更改后重启，命令可能因此提前结束。约 1 分钟后再次运行 `sudo felis access local`，输出 `The panel already uses direct access` 时表示切换已经完成。

**更改内容**：切换会重启 felis-api 与游戏代理，断开所有在线玩家。原访问方式为 Cloudflare Tunnel 时，隧道连接器被删除，Cloudflare 账户中的隧道与 DNS 记录保持不变。没有安装自有证书时，面板使用自签名证书，见[切换访问方式](/operations/access#change-access-method)。

**面板**：「平台设置 → 访问与安全」→「访问方式与域名」。恢复原来的访问方式时，在此重新应用。

## 节点 {#nodes}

### felis node {#node}

在主控主机上管理多机部署的节点与接入令牌。

```text
felis node list
felis node token [有效期] [--ttl 有效期] [--out 文件]
felis node token list
felis node token revoke <令牌 ID>
felis node allow-peer <地址或网段>
felis node revoke-peer <地址或网段>
felis node allow-controller <地址或网段>
felis node revoke-controller <地址或网段>
felis node approve -name <节点>
felis node fence [-yes] -name <节点>
```

| 动词 | 作用 |
| --- | --- |
| `list` | 列出集群节点，等同于 `k3s kubectl get nodes -o wide`。 |
| `token` | 创建一次性工作节点接入令牌。有效期默认 `10m`，最长 `1h`。新增的就绪工作节点数达到尚未使用的令牌数时，或到期时，令牌自动撤销；仅有一个令牌时，第一个新工作节点就绪后即撤销。指定 `--out` 时写入新建的仅 root 可读文件，否则输出到终端，并给出接入与批准的后续步骤。 |
| `token list` | 列出有效的接入令牌。 |
| `token revoke` | 撤销一个尚未使用的接入令牌，令牌 ID 为 6 个字符。 |
| `allow-peer` | 在主机的 firewalld 或 ufw 中允许指定地址访问 k3s API（6443/tcp）与 VXLAN（8472/udp）。 |
| `revoke-peer` | 撤销 `allow-peer` 添加的规则。 |
| `allow-controller` | 在主机的 firewalld 或 ufw 中允许另一台主控访问 k3s API（6443/tcp）、etcd（2379–2380/tcp）、kubelet（10250/tcp）与 VXLAN（8472/udp）。 |
| `revoke-controller` | 撤销 `allow-controller` 添加的规则。 |
| `approve` | 批准一个已加入的工作节点，使其可以运行游戏服务器，检查项见[批准被拒绝](/guide/distributed#node-approval)。 |
| `fence` | 隔离一个失联的工作节点或主控：设为不可调度，撤销批准，并释放其上的 Pod。用户服务器仍属于该节点，须在面板中通过[故障切换](/guide/distributed#manual-failover)恢复到其他节点；故障切换会自动隔离节点，无需先执行该命令。未指定 `-yes` 时只说明影响，不做任何更改。 |

- `allow-peer`、`revoke-peer`、`allow-controller` 与 `revoke-controller` 要求 firewalld 或 ufw 已启用；均未启用时命令列出须手动配置的端口，退出状态为 1。
- 使用 firewalld 时，`allow-peer` 与 `allow-controller` 将规则添加到通往该地址的网络接口所在的区域，并输出区域名称；`revoke-peer` 与 `revoke-controller` 从全部区域移除规则。
- `approve` 与 `fence` 在 felis-api 中以平台任务执行。`fence` 只接受已失联的节点，并拒绝隔离 felis-api 所在的主控与最后一台在线主控。
- 在工作节点上加入集群使用工作节点上的 `felis node join`，见[接入工作节点](/guide/distributed#add-workers)。

**面板**：「平台设置 → 分布式」→「集群节点」。

**另见**：[多机部署](/guide/distributed#overview)、[隔离与网络要求](/guide/distributed#isolation)。

### felis server-migrate {#server-migrate}

将一台已停止的服务器迁移到另一个节点，并查看、重试或放弃迁移操作。

```text
felis server-migrate start -name <服务器> -target-node <节点>
felis server-migrate status -name <服务器> [-id <操作 ID>]
felis server-migrate retry -name <服务器> -id <操作 ID>
felis server-migrate abort -name <服务器> -id <操作 ID>
```

- `<服务器>` 为服务器的标识，即面板网址中 `/servers/` 之后的部分。
- 命令以 JSON 输出迁移操作的当前状态，迁移本身由 felis-api 在后台推进。
- 目标节点须在线、已批准且未被隔离；控制节点也可以作为目标。
- 平台任务运行期间，`start`、`retry` 与 `abort` 被拒绝。
- 服务器不存在或正在删除时，`start` 与 `retry` 被拒绝。
- `start`、`retry` 与 `abort` 写入审计日志，执行者为 `command-line`。
- 缺少参数或操作名称有误时，命令直接给出示例，退出状态为 2。
- 未启用多机部署时，命令报错退出。

**面板**：「服务器」列表中该服务器右侧的「停服迁移」，启用多机部署后向管理员显示。

**另见**：[停服迁移](/guide/distributed#migrate-server)。

## Felis-nano {#nano}

### felis nano setup {#nano-setup}

在 Felis-nano 中创建所有者，或为尚未完成初始化的所有者重新生成一次性初始化链接。链接有效期 30 分钟。该命令在 `felis-nano` 容器中执行，在部署目录中运行：

```bash
sudo docker compose exec -u 0 felis-nano felis nano setup [-config path] [-public-port 端口]
```

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `-config` | `/etc/felis/felis.toml` | 容器内的配置文件路径。 |
| `-public-port` | `8443` | 面板对外地址中的端口，与 `docker-compose.yml` 中 `felis-nano` 的 `--public-port` 一致。 |

所有者已完成初始化时，命令只输出登录地址。

**另见**：[Felis-nano 所有者初始化](/guide/nano#owner)。

## 内部子命令 {#internal}

以下子命令由 chart 创建的 Deployment、CronJob、Job 与初始化容器运行，日常运维无需手动执行。

| 子命令 | 运行者 |
| --- | --- |
| `api` | Deployment `felis-api`。 |
| `operator` | Deployment `felis-operator`。 |
| `migrate up` | felis-api 的初始化容器 `migrate`：在 felis-api 启动前执行数据库迁移。 |
| `watchdog` | CronJob `felis-watchdog`。 |
| `db backup` | CronJob `felis-db-backup` 与升级前的 Job `felis-db-backup-pre-upgrade`。 |
| `update --record` | CronJob `felis-update-check`。 |
| `mirror-build-tools` | CronJob `felis-build-tools`。 |
| `reaper` | CronJob `felis-reaper`：世界清理与备份保留。 |
| `offsite`、`restore-host` | CronJob `felis-offsite`，以及面板启动的异地副本与重建 Job。 |
| `archive-serve` | Deployment `felis-archive`。 |
| `registry-gate` | 镜像仓库的访问控制边车 `gate`。 |
| `install-self`、`install-server`、`launch` | 使用服务端软件的服务器 Pod：复制 felis 二进制、安装服务端、启动服务器。 |
| `backup`、`restore`、`stage-world`、`files`、`export`、`fetch-context`、`scan-gate`、`push-image` | 控制面创建的 Job 与初始化容器。 |
| `node-io` | DaemonSet `felis-node-io`：向 felis-api 提供所在节点的磁盘读写计数。 |
| `controller-watch` | DaemonSet `felis-controller-watch`，仅在使用主控高可用时存在：释放失联主控占用的存储卷。 |
| `egress-gate`、`init-forwarding`、`init-volume` | 初始化容器与边车。 |
