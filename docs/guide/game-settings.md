---
title: server.properties
description: 在面板中编辑 server.properties，常用设置项的含义，无需重启的游戏命令，更换世界种子，以及 bukkit.yml 等其他配置文件。
searchWords:
  common-settings: 难度 人数 人数上限 游戏模式 视距 PVP 飞行 资源包
---

# server.properties {#game-settings}

`server.properties` 是 Minecraft 服务端的主配置文件，保存难度、游戏模式、人数上限、视距等设置。面板提供表单与文本两种编辑方式。文件在服务器首次启动后生成。

## 编辑文件 {#change-settings}

1. 打开服务器的「文件」标签页，选择 `server.properties`。
2. 在「表单」中修改设置；表单未列出的项目，切换到「文本」后编辑。
3. 选择「保存」，然后选择「重启」。

服务器须处于运行中或已停止状态；已休眠的服务器须先唤醒或停止。

::: warning 注意
在运行中的服务器上保存后，请先重启，再执行 `whitelist on`、`whitelist off` 或 `setidletimeout` 命令。这些命令会使游戏按内存中的旧值重写整个文件，尚未生效的修改随之丢失。「玩家」标签页的[白名单开关](/guide/server-players#whitelist-on)会保留这些修改。
:::

## 常用设置 {#common-settings}

| 分组 | 设置项 | 键 | 说明 |
| --- | --- | --- | --- |
| 游戏规则 | 难度 | `difficulty` | 和平、简单、普通、困难。Paper 与 Purpur 仅在生成世界时读取，已有的世界使用 [`difficulty` 命令](#commands)修改 |
| 游戏规则 | 默认游戏模式 | `gamemode` | 仅对新玩家生效；启用「强制默认游戏模式」后对所有玩家生效 |
| 游戏规则 | 允许飞行 | `allow-flight` | 使用飞行类插件或模组时启用，避免玩家被踢出 |
| 玩家 | 最大玩家数 | `max-players` | Felis 不设上限，实际人数取决于内存与 CPU |
| 玩家 | 白名单 | `white-list` | 名单的管理见[白名单](/guide/server-players#whitelist) |
| 玩家 | 要求签名玩家资料 | `enforce-secure-profile` | 新建的服务器默认关闭。在 Paper 与 Purpur 上启用后，第三方认证站账号与 1.19.2 及更早版本的客户端无法聊天；服务器版本为 1.19 至 1.19.2 时，这些玩家无法加入 |
| 世界 | 出生点保护半径（方块） | `spawn-protection` | 设为 `0` 后，普通玩家可以在出生点建造 |
| 世界 | 世界种子 | `level-seed` | 仅对新生成的世界生效，见[更换世界种子](#seed) |
| 世界 | 世界目录 | `level-name` | 世界文件夹的名称，默认为 `world` |
| 性能 | 视距、模拟距离 | `view-distance`、`simulation-distance` | 3–32 区块，数值越小占用越低 |
| 网络 | 资源包网址、强制资源包 | `resource-pack`、`require-resource-pack` | 填写可直接下载的公开网址，Felis 不托管资源包 |

全部键的含义见 Minecraft Wiki 的 [server.properties](https://zh.minecraft.wiki/w/Server.properties)。

## 由平台管理的设置 {#managed}

以下设置由 Felis 在每次启动时写入，在表单中为只读：

| 键 | 说明 |
| --- | --- |
| `server-ip`、`server-port` | 玩家统一通过游戏代理的 25565 端口连接；`server-ip` 固定为空 |
| `online-mode` | 固定为 `false`，玩家身份由游戏代理验证。服务器并未因此接受离线账号 |
| `enable-status` | 固定为 `true`，供游戏代理读取服务器的协议版本 |
| `enable-rcon`、`rcon.port`、`rcon.password`、`broadcast-rcon-to-ops` | 供面板的控制台与在线人数使用 |
| `max-tick-time` | 仅在空闲处理方式为休眠时固定为 `-1`，不在表单中显示 |

游戏内的服务器列表显示由 Felis 提供的服务器名称、运行状态与在线人数，`motd` 与 `server-icon.png` 不会显示给玩家。显示的名称在「设置」标签页的「显示名称」中修改。连接地址没有对应的服务器时，列表显示平台的通用说明。

## 游戏命令 {#commands}

以下命令在「控制台」中执行，立即生效，无需重启：

| 命令 | 作用 |
| --- | --- |
| `difficulty hard` | 修改难度。原版服务器重启后恢复为 `server.properties` 中的难度，需要同时修改该文件 |
| `gamemode creative <玩家>` | 修改玩家的游戏模式 |
| `gamerule keep_inventory true` | 死亡后保留物品；1.21.10 及更早版本使用 `keepInventory` |
| `gamerule pvp false` | 关闭玩家之间的战斗；适用于 1.21.9 及以上版本 |

游戏规则的名称随游戏版本变化，提示名称无效时，以该版本的 Minecraft 说明为准。1.21.8 及更早版本的 PVP 开关位于 `server.properties`，在表单中显示为「玩家战斗（旧版）」。

## 更换世界种子 {#seed}

世界种子只在生成世界时使用。重置世界并使用新种子的步骤如下：

1. [立即备份](/guide/server-backups#back-up-now)，然后停止服务器。
2. 在 `server.properties` 的表单中填写「世界种子」并保存。
3. 在「文件」中重命名或删除 `world`、`world_nether` 与 `world_the_end`。
4. 启动服务器，新世界随即生成。

新建服务器时，可以直接在[创建对话框](/guide/create-server#options)中填写「世界种子」。

## 其他配置文件 {#server-properties}

以下文件同样提供「表单」与「文本」两种模式：`bukkit.yml`、`spigot.yml`、`config/paper-world-defaults.yml` 与 `purpur.yml`。

- 两种模式共用同一份草稿，切换时保留尚未保存的修改。
- 表单只列出文件中已有的常用项，只更新修改过的项目，注释与未列出的内容保持不变。文件结构较复杂、表单无法打开时，使用文本模式。
- 保存时提示文件已被修改的，选择「载入最新内容」重新编辑，或选择「仍然覆盖」。
- `rcon.password` 与 `forwarding-secrets` 的值被隐藏，保存时无需填写。

`config/paper-global.yml` 包含所有服务器共用的代理转发密钥，只能通过表单修改其中的常用项。该文件、旧版的 `paper.yml` 或 `config/proxy-compatible-forge.toml` 损坏时，服务器下次启动会将其移至同名的 `.invalid` 文件，并重新生成。

## 恢复清空或截断的配置 {#recovered-settings}

断电或主机重启可能使正在写入的配置文件变为空文件，或只留下一部分。Felis 在每次启动服务器时保存一份配置副本，下次启动发现以下文件损坏时，恢复为上一次启动时的内容：

- `server.properties`、`bukkit.yml`、`spigot.yml`、`paper.yml`、`purpur.yml`、`config/paper-global.yml` 与 `config/paper-world-defaults.yml` 变为空文件；
- 白名单、管理员与封禁名单（`whitelist.json`、`ops.json`、`banned-players.json`、`banned-ips.json`）为空文件或内容不完整。残留的内容保留在同名的 `.invalid` 文件中。

需要将某个配置文件恢复为默认值时，停止服务器并删除该文件。在面板的文件管理中清空并保存，或以空文件覆盖的配置，视为有意清空，不会恢复；以其他方式清空的文件会在下次启动时恢复。
