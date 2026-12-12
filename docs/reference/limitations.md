---
title: 已知限制
description: Felis 当前尚未实现或只部分实现的功能，以及它们对运维人员和玩家的影响。
---

# 已知限制 {#limitations}

本页列出 Felis 当前尚未实现或只部分实现的功能，并说明它们对运维人员、管理员和玩家的影响及可行的应对方式。部署或升级之前，请确认这些限制不影响预期用途。

## 发布状态 {#release-status}

Felis 只提供开发快照，没有公开发布的 Release 资产。开发快照仅供开发者在隔离的测试主机上验证，不应用于生产环境。安装开发版需要显式选择 `dev` 通道，见[安装与部署](/guide/deployment#channels)。

## 安装与升级 {#installation}

- **不支持离线安装。** 安装过程需要通过 HTTPS 访问 GitHub、Helm 下载站、`ghcr.io` 与 `docker.io`，或配置 `https_proxy`。见[离线环境](/guide/deployment#offline-install)与[网络要求](/guide/requirements#network)。
- **不提供跨 PostgreSQL 大版本的数据迁移。** chart 更换 PostgreSQL 大版本后，felis-postgres 无法读取旧版本的数据，只能回滚到上一个修订。见[PostgreSQL 大版本](/operations/upgrade#postgresql-major)。
- **卸载 k3s 后，重新安装不使用移出的卷目录。** 默认卸载保留 k3s 与数据，重新安装即恢复原有安装；卸载 k3s 后重新安装得到一套全新的安装，见[卸载与重装](/operations/uninstall#reinstall)。

## 控制面 {#control-plane}

- **felis-api 只能以单副本运行。** felis-api 的 Deployment 固定为一个副本；启用上传卷（默认）时，更新先停止旧 Pod 再启动新 Pod，期间 API 短暂不可用。邮箱验证码的重发冷却、投稿频率限制和每用户上传存储预算都只在单个进程内生效，多个后台任务也在进程内运行；把 felis-api 扩展为多个副本会使这些限制失效、后台任务重复执行，因此不受支持。
- **不自动应用版本更新，也不发送更新通知。** CronJob `felis-update-check` 每日检查一次版本，结果显示在「维护与备份 → 版本更新」中；Felis 不会通过邮件或游戏内消息通知可用更新，也不会自动安装。升级须在主控主机上重新运行安装命令，见[升级](/operations/upgrade#update)。
- **恢复数据库期间面板不可用。** 恢复以备份包替换全部数据表，期间 felis-api 与 felis-operator 停止运行，无法登录面板，也无法启动或唤醒服务器，见[恢复数据库](/operations/backup#restore-database)。

## 多机部署与高可用 {#multi-node}

多机部署、故障切换与主控高可用属于实验性功能，尚未完成在多台真实主机上的验收。只应在测试主机上启用。具体限制如下：

- 只有一台主控时，主控是控制面和公共入口的单点：主控重启期间控制操作暂停，主控上的世界无法故障切换。[主控高可用](/guide/distributed#controller-ha)只能在全新安装时开启，已有安装须经异地副本重建。
- 主控高可用下，每台主控的磁盘保存每个控制面数据卷的一份副本，按默认容量合计约 90 GiB。
- 故障切换后，原世界卷保留在失联节点的磁盘上，不会自动清理。
- 安装器不升级工作节点上的 k3s。

操作步骤见[多机部署](/guide/distributed#overview)。

## 主机与网络 {#host-network}

- **游戏服务器默认无法访问私有网络。** `minecraft` 命名空间的网络策略只允许游戏服务器访问 DNS 和公网，所有私有地址段以及各节点自身的地址都被排除。依赖局域网服务的插件（例如连接局域网数据库的权限插件）需要以 Helm 参数 `networkPolicies.serverEgressAllowCIDRs` 添加例外，面板不提供该设置，见[网络隔离](/reference/architecture#network-isolation)。

## 玩家与游戏 {#players-and-games}

- **服务器列表只显示 Felis 生成的 MOTD。** 游戏代理根据服务器的生命周期状态（运行中、启动中、启动失败、休眠）和缓存的玩家人数生成服务器列表信息，不显示服务器自身配置的 MOTD。查询服务器列表不会唤醒服务器。
- **用户名冲突处理只部分实现。** 登录空间会拒绝用户名冲突黑名单中的 UUID。游戏代理不会自动检测并记录用户名冲突，被替换账户的数据也没有供新账户继承的流程；面板中没有管理该黑名单的页面。
- **加载器模组不会自动安装。** Fabric、Forge、NeoForge 模组只提供 `/link`，面向 Minecraft 1.20.x 的独立服务器，无法加载到 Felis 网络使用的 26.x 服务器，安装器也不会部署它们。在 Felis 网络中，游戏代理的 `/link` 已覆盖所有服务器。见[服务端插件](/reference/plugins#overview)。

## 构建流水线 {#build-pipeline}

- **批准投稿时的部分失败需要人工处理。** 极少数情况下，批准投稿后构建已经启动，但构建与投稿的关联未能写入，此时接口返回的错误会注明正在运行的构建 ID。构建会继续运行并推送镜像；不要再次批准或重新提交该投稿，否则会重复构建。投稿记录中的构建关联需要由运维人员手动修正。投稿审核见[平台管理](/guide/administration#submissions)。
