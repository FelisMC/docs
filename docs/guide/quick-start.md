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
| 系统 | 64 位 Linux，使用 systemd | 推荐 Ubuntu 24.04 LTS。Rocky Linux、AlmaLinux、CentOS 与 RHEL 须为 9 或更高版本，并先按[系统要求](/guide/requirements#red-hat-family)安装所需的软件包 |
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

主机位于家庭网络且需要从外网访问时，在路由器中将这两个端口转发到该主机，并[确认宽带具有公网 IPv4 地址](/guide/faq#no-public-ip)。

主机自身的防火墙因系统而异：

| 系统 | 防火墙 | 需要的操作 |
| --- | --- | --- |
| Rocky Linux、AlmaLinux、CentOS、RHEL、Fedora | firewalld | 无需操作，安装器自动放行端口 |
| Ubuntu、Debian | ufw | 执行 `sudo ufw status`，输出 `Status: active` 时执行以下命令，其他情况无需操作 |

::: code-group

```bash [仅限 Ubuntu、Debian（ufw）]
sudo ufw allow 25565/tcp
sudo ufw allow 30443/tcp
sudo ufw allow from 10.42.0.0/16
sudo ufw allow from 10.43.0.0/16
```

:::

使用其他防火墙时，见[主机防火墙](/guide/requirements#firewall)。

### 交换空间 {#swap}

主机没有交换空间时，安装器自动创建交换文件，用于保存休眠的服务器，无需手动操作。大小的计算方式与自行添加的方法见[交换空间](/guide/requirements#swap)。

## 安装 Felis {#install}

通过 SSH 登录主机，执行：

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
```

提示 `sudo: command not found` 或 `curl: command not found` 时，先[安装 `sudo` 与 `curl`](/guide/requirements#debian)，再重新执行。

安装器从 GitHub、`get.helm.sh`、`ghcr.io` 与 Docker Hub 下载组件，网络较快时约需 3 分钟，网络较慢时需要更长时间。因网络较慢而等待超时时，重新执行同一条命令即可继续。主机无法直接访问 GitHub 或 Docker Hub 时，见[通过代理安装](/guide/deployment#proxy)。

安装完成后，输出的最后一行为设置链接：

```text
https://203.0.113.10:30443/setup#token=……
```

安装中途停止时，在[安装器停止](/operations/troubleshooting#installer-stops)中查找以 `[felis] ERROR:` 开头的一行，解决问题后重新运行同一条命令。

## 初始化 {#owner}

设置链接 30 分钟内有效，只能使用一次。

1. 检查链接中的地址。主流云服务商的主机显示公网 IP。以 `10.`、`172.16`–`172.31` 或 `192.168.` 开头的地址是主机的私有地址，从外网访问时须替换为公网 IP，其余部分保持不变；与主机处于同一局域网时保留该地址。
2. 在浏览器中打开链接。Felis 默认使用自签名证书，浏览器提示连接不安全时，选择「高级」并继续访问。
3. 「实例初始化」页面的第一步为「登录方式」，设置以下任意一种：
   - 「认证器应用（TOTP）」：选择「设置认证器应用」，再选择「二维码」，使用手机上的认证器应用扫描，输入 6 位验证码，选择「验证并启用」；
   - 「密码登录」：输入两次至少 12 个字符的密码，选择「设置密码」。
4. 选择页面底部的「进入控制台」。其余步骤均为可选，见[完成初始化](/guide/deployment#setup-wizard)。

以后访问 `https://<公网 IP>:30443` 登录面板，与主机处于同一局域网时使用主机的局域网 IP。选择「使用所有者密码登录」或「使用认证器（TOTP）登录」，用户名为 `owner`。

设置根域名后，管理功能改在 `https://op.console.<根域名>:30443` 使用。在其他地址登录时，面板显示「前往管理控制台」，见[面板的两个地址](/operations/access#panel-hostnames)。

::: tip 设置链接失效
尚未设置登录方式而链接已过期或已使用时，在主机上生成新的链接：

```bash
sudo felis setup-link
```

链接中的地址按第 1 步检查。
:::

页面无法打开时，见[面板打不开](/operations/troubleshooting#panel-unreachable)。

## 创建服务器 {#create}

1. 在「仪表盘」中选择「创建第一台服务器」。
2. 填写「服务器名称」，例如 `survival`。名称全部为中文时，平台自动分配标识，例如 `server-1`；需要自行指定时，选择「修改标识与地址」。
3. 「服务端软件」与「游戏版本」保持默认的 **Paper** 与最新正式版本。安装模组须选择 Fabric、Forge 或 NeoForge，见[服务端软件](/guide/software#types)。
4. 「内存」填写 `2`（4 GB 主机）或 `4`（8 GB 及以上的主机）。
5. 「自动启动策略」选择「公开——任意玩家加入即启动」。
6. 保持勾选「创建后启动」，同意 Minecraft EULA，选择「创建」。
7. 面板自动打开服务器页面，服务器开始启动。等待状态变为「运行中」。首次启动须下载服务端并生成世界，通常需要几分钟，当前阶段与已等待的时间显示在「控制台」标签页。

提示「所需的 Java 运行环境尚未就绪」时，平台仍在下载 Java，等待数分钟后再次选择「创建」。持续出现时，见[Java 运行时不可用](/operations/troubleshooting#runtime-unavailable)。

网络较慢时，在服务器的「设置」中延长「启动时限」（默认 5 分钟）。修改对正在进行的启动同样有效。

状态变为「启动失败」时，见[服务器无法启动](/guide/server-problems)。

## 加入游戏 {#join}

1. 启动与服务器版本相同的 Minecraft Java 版。
2. 选择「多人游戏 → 添加服务器」，在「服务器地址」中填写服务器页面顶部显示的地址，选择「完成」。该地址为打开面板所用的 IP 地址。
3. 选择该服务器并加入。

平台上只有一台服务器时，使用 IP 地址连接即进入该服务器。创建更多服务器后，使用 IP 地址连接进入最早创建的一台，可以[指定其他默认服务器](/guide/player-entry#single-server)，或[设置域名](/operations/access#change-domain)，使每台服务器拥有独立的地址。

其他玩家使用相同的版本加入：从外网加入时填写主机的公网 IP，与主机处于同一局域网时填写主机的局域网 IP（例如 `192.168.1.10`）。Felis 接受正版账号；使用 LittleSkin 等第三方认证站的账号时，须先[添加认证源](/guide/player-entry#add-auth-source)。

服务器在无人在线 10 分钟后自动休眠，有玩家连接时自动唤醒。需要持续运行时，关闭[空闲自动处理](/guide/server-power#idle)。

无法加入时，按游戏显示的提示查找[无法连接服务器](/guide/join-problems)。

## 后续配置 {#next}

- [安装插件与模组](/guide/plugins)
- [授予 OP、开启白名单](/guide/server-players)
- [修改难度、人数上限等 `server.properties` 设置](/guide/game-settings)
- [导入单人存档或已有世界](/guide/import-world)
- [备份与恢复](/guide/server-backups)

运行多台服务器时，使用域名为每台服务器分配独立的地址，例如 `survival.example.com`，见[域名与 HTTPS](/operations/access)。没有域名时，可以使用 [nip.io 地址](/operations/access#no-domain)。
