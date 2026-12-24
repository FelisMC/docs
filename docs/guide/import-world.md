---
title: 导入世界
description: 将单人游戏存档，或其他服务器、其他面板中的世界导入 Felis 服务器。
searchWords:
  import-world: 搬家 迁移 存档 换服务器 单人存档
---

# 导入世界 {#import-world}

单人存档与其他服务端的世界使用相同的格式，将世界文件夹上传到服务器并命名为 `world` 即可使用。

::: warning 世界升级后无法回退
使用较新的游戏版本打开旧世界时，世界会被升级，之后无法再由旧版本打开。导入前，请保留一份原始存档。
:::

## 准备存档 {#prepare}

1. 找到世界文件夹：
   - **单人存档**：位于游戏目录的 `saves` 文件夹中，官方启动器的默认位置为 `.minecraft/saves`。也可以在「选择世界」界面选中世界，选择「编辑 → 打开世界文件夹」。
   - **其他服务器**：通常是服务器根目录中的 `world` 文件夹。使用 Paper 或 Spigot 时，还包括 `world_nether` 与 `world_the_end`。
2. 确认文件夹中直接包含 `level.dat`。
3. 将整个文件夹压缩为 `.zip`。`.tar`、`.tar.gz` 与 `.tgz` 同样支持。

## 导入步骤 {#import}

1. [创建服务器](/guide/create-server#create-server)，游戏版本与存档相同或更高。存档使用模组时，还须选择相同的加载器并安装相同的模组。
2. 服务器正在运行或休眠时，选择「停止」，等待状态变为「已停止」。从未启动过的服务器可以直接继续。
3. 打开「文件」标签页。根目录中已有 `world`、`world_nether` 或 `world_the_end` 时，将其重命名（例如 `world-old`）或删除，以免新旧区块混合。
4. 上传压缩包，选择该文件一行中的解压图标。
5. 将解压得到的世界文件夹重命名为 `world`。
6. 进入 `world` 文件夹，确认其中直接包含 `level.dat`。`level.dat` 位于更深一层时，将内层文件夹移出并重命名为 `world`。
7. 返回服务器页面，选择「启动」。

## 常见问题 {#after-import}

| 现象 | 原因与处理 |
| --- | --- |
| 进入后是全新的世界 | 世界文件夹的名称不是 `world`，或 `level.dat` 多了一层文件夹。停止服务器，按上方第 5、6 步检查。 |
| 单人模式的物品没有出现 | 单人存档中房主的物品保存在 `level.dat` 中，服务器按玩家 UUID 读取 `playerdata` 目录，物品可能不会带入。可由 OP 使用 `give` 命令补发。 |
| 服务器启动失败 | 游戏版本低于存档版本，或缺少存档所需的模组，见[服务器无法启动](/guide/server-problems)。 |
| 上传失败 | 单个文件的上限取决于平台的上传空间，见[文件管理的限制](/guide/files#limits)。 |

## 迁移整台服务器 {#move-server}

从其他面板或主机迁移服务器时，除世界外，将 `plugins` 或 `mods`、`config` 及各插件的配置目录按相同方式上传到根目录中的对应位置。

- 核心与游戏版本应与原服务器相同，迁移完成并确认正常后再升级。
- `server.properties` 中的端口、`online-mode` 与 RCON 设置由 Felis 管理，启动时被覆盖，见[由平台管理的设置](/guide/game-settings#managed)。
- 原服务器使用离线模式（`online-mode=false`）时，玩家的 UUID 与正版 UUID 不同，背包、领地与权限不会自动对应。
- 在 Paper 与 Fabric 等核心之间更换时，下界与末地的目录不同，见[下界与末地的目录](/guide/software#dimensions)。
