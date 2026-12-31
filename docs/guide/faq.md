---
title: 常见问题
description: 关于硬件要求、域名、账号、服务器管理、备份、登录与更换主机的常见问题。
searchWords:
  no-public-ip: frp 内网穿透
  rename: 改名字
  move-host: 换机器 新机器
---

# 常见问题 {#faq}

出现报错时，见[无法连接服务器](/guide/join-problems)、[服务器无法启动](/guide/server-problems)与[安装与平台故障](/operations/troubleshooting)。

## 安装 {#before-install}

### Felis 是什么？ {#what-is-felis}

Felis 是安装在自有 Linux 主机上的 Minecraft 服务器管理平台。安装后，在浏览器中创建、启动、备份和管理多台 Minecraft Java 版服务器。Felis 免费并以 AGPL-3.0 协议开源，不提供现成的主机。

### 需要什么配置？ {#hardware}

一台 64 位 Linux 主机，至少 4 GB 内存与 40 GB 磁盘。平台自身约占用 1 GB 内存，其余内存分配给游戏服务器。4 GB 内存可运行一台小型服务器；同时运行多台或使用模组时，建议 8 GB 以上，见[配置建议](/guide/requirements#sizing)。

### 可以安装在 Windows 上吗？ {#windows}

不可以。Felis 仅支持 Linux，可以安装在 Linux 云服务器或 Linux 虚拟机中。运行 Minecraft 客户端的电脑不受此限制。

### 主机上已经有 Docker 或其他面板，可以安装吗？ {#coexist}

Docker 可以与 Felis 共存。其他程序占用 25565 或 30443 端口时，安装器停止并给出该程序的名称，见[已有软件的主机](/guide/deployment#existing-software)。

### 没有域名可以使用吗？ {#no-domain}

可以。玩家使用主机的公网 IP 地址连接。平台上仅有一台服务器时直接进入该服务器，有多台时进入[默认服务器](/guide/player-entry#single-server)；启用[正式大厅](/guide/player-entry#lobby)且未指定默认服务器时，进入大厅。没有域名时无法使用 Passkey，浏览器打开面板时会提示证书不受信任。

### 没有公网 IP 可以使用吗？ {#no-public-ip}

可以。同一局域网内的设备使用主机的局域网 IP 连接。从外网连接时，可以准备一台 frp 服务器，并在平台中[创建 frp 客户端](/guide/programs#frp)转发玩家的连接。面板可以通过 [Cloudflare Tunnel](/operations/access#cloudflare) 访问，该方式不转发游戏连接。

确认宽带是否具有公网 IP：在负责拨号的设备（路由器或光猫）的状态页查看 WAN 口的 IPv4 地址，与 IP 查询网站显示的地址比较。查询时关闭代理与 VPN。

| WAN 口地址 | 结论 |
| --- | --- |
| 与查询结果一致 | 具有公网 IP |
| 以 `192.168.` 开头 | 通常由光猫拨号。在光猫中查看 WAN 口地址，并在光猫中同样设置端口转发 |
| 其他地址，例如以 `100.64`–`100.127` 开头 | 通常没有公网 IP，端口转发无效。可以向运营商申请公网 IP |

## 连接与账号 {#playing}

### 手机、游戏主机或基岩版可以连接吗？ {#bedrock}

不可以。Felis 仅支持 Minecraft Java 版，未集成 Geyser 等基岩版转换组件。面板可以在手机浏览器中使用。

### 没有正版账号（盗版、离线账号）可以连接吗？ {#offline-accounts}

离线账号无法连接。没有正版账号时，可以使用 LittleSkin 等第三方认证站的账号（外置登录）：先在平台中[添加该认证站](/guide/player-entry#add-auth-source)，再按[第三方认证站账号](/guide/players#no-premium-account)设置启动器。

### 连接时提示「这个地址没有对应的服务器」怎么办？ {#no-destination}

连接使用了 IP 地址或未知的域名，而平台设有根域名和多台服务器，无法判断目标。使用服务器自己的地址连接，或由平台所有者[指定默认服务器](/guide/player-entry#single-server)。

### 玩家需要注册账户吗？ {#need-account}

团队运维模式（默认）下不需要，玩家直接连接即可。平台开启[要求关联面板账户](/guide/player-entry#web-login)时，首次连接须在浏览器中输入绑定码，账户随之自动创建。

### 一台服务器最多可以有多少玩家？ {#max-players}

Felis 不限制人数。人数上限由服务器的「最大玩家数」决定，见 [server.properties](/guide/game-settings#common-settings)；实际能承载的人数取决于内存与 CPU。

## 服务器管理 {#managing}

### 服务器为什么自动停止？ {#stopped-by-itself}

无人在线 10 分钟后，服务器默认自动休眠；[自动启动策略](/guide/server-power#autostart)允许时，玩家再次连接即启动。自助创建的服务器默认采用「仅所有者」策略，仅在服务器所有者、协作者或管理员连接时启动。需要持续运行时，关闭[空闲自动处理](/guide/server-power#idle)。因崩溃或磁盘写满而停止时，见[服务器自动停止](/guide/server-problems#stopped-by-itself)。

### 如何安装插件、模组或整合包？ {#plugins}

在服务器的「插件与模组」标签页上传 JAR，然后重启。插件用于 Paper 与 Purpur，模组用于 Fabric、Quilt、Forge 与 NeoForge。整合包使用作者提供的服务端包，见[整合包](/guide/plugins#modpacks)。

### 如何使用单人存档？ {#single-player-world}

停止服务器，上传存档文件夹并改名为 `world`，替换服务器原有的世界，见[导入世界](/guide/import-world)。

### 如何设置 OP？ {#op}

在服务器的「控制台」中执行 `op <玩家名>`，见 [OP](/guide/server-players#op)。

### 世界被破坏后可以回档吗？ {#rollback}

可以。在服务器的「备份」标签页选择一份备份并恢复，见[备份与恢复](/guide/server-backups#restore)。平台默认每天为有人加入过的服务器创建备份。

### 可以使用 SFTP 或 FTP 吗？ {#sftp}

Felis 不提供 SFTP 与 FTP。「文件」标签页支持上传文件与文件夹、从网址下载、解压与压缩，以及在线编辑，见[文件管理](/guide/files)。

### 可以修改服务器的名称或地址吗？ {#rename}

服务器可以改名：在「设置」标签页修改「显示名称」。标识与子域名在创建时确定，之后无法修改；需要新地址时，创建一台新服务器并[迁移世界](/guide/import-world#move-server)。

### 可以为每台服务器绑定不同的域名吗？ {#domain-per-server}

不可以。平台使用一个根域名，每台服务器的地址为 `<子域名>.<根域名>`。

### 可以自定义服务器列表中的图标和简介（MOTD）吗？ {#motd}

不可以。服务器列表显示 Felis 提供的名称与状态，服务器自己的 `motd` 与 `server-icon.png` 不会显示。连接地址没有对应的服务器时，列表显示平台的通用说明。

### 如何使用资源包？ {#resource-pack}

Felis 不托管资源包。将资源包上传到可以直接下载的网址，再填写「资源包网址」与「资源包 SHA-1」，见 [server.properties](/guide/game-settings#change-settings)。

### 可以多人共同管理一台服务器吗？ {#shared-management}

可以。每台服务器只有一位所有者，其他账户作为[协作者](/guide/collaborators)加入，由管理员或平台所有者添加。

### 可以让 AI 工具管理服务器吗？ {#ai-tools}

可以。Claude Code、Codex、ChatGPT 等支持 MCP 的工具可以连接 Felis，按所选权限查看日志、修改配置与管理服务器，见 [AI 工具（MCP）](/guide/mcp)。

### 可以把服务器状态发送到 Discord 或 QQ 群吗？ {#notifications}

Felis 仅支持[邮件通知](/guide/server-settings#notifications)。需要接入聊天软件时，可以在游戏服务器中安装相应的插件，或使用 [API](/reference/api#api-keys) 编写脚本。

## 平台 {#platform}

### 忘记密码或无法登录面板怎么办？ {#sign-in}

登录页下方的「无法登录？」提供同样的说明。

| 账户 | 方法 |
| --- | --- |
| 普通账户 | 没有密码。在游戏中执行 `/link` 获得绑定码，[使用绑定码登录](/guide/account#sign-in-with-code)。 |
| 管理员 | 由平台所有者在用户详情中[生成登录链接](/guide/administration#user-details)。 |
| 平台所有者 | 在主机上执行 `sudo felis break-glass`，见[恢复所有者登录](/operations/owner-recovery)。 |

### 安装完成后打不开面板怎么办？ {#panel-unreachable}

最常见的原因是云服务商的安全组未放行 30443/tcp。依次检查[面板打不开](/operations/troubleshooting#panel-unreachable)中的项目。

### 如何更新 Felis？ {#update}

在主机上执行升级命令，世界、设置与账户均保留。升级期间玩家会被断开，步骤见[升级](/operations/upgrade#update)。

### 可以增加第二台机器吗？ {#second-machine}

可以将其他 Linux 主机作为工作节点加入，由同一个面板管理。此功能处于实验阶段，见[多机部署与高可用](/guide/distributed)。

### 如何更换主机？ {#move-host}

需要保留账户、服务器与世界时，将备份同步到 S3 兼容的存储桶，再在新主机上重建，步骤见[更换主机](/operations/offsite#move-host)。只有少量服务器且没有存储桶时，可以逐台搬运世界，见[不使用存储桶](/operations/offsite#move-without-bucket)；账户、协作者、计划任务与各项设置须重新配置。

### 如何卸载？ {#uninstall}

卸载前先下载需要保留的世界备份，步骤见[卸载与重装](/operations/uninstall)。
