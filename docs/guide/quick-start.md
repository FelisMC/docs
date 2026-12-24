---
title: 快速开始
description: 在一台 Linux 主机上安装 Felis，创建第一台 Minecraft 服务器，并使用 IP 地址加入游戏。
searchWords:
  quick-start: 教程 新手 入门 怎么开服 如何开服 搭建 联机
---

# 快速开始 {#quick-start}

本页从一台新的 Linux 主机开始，依次完成安装、初始化、创建服务器与加入游戏。全程使用 IP 地址，无需域名。

::: danger 仅供测试
Felis 处于早期开发阶段，更新可能带来不兼容的变化或数据丢失。请使用没有其他重要数据的主机，并定期[下载世界备份](/guide/server-backups#download)。
:::

## 准备主机 {#prepare}

| 项目 | 最低要求 | 说明 |
| --- | --- | --- |
| 系统 | 64 位 Linux，使用 systemd | 推荐 Ubuntu 24.04 LTS |
| CPU | 2 核 | |
| 内存 | 4 GB | 可运行一台小型服务器；模组服务器建议 8 GB 以上 |
| 磁盘 | 40 GB | |
| 网络 | 公网 IPv4 地址 | 仅在局域网内使用时无需公网地址 |

### 放行端口 {#ports}

在云服务商控制台的安全组（或防火墙）中，放行以下入站端口：

| 端口 | 用途 |
| --- | --- |
| 25565/tcp | 游戏连接 |
| 30443/tcp | 面板 |

主机位于家庭网络时，在路由器中将这两个端口转发到该主机，并确认宽带具有公网 IPv4 地址。

随后检查主机自身的防火墙：

```bash
sudo ufw status
```

输出 `Status: active` 时，执行以下命令。输出 `Status: inactive` 或提示找不到命令时，跳过此步：

```bash
sudo ufw allow 25565/tcp
sudo ufw allow 30443/tcp
sudo ufw allow from 10.42.0.0/16
sudo ufw allow from 10.43.0.0/16
```

### 添加交换空间 {#swap}

内存为 4 GB 的主机建议添加交换空间。Felis 的休眠功能也使用交换空间保存无人在线的服务器，不足时改为停止服务器。使用 `swapon --show` 检查，没有输出时执行：

```bash
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

其他内存容量见[交换空间](/guide/requirements#swap)。

## 安装 Felis {#install}

通过 SSH 登录主机，执行：

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
```

安装器从 GitHub、`get.helm.sh`、`ghcr.io` 与 Docker Hub 下载组件，所需时间取决于网络速度。因网络较慢而等待超时时，重新执行同一条命令即可继续。

安装完成后，终端输出设置链接，其后为常用命令列表：

```text
https://10.0.0.5:30443/setup#token=……
```

安装中途停止时，按最后一行错误信息查找[安装器停止](/operations/troubleshooting#installer-stops)。

## 初始化 {#owner}

设置链接 30 分钟内有效，只能使用一次。

1. 检查链接中的地址。以 `10.`、`172.16`–`172.31` 或 `192.168.` 开头的地址是主机的私有地址，从外网访问时须替换为公网 IP，其余部分保持不变，例如 `https://203.0.113.10:30443/setup#token=……`。
2. 在浏览器中打开链接。Felis 默认使用自签名证书，浏览器提示连接不安全时，选择「高级」并继续访问。
3. 「实例初始化」页面共有五个步骤，前四个保持默认，直接选择「管理员凭据」。
4. 设置所有者的登录方式：
   - 「TOTP 动态口令」：选择「配置 TOTP 密钥」，再选择「二维码」，使用手机上的认证器应用扫描，输入 6 位验证码，选择「验证并启用」；
   - 「密码登录」：填写至少 12 个字符的密码，选择「设置密码」。
5. 选择「完成并进入控制台」。

以后访问 `https://<公网 IP>:30443` 登录面板：选择「使用密码登录」或「使用认证器（TOTP）登录」，用户名为 `owner`。

::: tip 设置链接失效
链接过期或已使用时，在主机上生成新的链接：

```bash
sudo felis setup-link -new-link -public-host <公网 IP>
```
:::

页面无法打开时，见[面板打不开](/operations/troubleshooting#panel-unreachable)。

## 创建服务器 {#create}

1. 在「仪表盘」中选择「创建第一台服务器」。
2. 填写「服务器名称」，例如 `survival`。名称中没有英文字母或数字时（例如全部为中文），在自动展开的「名称」与「子域名」中填写小写英文。
3. 「服务端软件」选择 **Paper**，「游戏版本」保持默认的最新正式版本。安装模组须选择 Fabric、Forge 或 NeoForge，见[服务端软件](/guide/software#types)。
4. 「内存」填写 `2`（4 GB 主机）或 `4`（8 GB 及以上的主机）。
5. 「自动启动策略」选择「公开——任意玩家加入即启动」。
6. 同意 Minecraft EULA，选择「创建」。
7. 在服务器页面选择「启动」，等待状态变为「运行中」。首次启动须下载服务端，进度显示在「控制台」标签页。

状态变为「启动失败」时，见[服务器无法启动](/guide/server-problems)。

## 设置默认服务器 {#entry}

Felis 按连接地址将玩家送往对应的服务器。使用 IP 地址连接时没有服务器名称可供区分，须指定一台默认服务器：

1. 打开「平台 → 平台设置」，选择「玩家进入」标签页。
2. 在「玩家进入策略」中设置：

   | 设置 | 值 |
   | --- | --- |
   | 进入方式 | 直达主服 |
   | 默认主服 | 刚创建的服务器 |
   | 目标未运行时 | 自动启动并等待 |
   | 启动等待空间 | 登录空间（Limbo） |
   | 要求关联面板账户 | 关闭 |

3. 选择「保存进入策略」。

::: warning 注意
选择「直达主服」后，「目标未运行时」自动变为「拒绝连接并说明原因」，须改回「自动启动并等待」，否则服务器休眠后无法通过加入游戏唤醒。
:::

## 加入游戏 {#join}

1. 启动与服务器版本相同的 Minecraft Java 版。
2. 选择「多人游戏 → 添加服务器」，在「服务器地址」中填写主机的公网 IP，选择「完成」。
3. 选择该服务器并加入。

其他玩家使用相同的版本与地址加入。Felis 接受正版账号；使用 LittleSkin 等第三方认证站的账号时，须先[添加认证源](/guide/player-entry#add-auth-source)。

服务器在无人在线 10 分钟后自动休眠，有玩家连接时自动唤醒。需要持续运行时，关闭[空闲自动处理](/guide/server-power#idle)。

无法加入时，按游戏显示的提示查找[无法连接服务器](/guide/join-problems)。

## 后续配置 {#next}

- [安装插件与模组](/guide/plugins)
- [授予 OP、开启白名单](/guide/server-players)
- [修改难度、人数上限等 `server.properties` 设置](/guide/game-settings)
- [导入单人存档或已有世界](/guide/import-world)
- [备份与恢复](/guide/server-backups)

运行多台服务器时，使用域名为每台服务器分配独立的地址，例如 `survival.example.com`，见[域名与 HTTPS](/operations/access)。没有域名时，可以使用 [nip.io 地址](/operations/access#no-domain)。
