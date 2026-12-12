---
title: 命令行参考
description: 主控主机上的 felis 管理员命令：各子命令的用法、主要参数及其影响。
---

# 命令行参考 {#cli}

本页说明运维人员在 Felis 主控主机上使用的 `felis` 命令：命令的工作方式、各子命令的作用、用法与主要参数，以及会更改哪些内容。需要组合多条命令的操作步骤见各条目链接的运维页面。

## 管理员命令 {#wrapper}

安装器在主控主机上写入管理员命令 `/usr/local/bin/felis`。它是一个调用 `k3s kubectl` 的脚本，以两种方式执行子命令：

- **在主机上执行**：`status`、`logs`、`mirror-build-tools` 与 `node` 的 `list`、`token`、`allow-peer`、`revoke-peer` 直接调用 `k3s kubectl`、`k3s token` 或 `firewall-cmd`。
- **在 felis-api 中执行**：其余子命令通过 `kubectl exec` 在 Deployment `felis-api` 的 `api` 容器中运行同名的 `felis` 子命令。终端可交互时以交互方式运行，因此 `break-glass` 等全屏控制台可以直接使用。这类命令要求 felis-api 正在运行。

通用约定：

- 管理员 kubeconfig `/etc/rancher/k3s/k3s.yaml` 仅 root 可读，所有子命令都须以 `sudo` 运行。
- `felis -h` 列出管理员命令的子命令；在 felis-api 中执行的子命令支持 `felis <子命令> -h` 显示其参数。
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
| [`felis status`](#status) | 主机 | 列出控制面的 Pod、Service 与定时任务 | 「维护与备份 → 状态」 |
| [`felis logs`](#logs) | 主机 | 跟踪控制面组件的日志 | 无 |
| [`felis doctor`](#doctor) | felis-api | 执行一次全部健康检查 | 无 |
| [`felis update`](#update) | felis-api | 检查 felis-api 的已安装版本与可用版本 | 「维护与备份 → 版本更新」 |
| [`felis db audit-export`](#audit-export) | felis-api | 导出审计日志 | 「维护与备份 → 备份」 |
| [`felis mirror-build-tools`](#mirror-build-tools) | 主机 | 立即运行一次构建工具同步 | 无 |
| [`felis node`](#node) | 主机 | 列出节点、生成接入令牌、维护节点的防火墙放行规则 | 「平台设置 → 分布式」 |
| [`felis nano setup`](#nano-setup) | Felis-nano 容器 | 在 Felis-nano 上创建所有者并输出一次性初始化链接 | 无 |

## 安装与访问 {#setup-and-access}

### felis setup-link {#setup-link}

生成创建首位所有者的一次性设置链接，有效期 30 分钟。

```bash
sudo felis setup-link [-new-link]
```

- 登录空间和大厅系统服务器不存在时先创建它们；创建失败只输出提示，不影响设置链接。
- 所有者已存在时只输出面板地址；指定 `-new-link` 时签发新的设置链接。已拥有登录凭据的账户不会被重置。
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
| **Halt a running server** | 停止一台服务器。 |
| **Back up a world now (Sync)** | 归档一台服务器的世界。 |

已存在管理人员账户时，控制台先通过邮件验证码确认执行者；无法验证时须输入 `OVERRIDE` 才能继续。每次运行都写入来源为 `break-glass` 的审计记录。

**面板**：无。该控制台按设计在没有面板时也能使用。

**另见**：[应急访问](/operations/access#break-glass)。

### felis version {#version}

显示 felis-api 所运行二进制的版本、构建所用的 Go 版本与平台，以及已知时的源码修订号。

```bash
sudo felis version
```

该命令不更改任何内容。

## 状态与诊断 {#status-and-diagnostics}

### felis status {#status}

列出控制面命名空间中的 Pod、Service 与 CronJob，等同于 `k3s kubectl -n felis get pods,svc,cronjobs`。

```bash
sudo felis status
```

**面板**：「维护与备份 → 状态」显示节点、内存、控制面组件与游戏代理的状态。

**另见**：[检查安装结果](/guide/deployment#verify-install)。

### felis logs {#logs}

持续输出控制面组件的日志，按 Ctrl+C 结束。

```bash
sudo felis logs [api|operator|postgres|registry] [kubectl logs 参数]
```

- 未指定组件时输出 felis-api 的日志。
- 组件之后的参数原样传给 `kubectl logs`，例如 `sudo felis logs operator --tail=100`。

### felis doctor {#doctor}

执行一次全部健康检查，按领域分组输出结果，并给出进一步排查的位置。

```bash
sudo felis doctor
```

- 按看门狗 CronJob 的参数执行看门狗的全部检查，另外检查该 CronJob 是否被暂停或最近一次运行失败、告警能否送达，以及心跳地址是否可用。
- 不发送邮件，不发送心跳，也不改变看门狗的状态，可随时运行。
- 退出状态：全部检查通过为 0，发现任何问题为 1。

**另见**：[诊断](/operations/monitoring#diagnostics)、[故障排查](/operations/troubleshooting#first-steps)。

## 版本与数据 {#versions-and-data}

### felis update {#update}

检查 felis-api 的已安装版本与可用版本，不做任何更改。

```bash
sudo felis update
```

- 发布版比较已安装版本与最新的稳定发布版；开发快照比较构建所用的提交与 `main` 分支的最新提交。
- CronJob `felis-update-check` 每天以 `felis update --record` 运行，并保存结果供面板显示。
- 集群安装通过在主控主机上重新运行安装命令升级，不使用该命令的 `--apply`。

**面板**：「维护与备份 → 版本更新」的「组件版本」卡片。

**另见**：[查看可用版本](/operations/upgrade#component-versions)、[升级 Felis](/operations/upgrade#update)。

### felis db audit-export {#audit-export}

以 JSON Lines 格式按时间从旧到新输出审计记录。

```bash
sudo felis db audit-export [-since 日期] [-until 日期] > audit.jsonl
```

- `-since`（含）和 `-until`（不含）接受日期（`2026-01-31`，按 UTC 零点）或 RFC 3339 时间点。
- 记录输出到标准输出，以重定向保存到主机上的文件。

**面板**：「维护与备份 → 备份」→「导出审计日志」。

**另见**：[导出审计日志](/operations/monitoring#audit-export)。

### felis mirror-build-tools {#mirror-build-tools}

以 CronJob `felis-build-tools` 为模板立即创建一个 Job，将服务器所需的 Java 运行时、kaniko、Trivy 及其漏洞库复制到集群内镜像仓库。

```bash
sudo felis mirror-build-tools
```

命令在创建 Job 后立即返回。查看进度：

```bash
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=build-tools --tail=50 -f
```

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
```

| 动词 | 作用 |
| --- | --- |
| `list` | 列出集群节点，等同于 `k3s kubectl get nodes -o wide`。 |
| `token` | 创建一次性工作节点接入令牌。有效期默认 `10m`，最长 `1h`；第一个新节点就绪后或到期时令牌自动撤销。指定 `--out` 时写入新建的仅 root 可读文件，否则输出到终端。 |
| `token list` | 列出有效的接入令牌。 |
| `token revoke` | 撤销一个尚未使用的接入令牌，令牌 ID 为 6 个字符。 |
| `allow-peer` | 在 firewalld 中允许指定地址访问 k3s API（6443/tcp）与 VXLAN（8472/udp）。 |
| `revoke-peer` | 撤销 `allow-peer` 添加的规则。 |

- `allow-peer` 与 `revoke-peer` 要求 firewalld 正在运行；未运行时命令提示须手动配置这两个端口。
- 在工作节点上加入集群使用工作节点上的 `felis node join`，见[接入工作节点](/guide/distributed#add-workers)。
- 批准与隔离工作节点在面板中执行，见[节点验收](/guide/distributed#node-approval)。

**面板**：「平台设置 → 分布式」→「执行节点」。

**另见**：[多机部署](/guide/distributed#overview)、[隔离与网络要求](/guide/distributed#isolation)。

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
| `archive-serve` | Deployment `felis-archive`。 |
| `registry-gate` | 镜像仓库的访问控制边车 `gate`。 |
| `install-self`、`install-server`、`launch` | 使用服务端软件的服务器 Pod：复制 felis 二进制、安装服务端、启动服务器。 |
| `backup`、`restore`、`stage-world`、`files`、`export`、`fetch-context`、`scan-gate`、`push-image` | 控制面创建的 Job 与初始化容器。 |
| `egress-gate`、`init-forwarding`、`init-volume`、`node-probe` | 初始化容器、边车与准入探测。 |
