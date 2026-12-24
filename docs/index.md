---
title: 简介
description: Felis 是安装在自有 Linux 主机上的 Minecraft Java 版服务器管理平台，在网页中创建、启停、备份和管理多台服务器。
---

# Felis {#felis}

## Felis 是什么？ {#overview}

Felis 是一个开源的 Minecraft Java 版服务器管理平台，安装在自有的 Linux 主机上，在浏览器中创建和管理多台 Minecraft 服务器。

- 支持 Paper、Purpur、Fabric、Quilt、Forge、NeoForge、原版服务端与自定义 jar，服务端与 Java 由平台下载。
- 无人在线时自动休眠或停止服务器，玩家连接时自动启动。
- 在网页中使用控制台、管理文件、安装插件与模组、设置白名单和计划任务。
- 每日自动备份世界，支持在线备份、恢复与下载，可将加密副本同步到 S3 兼容存储。
- 全部服务器共用 25565 端口，按域名区分；支持正版账号与 LittleSkin 等第三方认证站。
- 支持多用户、协作者与资源配额，并可加入更多机器扩充容量（实验性）。

::: danger 仅供测试
Felis 处于早期开发阶段，更新可能带来不兼容的变化或数据丢失。请使用没有其他重要数据的主机，请勿用于生产环境。FelisMC 团队不对使用本项目产生的任何问题承担民事或刑事责任。
:::

## 环境要求 {#requirements}

- 64 位 Linux（x86_64 或 ARM64），使用 systemd，推荐 Ubuntu 24.04 LTS；
- 2 核 CPU、4 GB 内存与 40 GB 磁盘；
- 放行 25565/tcp（游戏）与 30443/tcp（面板）。

域名为可选项。完整的要求见[环境要求](/guide/requirements)。

## 安装 {#get-started}

在主机上执行：

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
```

安装完成后，终端输出一条设置链接。在浏览器中打开该链接，设置所有者的登录方式，即可进入面板。

从准备主机到进入游戏的完整步骤见[快速开始](/guide/quick-start)，安装参数见[安装](/guide/deployment)。

## 工作方式 {#how-it-works}

安装器在主机上安装 k3s（轻量级 Kubernetes），并在其中运行 Felis 的全部组件。日常使用只需操作面板，无需了解 Kubernetes。

- **面板**：管理服务器、用户与平台设置，地址为 `https://<主机地址>:30443`，或自己的域名。
- **游戏代理**：玩家的连接首先到达代理（Velocity）。代理验证账号，再按连接地址转到对应的服务器；目标服务器未运行时，先启动服务器，玩家在登录空间等待。
- **游戏服务器**：每台服务器在独立的容器中运行，拥有独立的文件、内存上限与磁盘配额。
- **备份**：世界与平台数据库每日备份到主机磁盘。防范主机损坏须另外配置[异地副本](/operations/offsite)。

各组件的关系见[系统架构](/reference/architecture)。

## 下一步 {#next}

- [快速开始](/guide/quick-start)：安装 Felis，创建第一台服务器并加入游戏。
- [创建服务器](/guide/create-server)与[服务端软件](/guide/software)：核心、版本与创建选项。
- [连接服务器](/guide/players)与[玩家进入与认证源](/guide/player-entry)：IP 地址、域名与第三方认证。
- [备份与恢复](/guide/server-backups)：手动备份、自动备份与恢复。
- [升级](/operations/upgrade)：更新 Felis。
- [安装与平台故障](/operations/troubleshooting)与[常见问题](/guide/faq)。
- [已知限制](/reference/limitations)：尚未支持的功能。

问题与建议可提交到 [GitHub Issues](https://github.com/FelisMC/Felis/issues)。

## 致谢 {#acknowledgements}

Felis 以 [AGPL-3.0-only](/reference/license#license) 协议开源，基于以下项目构建：[Kubernetes](https://kubernetes.io/)、[k3s](https://k3s.io/)、[Cloudflare Zero Trust](https://www.cloudflare.com/zero-trust/)、[PostgreSQL](https://www.postgresql.org/)、[React](https://react.dev/)、[Vite](https://vitejs.dev/)、[Tailwind CSS](https://tailwindcss.com/)、[Bubble Tea](https://github.com/charmbracelet/bubbletea)，并服务于 [Minecraft](https://www.minecraft.net/)。
