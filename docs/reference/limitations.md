---
title: 已知限制
description: Felis 尚未支持或只部分支持的功能，以及可行的替代方法。
---

# 已知限制 {#limitations}

本页列出 Felis 尚未支持或只部分支持的功能。安装前，请确认这些限制不影响预期用途。

## 发布状态 {#release-status}

Felis 处于早期开发阶段，仅供测试，不应用于生产环境。本文档说明最新开发快照的功能，较早的发布版本可能缺少其中一部分，见[发布通道](/guide/deployment#channels)。

## 玩家与游戏 {#players-and-games}

- **仅支持 Minecraft Java 版。** 基岩版（手机、平板、主机与 Windows 基岩版）无法加入。
- **不接受离线账号。** 没有正版账号的玩家可以使用第三方认证站的账号，见[添加第三方认证站](/guide/player-entry#add-auth-source)。
- **服务器列表中的介绍文字由平台生成。** 列表显示服务器的状态与在线人数，不显示服务器自身的 MOTD。连接地址没有对应的服务器时，列表显示平台的通用说明。刷新服务器列表不会启动服务器。
- **用户名冲突须人工处理。** 平台不会自动检测更换用户名造成的冲突，也没有转移原有数据的功能。
- **`/link` 模组须手动安装。** Fabric、Forge 与 NeoForge 的 `/link` 模组仅适用于 Minecraft 1.20.x 的独立服务器。经由游戏代理进入的玩家可以在任何服务器中使用 `/link`，无需该模组，见[服务端插件](/reference/plugins#overview)。

## 管理服务器 {#managing-servers}

- **不提供 SFTP 与 FTP。** 使用面板的「文件」标签页上传与下载，见[文件管理](/guide/files)。
- <span id="host-network"></span>**服务器默认无法访问局域网。** 插件需要连接局域网中的数据库时，须通过 Helm 参数 `networkPolicies.serverEgressAllowCIDRs` 添加例外，设置方法见[Helm 参数](/reference/configuration#helm-values)。
- **程序不能连接服务器的游戏端口。** 自行运行的 Velocity 或 BungeeCord 不能将平台中的服务器作为后端，玩家连接须经由平台的游戏入口，见[访问范围](/guide/programs#reach)。
- **程序不能以 root 身份运行。** 需要 root 的容器镜像应改用同一软件的免 root 镜像，见[运行容器镜像](/guide/programs#image)。

## 安装与升级 {#installation}

- **不支持离线安装。** 安装时须访问多个外部下载源，或使用代理，完整的地址列表见[离线环境](/guide/deployment#offline-install)。
- **不自动升级，也不通知新版本。** 可用更新显示在「维护与备份 → 版本更新」中，升级须在主机上执行，见[升级](/operations/upgrade#update)。
- **升级后通常不能退回旧版本。** 新版本更改数据库结构后，旧版本无法再使用该数据库，恢复升级前的数据库备份同样无效，见[回滚](/operations/upgrade#rollback)。
- **卸载 k3s 后，重新安装得到全新的平台。** 需要保留数据时，使用默认的卸载方式，见[重新安装](/operations/uninstall#reinstall)。

## 平台 {#control-plane}

- **面板以单个实例运行。** 面板重启期间短暂不可用，升级期间在数分钟内不可用。运行中的服务器不会停止，但升级会断开全部在线玩家。不支持增加 felis-api 的副本数量。
- **恢复数据库期间面板不可用。** 恢复完成前无法登录面板，也无法启动服务器，见[恢复数据库](/operations/backup#restore-database)。

## 多机部署 {#multi-node}

多机部署、故障切换与主控高可用为实验性功能，应仅在测试主机上使用：

- **单台主控停止时，平台随之停止。** 主控上的世界不能切换到其他节点。[主控高可用](/guide/distributed#controller-ha)只能在全新安装时启用；已有平台须通过[异地副本](/operations/offsite#rebuild)重建。
- **主控高可用占用较多磁盘。** 每台主控保存一份完整的平台数据，默认容量合计约 88 GiB，磁盘不得小于 126 GiB。
- **故障切换后，原世界保留在失联节点上**，须手动清理。
- **工作节点不随主控一起升级。** 升级主控后，在每台工作节点上执行安装器显示的命令，见[升级 k3s](/operations/upgrade#k3s)。

## 镜像构建 {#build-pipeline}

- **批准投稿时，极少数情况下须人工处理。** 面板提示构建已经启动，但未能关联投稿时，构建会继续完成。请勿再次批准或重新提交，否则会重复构建。
