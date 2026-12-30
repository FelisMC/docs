---
title: Felis-nano
description: 为自行运营的 Velocity 网络提供登录控制：多认证源登录、账号体系、面板与游戏内命令。
---

# Felis-nano {#nano}

Felis-nano 是 Felis 的极简形态，只负责登录控制。服务器、路由与代理配置仍由运营者自行管理，Felis-nano 提供多认证源登录、账号体系和管理面板。适用于已有 Velocity 网络、希望使用 Felis 的认证源与账号管理而不迁移服务器的场景。Felis-nano 以 Docker Compose 部署，不需要 k3s。

## 功能范围 {#scope}

| 类别 | 内容 |
| --- | --- |
| 登录 | Mojang 正版账号与第三方 Yggdrasil 认证源同时可用。玩家 UUID 的计算方式与完整平台一致，详见[认证源](/guide/player-entry#auth-sources)。 |
| 账号 | 面板登录（Passkey、认证器应用、所有者密码、邮箱验证码、游戏内批准）、游戏账号绑定、会话管理、API 密钥与 [AI 工具（MCP）](/guide/mcp)连接。 |
| 管理 | 用户管理、认证源、审计日志、邮件发送、默认界面语言与面板外观。 |
| 游戏内命令 | `/link`、`/felis web` 与 `/felis web op approve <code>`。 |

Felis-nano 不包含服务器管理、大厅与登录空间、备份、镜像构建、账户迁移和 k3s。代理插件在 Felis-nano 模式下不接管路由，不注册服务器相关命令与 `/invite`。

## 组成 {#components}

部署文件为仓库中的 [`deploy/nano/docker-compose.yml`](https://github.com/FelisMC/Felis/blob/main/deploy/nano/docker-compose.yml)，包含三个服务：

| 服务 | 说明 |
| --- | --- |
| `postgres` | PostgreSQL 18，数据库与角色均为 `felis`，数据保存在 Docker 卷 `felis-nano-pg` 中，只在 Compose 网络内可达。 |
| `migrate` | 每次启动时先执行数据库迁移，完成后退出。 |
| `felis-nano` | 迁移成功后启动。内部端口 8081（HTTP）提供 `hasJoined` 接口与代理插件接口，在主机上只绑定 `127.0.0.1`；面板端口 8443（HTTPS）提供面板。 |

容器以 UID 65532 运行，从部署目录挂载 `felis.toml` 与 `certs/` 目录。运营者的 Velocity 上另需安装代理插件 `felis-velocity.jar`，以 `mode=nano` 运行。

## 环境要求 {#requirements}

- 安装了 Docker Engine 与 Compose v2 的 Linux 主机，x86_64 或 aarch64。Felis-nano 不设内存下限。
- Velocity 代理开启 `online-mode`。Velocity 4 需要 Java 25。
- 代理所在主机可以访问 Felis-nano 的内部端口。
- 覆盖面板域名 `console.<根域名>` 与 `op.console.<根域名>` 的 TLS 证书。没有受信任的证书时，可先使用自签名证书，生成方法见[安装](#install)第 4 步，可用的登录方式见[所有者初始化](#owner)。

## 安装 {#install}

1. 创建部署目录并下载部署文件：

   ```bash
   sudo mkdir -p /opt/felis-nano/certs && cd /opt/felis-nano
   sudo curl -fsSLO https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/nano/docker-compose.yml
   ```

2. 在部署目录中创建 `.env`，写入下列变量。Compose 启动时自动读取该文件，文件权限应为 `0600`：

   ```ini
   FELIS_TAG=latest
   FELIS_DB_PASSWORD=<随机字符串>
   FELIS_SERVICE_TOKEN=<随机字符串>
   FELIS_FACTOR_KEY=<至少 32 个字符的随机字符串>
   ```

   随机字符串可用 `openssl rand -hex 32` 生成。[配置文件](#configuration)中的 `[smtp]` 设有登录用户名时，再添加 `FELIS_SMTP_PASSWORD`，填写邮件服务的密码。各变量的含义见[部署变量](#variables)。

3. 创建 `felis.toml`。数据库地址中的密码与 `FELIS_DB_PASSWORD` 相同，主机名为 `postgres`：

   ```toml
   [server]
   root_domain = "mc.example.com"

   [database]
   url = "postgres://felis:<FELIS_DB_PASSWORD>@postgres:5432/felis?sslmode=disable"
   ```

   其余可选段落见[配置文件](#configuration)。

4. 将面板证书与私钥放入 `certs/tls.crt` 与 `certs/tls.key`。证书须覆盖 `console.<根域名>` 与 `op.console.<根域名>`。

   没有证书时，在部署目录中生成自签名证书，并将其中的域名替换为自己的域名：

   ```bash
   sudo openssl req -x509 -newkey rsa:2048 -nodes -days 825 \
     -keyout certs/tls.key -out certs/tls.crt \
     -subj "/CN=console.mc.example.com" \
     -addext "subjectAltName=DNS:console.mc.example.com,DNS:op.console.mc.example.com"
   ```

5. 将含有密钥的文件交给容器用户：

   ```bash
   sudo chown 65532:65532 felis.toml certs/tls.key
   sudo chmod 600 felis.toml certs/tls.key .env
   ```

6. 启动服务：

   ```bash
   sudo docker compose up -d
   ```

   `migrate` 完成迁移后，`felis-nano` 启动。可用 `sudo docker compose ps -a` 与 `sudo docker compose logs felis-nano` 查看状态。

7. 获取所有者的初始化链接，见[所有者初始化](#owner)。

### 部署变量 {#variables}

| 变量 | 说明 |
| --- | --- |
| `FELIS_TAG` | 镜像 `ghcr.io/felismc/felis` 的标签。`latest` 为最新的发布版，`dev` 为开发版通道。生产环境应固定为具体的版本标签，也可写成 `标签@sha256:<摘要>` 的形式。 |
| `FELIS_DB_PASSWORD` | PostgreSQL 中 `felis` 角色的密码，同时写入 `felis.toml` 的数据库地址。 |
| `FELIS_SERVICE_TOKEN` | 代理插件调用内部接口所用的令牌，与插件配置中的 `service-token` 相同。必填，未设置时 `docker compose` 报错，不启动任何服务。 |
| `FELIS_FACTOR_KEY` | 加密账户验证因素的密钥，至少 32 个字符。设置后不应更改。 |
| `FELIS_SMTP_PASSWORD` | `felis.toml` 中 `[smtp]` 所用邮件服务的密码，仅在邮件服务需要登录时填写。 |

修改 `.env` 后执行 `sudo docker compose up -d` 使其生效；`restart` 沿用原有的变量。

### 端口 {#ports}

| 端口 | 默认绑定 | 用途 |
| --- | --- | --- |
| 8081/tcp | `127.0.0.1` | `hasJoined` 接口与代理插件接口（HTTP） |
| 8443/tcp | 所有地址 | 面板（HTTPS） |

::: warning 注意
`hasJoined` 接口不使用令牌，内部端口只应对代理开放。代理位于其他主机时，将 `docker-compose.yml` 中的 `127.0.0.1:8081:8081` 改为主机内网地址，例如 `10.0.0.5:8081:8081`，并只允许代理的地址访问该端口。

端口由 Docker 直接转发，主机上的 firewalld 与 ufw 规则对其不起作用。须在云服务商的安全组中限制来源，或在 Felis-nano 主机上执行：

```bash
sudo iptables -I DOCKER-USER -p tcp -m conntrack --ctdir ORIGINAL \
  --ctorigdstport 8081 ! -s <代理地址> -j DROP
```

该规则在主机重启后失效，须重新执行。
:::

## 连接代理 {#proxy}

1. 从 [GitHub Releases](https://github.com/FelisMC/Felis/releases) 下载与镜像版本相同的 `felis-velocity.jar`，复制到 Velocity 的 `plugins/` 目录。`FELIS_TAG` 为 `dev` 时，该文件须从同一通道的代理镜像中取出。以下命令将其保存到当前目录：

   ```bash
   sudo docker pull ghcr.io/felismc/felis-velocity:dev
   id=$(sudo docker create ghcr.io/felismc/felis-velocity:dev)
   sudo docker cp "$id:/opt/velocity/plugins/felis-velocity.jar" .
   sudo docker rm "$id"
   ```

2. 创建 `plugins/felis-link/felis-link.properties`，文件权限为 `0600`，只允许代理的运行用户读取：

   ```properties
   mode=nano
   api-base-url=http://127.0.0.1:8081
   service-token=<FELIS_SERVICE_TOKEN>
   panel-hostname=console.mc.example.com
   admin-hostname=op.console.mc.example.com
   panel-port=8443
   ```

3. 在代理的启动参数中加入以下 JVM 参数，位置在 `java` 与 `-jar` 之间：

   ```text
   -Dmojang.sessionserver=http://127.0.0.1:8081/session/minecraft/hasJoined
   ```

   内部端口不在本机时，将两处地址替换为 Felis-nano 主机的内网地址。
4. 确认 `velocity.toml` 中 `online-mode = true`，然后重启代理。代理日志出现 `Felis-nano: sign-in only` 即表示插件以 Felis-nano 模式运行。

插件配置项：

| 配置项 | 说明 |
| --- | --- |
| `mode` | 固定为 `nano`。插件只注册登录相关命令，服务器与路由由代理自身配置决定。 |
| `api-base-url` | Felis-nano 内部端口的地址。 |
| `service-token` | 与 `FELIS_SERVICE_TOKEN` 相同。 |
| `panel-hostname`、`admin-hostname` | 游戏内消息中显示的面板域名。 |
| `panel-port` | 面板对外的端口。通过反向代理在 443 端口提供面板时设为 `443`。 |

第三方认证源的玩家通过 [authlib-injector](https://github.com/yushijinhun/authlib-injector) 启动客户端，并指向所用的认证源站点。认证源在面板的「认证源」页面添加，见[认证源](/guide/player-entry#auth-sources)。

## 所有者初始化 {#owner}

执行以下命令获取初始化链接，链接有效期 30 分钟。面板对外端口不是 8443 时，追加 `-public-port <端口>`：

```bash
sudo docker compose exec -u 0 felis-nano felis nano setup
```

所有者完成初始化后，该命令只输出登录地址。

「实例初始化」页面共有两个步骤。第一步「登录方式」为必选，设置任意一种登录方式后，选择「进入控制台」即完成初始化；第二步「邮件服务」为可选。

使用自签名证书时，选择「认证器应用（TOTP）」或「密码登录」；已配置邮件服务时，也可以选择「邮箱验证码」。各方式的要求见[选择管理员登录方式](/guide/deployment#owner-credentials)。

浏览器只在受信任的证书下创建 Passkey。需要使用 Passkey 时，采用以下任一方式，再在「账户」页面添加：

- 将 `certs/` 中的证书替换为受信任的证书，然后执行 `sudo docker compose restart felis-nano`。
- 通过反向代理在 443 端口提供面板，见[反向代理](#reverse-proxy)。

## 反向代理 {#reverse-proxy}

1. 配置反向代理，上游地址为 `https://127.0.0.1:8443`。使用自签名证书时，反向代理须跳过上游 TLS 校验；同时须转发原始的 `Host` 请求头。Caddy 配置示例：

   ```text
   op.console.mc.example.com, console.mc.example.com {
       reverse_proxy https://127.0.0.1:8443 {
           transport http {
               tls_insecure_skip_verify
           }
           header_up Host {host}
       }
   }
   ```

2. 在 `felis.toml` 中加入以下内容。反向代理的请求经 Docker 网桥到达容器，`trusted_proxies` 须包含 Docker 网桥的网段：

   ```toml
   [auth]
   client_ip_header = "X-Forwarded-For"
   trusted_proxies = ["172.16.0.0/12"]
   ```

3. 在 `docker-compose.yml` 中 `felis-nano` 的 `command` 末尾追加 `"--public-port"` 与 `"443"`，并将端口映射 `8443:8443` 改为 `127.0.0.1:8443:8443`，使面板端口只能由本机的反向代理访问。
4. 执行 `sudo docker compose up -d` 使修改生效。
5. 将代理插件配置中的 `panel-port` 改为 `443`，然后重启代理。

## 配置文件 {#configuration}

`felis.toml` 以只读方式挂载到容器中。修改后执行 `sudo docker compose restart felis-nano`。

| 段落 | 说明 |
| --- | --- |
| `[server]` | `root_domain`：根域名。玩家面板为 `console.<根域名>`，管理控制台为 `op.console.<根域名>`。 |
| `[database]` | `url`：PostgreSQL 连接地址。 |
| `[auth]` | 可选。`panel_hostname`、`admin_hostname`、`client_ip_header` 与 `trusted_proxies`，含义与完整平台相同，见[配置参考](/reference/configuration#auth)。 |
| `[smtp]` | 可选。密码写在 `.env` 的 `FELIS_SMTP_PASSWORD` 中。邮件发送也可在面板的「平台设置 → 邮件服务」中配置。 |
| `[[auth_source]]` | 可选。认证源的初始列表；所有者在面板中保存列表后，以面板中的列表为准。 |

## 升级 {#upgrade}

1. 在部署目录中备份数据库，备份文件保存在当前用户的主目录：

   ```bash
   sudo docker compose exec -T postgres pg_dump -U felis -Fc felis > ~/felis-nano-$(date +%F).dump
   ```

2. 将 `.env` 中的 `FELIS_TAG` 改为新版本，然后拉取镜像并重新启动：

   ```bash
   sudo docker compose pull
   sudo docker compose up -d
   ```

   `migrate` 在新版本启动前执行数据库迁移。
3. 将代理上的 `felis-velocity.jar` 替换为相同版本的插件，然后重启代理。获取方法见[连接代理](#proxy)第 1 步。

### 从备份恢复 {#restore}

恢复会用备份替换整个数据库，备份之后的改动全部丢失。

1. 确认备份文件完整。文件损坏时该命令报错，此时不要继续：

   ```bash
   sudo docker compose exec -T postgres pg_restore --list < ~/felis-nano-<日期>.dump > /dev/null
   ```

2. 停止 Felis-nano，重建空数据库，然后写入备份：

   ```bash
   sudo docker compose stop felis-nano
   sudo docker compose exec -T postgres dropdb -U felis --force felis
   sudo docker compose exec -T postgres createdb -U felis felis
   sudo docker compose exec -T postgres pg_restore -U felis -d felis --exit-on-error < ~/felis-nano-<日期>.dump
   ```

3. 重新启动。`migrate` 将备份中的数据库升级到当前版本：

   ```bash
   sudo docker compose up -d
   ```

## 卸载 {#uninstall}

在部署目录中执行以下命令停止并删除容器，数据库卷保留：

```bash
sudo docker compose down
```

追加 `-v` 时同时删除数据库卷 `felis-nano-pg`，所有账号与配置随之删除。部署目录中的 `.env`、`felis.toml` 与证书需手动删除。
