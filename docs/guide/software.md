---
title: 服务端软件
description: 可选的核心与版本，更换核心、游戏版本或 Java 版本，使用自定义 jar，以及玩家身份的接入条件。
---

# 服务端软件 {#software}

服务端软件是服务器运行的程序，例如 Paper、Fabric 或 Forge，通常称为核心。核心在创建服务器时选定，之后可以更换。平台负责下载、安装与启动服务端。

## 更换核心或版本 {#change}

更换核心与更换版本的步骤相同：

1. 打开服务器的「备份」标签页，选择「立即备份」，等待备份完成。平台不会为此操作自动备份。
2. 打开「设置」标签页，在「服务端」一节中选择「更换服务端软件」。
3. 选择核心、游戏版本、构建（或加载器版本）与 Java 版本。
4. 更换核心或游戏版本时，勾选「我已备份世界，确认更换」。
5. 选择「保存配置」。
6. 选择「重启」。新的服务端在此次启动时下载，耗时比平时更长。
7. 在「控制台」标签页确认启动成功，插件或模组没有报错。更换游戏版本后，客户端须使用相同的版本。

::: warning 升级后的世界无法用旧版本打开
新版本打开世界后，旧版本无法再读取。平台不会阻止选择更低的版本。需要退回时，先选择原来的版本并保存，再[恢复更换前的备份](/guide/server-backups#restore)。
:::

更换后的内容变化：

| 内容 | 变化 |
| --- | --- |
| 世界、配置文件 | 保留，世界在启动时升级到新版本。[下界与末地的目录](#dimensions)由平台按新的核心调整。 |
| `plugins/`、`mods/` 中的文件 | 保留，不会自动更新。插件无法在 Fabric 或 Forge 上运行，模组无法在 Paper 上运行；请在「插件与模组」标签页中更新或停用不兼容的文件。 |
| 旧版本的服务端文件 | 由平台移除。 |
| 玩家的背包、权限与白名单 | 在接入与不接入身份转发的核心之间更换时，玩家 UUID 发生变化，原有数据不再对应，见[玩家身份](#identity)。 |

Paper 与 Purpur 自 1.19 起将 `paper.yml` 导入 `config` 目录，反透视列表中有未知的方块名时停止启动。更换到这些版本时，平台将列表中常见的旧方块名（Minecraft 1.13 之前的名称）改为现用名称。启动失败且控制台出现 `Missing value in Registry` 时，在 `config/paper-world-defaults.yml` 的 `anti-xray` 部分更正该行所示的方块名。

使用镜像运行的服务器在同一位置选择「改用服务端软件」，此时还须同意 Minecraft EULA。平台启用自定义容器镜像后，该位置改为「运行方式」选项，管理员可以在「服务端软件」与「白名单镜像」之间更换。

### 下界与末地的目录 {#dimensions}

在 Minecraft 26.1 之前的版本中，Paper 与 Purpur 将下界和末地保存在单独的文件夹中，其他核心将其保存在主世界的文件夹中：

| 维度 | Paper、Purpur | 其他核心 |
| --- | --- | --- |
| 下界 | `world_nether/DIM-1` | `world/DIM-1` |
| 末地 | `world_the_end/DIM1` | `world/DIM1` |

更换核心后首次启动时，下界与末地自动移动到新核心使用的目录。以下情况须手动移动：

- 两个目录中均已有区块。平台保留两者，并在控制台的安装输出中说明；
- 更换为自定义 jar；
- 更换核心并启动之后，才上传来自另一类核心的世界；
- 通过 `bukkit.yml` 的 `world-container`，或启动参数 `--universe`、`--world` 更改过世界的位置。

手动移动时，先停止服务器，在「文件」标签页中将 `DIM-1` 与 `DIM1` 移动到上表中的对应位置，再启动。目标位置已有同名文件夹时，先将其重命名。未移动时，核心重新生成下界与末地；原有的数据仍在原位置，移动后即可恢复。

自 26.1 起，Paper 与原版的目录结构基本相同，仅有少量世界数据文件的位置不同，见 Paper 的[迁移说明](https://docs.papermc.io/paper/migration/)。

## 可选的核心 {#types}

| 核心 | 适用场景 | 可选的最早版本 |
| --- | --- | --- |
| Paper | 安装插件，或不确定如何选择时使用。性能较好，兼容 Bukkit 与 Spigot 插件。 | 1.8.8 |
| Purpur | 安装插件，并需要更多可配置的玩法选项。基于 Paper。 | 1.14.1 |
| Fabric | 安装 Fabric 模组。 | 1.14 |
| Quilt | 安装 Quilt 模组，兼容 Fabric 模组。 | 1.14.4 |
| Forge | 安装 Forge 模组。 | 1.12.2 |
| NeoForge | 安装 NeoForge 模组，常见于 1.20.2 之后的模组包。 | 1.20.2 |
| 原版 | 使用 Mojang 官方服务端，仅支持数据包。 | 1.8 |
| 自定义 jar | 运行列表之外的服务端，见[使用自定义 jar](#custom-jar)。 | — |

选择游戏版本后，标记为「推荐」的构建或加载器版本自动选中：Forge 采用官方推荐构建，没有推荐构建时采用最新构建；其他核心采用最新的稳定构建。版本列表默认只显示正式版本，勾选「显示预发布版本与快照」后显示其他版本。

## Java 版本 {#java}

平台提供 Java 8、17、21 与 25。选择游戏版本后，面板默认选中满足要求的最早版本，通常无需更改。整合包要求特定的 Java 版本时，按整合包的说明选择；低于最低要求的版本不提供。

## 使用自定义 jar {#custom-jar}

自定义 jar 用于平台未列出的服务端，例如混合端或修改版服务端。

新建服务器时：

1. 在「新建服务器」中选择「自定义 jar」，将 jar 拖入「jar 文件」区域，或选择该区域后选取文件。
2. jar 默认上传到服务器根目录并沿用文件名。需要放在其他位置时，选择「放到其他位置」，填写相对于服务器根目录的路径，例如 `pack/server.jar`。
3. 选择 Java 版本，同意 Minecraft EULA，选择「创建」。jar 随后上传；上传失败时选择「重试上传」。
4. jar 上传完成后，服务器自动启动。创建时取消勾选「创建后启动」的，在服务器页面选择「启动」。

已有的服务器：

1. 停止服务器。服务器运行时无法读取或上传 jar，只能填写路径。
2. 在「设置」标签页选择「更换服务端软件」，再选择「自定义 jar」。
3. 在「jar 文件」中选择一种方式：
   - 「服务器中的 jar」：从根目录现有的 jar 中选择；
   - 「上传 jar」：选择新文件，保存时上传到根目录，同名文件被替换；
   - 「填写路径」：填写 jar 相对于服务器根目录的路径，可以稍后再上传文件。
4. 选择「Java 版本」，勾选「我已备份世界，确认更换」。
5. 选择「保存配置」，然后启动服务器。

jar 须满足以下要求：

- 游戏版本为 1.8 或更高。游戏代理无法连接更早版本的服务器，玩家不能进入。
- 支持 `server.properties` 中的 RCON 设置。平台通过 RCON 判断服务器是否就绪、读取在线人数并保存世界。
- 路径位于服务器目录内，以 `.jar` 结尾，且不在 `.felis` 目录下。

## 玩家身份 {#identity}

游戏代理验证玩家身份后，将正版 UUID 与皮肤转发给服务器。部分核心与版本不能接收转发，「设置 → 服务端」中显示「身份未接入」：玩家仍可正常进入，但服务器使用由玩家名计算的离线模式 UUID，且不显示皮肤。选择版本时，面板说明该版本是否接入。

| 核心 | 接入条件 |
| --- | --- |
| Paper、Purpur | 1.13 及以上版本。更早的 Paper 可由平台所有者改用[传统转发](/guide/server-settings#forwarding-mode)。 |
| Fabric | FabricProxy-Lite 与 Fabric API 发布了对应的游戏版本。 |
| Quilt | FabricProxy-Lite 与 Quilted Fabric API 发布了对应的游戏版本。 |
| Forge | 1.15.2 及以上版本，且 Proxy Compatible Forge 发布了对应的游戏版本。 |
| NeoForge | Proxy Compatible Forge 发布了对应的游戏版本。 |
| 原版 | 不接入。 |
| 自定义 jar | 平台不启用转发，须自行安装并配置 Velocity 现代转发，见[自定义 jar 的转发密钥](#custom-jar-forwarding)。 |

所需的转发组件由平台从 Modrinth 安装，无需手动操作。组件位于 `mods` 目录，文件名以 `felis-managed-` 开头。所有者自行放入同一组件时，平台使用所有者的副本。

LuckPerms 等模组在登录阶段读取玩家数据，要求转发组件提前发送身份信息。平台已为 Fabric 启用该方式；FabricProxy-Lite 不支持在 Quilt 上使用，因此需要 LuckPerms 时建议选择 Fabric。

离线模式 UUID 与正版 UUID 不同。背包、权限与白名单按 UUID 记录，更换为接入转发的版本后不会自动迁移。

### 装有模组的客户端 {#modded-clients}

装有模组的客户端可以经游戏代理进入上述各核心的服务器，也可以停留在登录空间、等待空间与正式大厅。

以下服务器只在客户端连接时核对模组：

- Forge 1.13 至 1.20.1；
- NeoForge 1.20.2；
- 部分模组在登录阶段核对客户端的 Fabric 与 Quilt 服务器。

玩家从登录空间、等待空间或正式大厅转入这些服务器时，连接断开，并提示服务器已就绪。五分钟内重新连接，即可直接进入该服务器。服务器重启后，已在其中的玩家自动返回，无需重新连接。

### 自定义 jar 的转发密钥 {#custom-jar-forwarding}

以下任一文件已启用 Velocity 现代转发时，平台在每次启动前将当前的转发密钥写入该文件，其余设置保持不变：

- `config/paper-global.yml`；
- `paper.yml`；
- `config/proxy-compatible-forge.toml`。

由 Paper、Purpur、Forge 或 NeoForge 更换为自定义 jar 的服务器通常已有上述文件。转发密钥保存在其他位置时（例如 `config/FabricProxy-Lite.toml`），须自行填写，并在更换密钥后自行更新，见[轮换凭据](/reference/configuration#rotate-credentials)。

## 平台如何安装服务端 {#how-it-works}

服务端保存在服务器的世界卷中。每次启动前，平台依次执行：

1. 从核心的官方来源读取版本信息，下载服务端及其依赖库，并校验每个文件的哈希值。
2. 为能够接入身份转发的版本写入转发配置，必要时安装转发组件。
3. 以所选的 Java 版本启动服务器。

首次启动须下载服务端，Forge 与 NeoForge 还须运行官方安装器。安装过程的输出显示在「控制台」标签页中。之后的启动只校验已有的文件，下载站暂时不可用时，已安装的服务器仍可启动。

### 下载来源 {#downloads}

服务器直接从 Mojang、PaperMC、PurpurMC、FabricMC、QuiltMC、MinecraftForge、NeoForged、Modrinth 与 Maven Central 下载文件，因此游戏服务器须能访问公网，见[网络隔离](/reference/architecture#network-isolation)。下载失败时，见[服务端安装失败](/operations/troubleshooting#software-install)。

### Log4Shell 防护 {#log4shell}

1.7 至 1.18 版本受 Log4Shell（CVE-2021-44228）影响，平台在启动参数中加入相应的防护：

| 核心 | 处理方式 |
| --- | --- |
| 原版、Fabric、Quilt | 按 Mojang 公告的方式启动，包括对应版本的快照。 |
| Paper、Purpur 1.12 至 1.16.5，Forge 1.12.2 | 附加日志过滤规则。内容包含 `${…}` 的日志行不写入控制台与日志文件。 |
| Paper 1.12 以下版本 | 仅提供已修复该漏洞的构建。已安装未修复构建的服务器每次启动时在控制台输出警告，须更换为较新的构建。 |
| 其他受影响的版本 | 关闭 Log4j 的变量替换。 |

自定义 jar 不附加上述防护，请选用已修复该漏洞的构建。

### 平台管理的文件 {#files}

以下文件由平台写入，请勿修改：

| 路径 | 内容 |
| --- | --- |
| `.felis/` | 服务端 jar、安装器、日志配置与安装记录。 |
| `libraries/` | 模组加载器的依赖库，以及原版服务端解出的库。 |
| `mods/felis-managed-*.jar` | 平台安装的身份转发组件。 |
| `cache/` | Paper 与 Purpur 启动时生成的文件。 |
| `eula.txt` | 按创建服务器时的确认写入。 |
| `server.properties` 中的 `server-ip`、`server-port`、`online-mode`、`enable-status` 与 RCON 设置 | 每次启动时重新写入，见[由平台管理的设置](/guide/game-settings#managed)。 |

更换为自定义 jar 后，平台不再更新 `mods` 目录中的组件：

- 平台安装的 FabricProxy-Lite 在下次启动时删除，因为它在没有转发密钥时拒绝所有玩家。`config/FabricProxy-Lite.toml` 中填有密钥时保留。
- Fabric API、Quilted Fabric API 与 Proxy Compatible Forge 保留，可以自行更新或删除。

世界备份包含整个世界卷，包括上述文件。运行时镜像由平台复制到集群内的镜像仓库，相关错误见[Java 运行时不可用](/operations/troubleshooting#runtime-unavailable)。
