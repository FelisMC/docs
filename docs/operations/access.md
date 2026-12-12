---
title: 访问与域名
description: 面板的访问方式、面板 TLS 证书、更换根域名、轮换凭据和应急访问。
---

# 访问与域名 {#access}

本页面向运维人员，说明用户如何访问 Felis 面板、如何在直接访问、自有反向代理和 Cloudflare Tunnel 之间切换、面板使用的 TLS 证书、如何更换根域名、如何轮换系统生成的凭据，以及在没有所有者能够登录时如何恢复访问。

## 访问方式 {#access-methods}

面板以两个域名提供服务，二者都由根域名派生：

| 域名 | 默认值 | 用途 |
| --- | --- | --- |
| 面板域名 | `console.<根域名>` | 玩家与普通用户使用的面板 |
| 管理控制台域名 | `op.console.<根域名>` | 所有者和管理员使用的管理控制台 |

根域名默认为 `<主机 IP>.nip.io`，无需配置 DNS 即可解析到主机。两个域名保存在 `/etc/felis/felis.host.toml` 的 `[auth]` 中（`panel_hostname`、`admin_hostname`）。面板和 API 在主机的 HTTPS NodePort 上提供服务，默认端口为 30443（`FELIS_PANEL_NODEPORT`）。

管理控制台域名须是面板域名下的域名，例如面板域名为 `play.example.com` 时，管理控制台域名可以是 `op.play.example.com`。Passkey 注册在面板域名上，浏览器只允许在该域名及其下级域名上注册和使用；`play.example.com` 与 `admin.example.com` 这样互不从属的组合会使管理控制台无法注册 Passkey。`felis setup`、面板和 API 都拒绝这样的组合。

管理控制台按请求的主机名识别。裸 IP 地址仅在根域名内含该地址（例如 `<IP>.nip.io` 或 `<IP>.sslip.io`）或 `admin_hostname` 设为该 IP 时才算作管理控制台；其他地址（包括通过 SSH 隧道访问的 `127.0.0.1`）一律按玩家面板处理，管理功能返回 403。Passkey 与面板域名绑定，通过 IP 地址访问时无法使用 Passkey。

Felis 支持三种访问方式：

| 访问方式 | TLS | Felis 所做的修改 | 访客地址来源 |
| --- | --- | --- | --- |
| 直接访问 | 面板的自签证书，浏览器首次访问时警告 | 记录两个域名并重启 felis-api | TCP 连接的对端地址 |
| 自有反向代理 | 由 Caddy、nginx、Traefik 等反向代理终止 | 记录两个域名，将 `client_ip_header` 设为 `X-Forwarded-For`，并重启 felis-api | `X-Forwarded-For` 中从右往左第一个不属于受信任代理的地址 |
| Cloudflare Tunnel | 由 Cloudflare 边缘终止 | 在面板中设置时，在集群中部署隧道连接器 `felis-cloudflared`，连接器就绪后关闭面板端口；通过 `felis setup` 设置时，另外创建隧道、域名路由和管理控制台的 Access 应用，连接器以主机服务 `cloudflared-felis.service` 运行，详见 [Cloudflare Tunnel 与 Access](#cloudflare) | `CF-Connecting-IP` |

访客地址用于登录接口的按客户端限流。安装时，`felis setup` 的访问方式步骤（「How should people reach the panel?」）选择其中一种；按 Esc 跳过即为直接访问。之后可在面板或 `felis setup` 中随时更改。

::: info 说明
直接访问和自有反向代理仅以所有者的登录（Passkey 或邮件验证码）保护管理控制台。Cloudflare Access 可在此之前再增加一层身份检查：`felis setup` 会为管理控制台创建 Access 应用；在面板中设置 Cloudflare Tunnel 时，Felis 只建立隧道，Access 应用须在 Cloudflare 中自行添加，见[为管理控制台添加 Access](#cloudflare-access)。无论使用哪种方式，felis-api 都要求自己的登录会话，账号和角色始终以 Felis 数据库为准。
:::

### 面板链接 {#panel-links}

Felis 发给玩家和服务器所有者的面板链接随访问方式变化：

- 直接访问时，面板只在 NodePort 上提供服务，链接带有该端口，例如 `https://console.<根域名>:30443`。
- 自有反向代理和 Cloudflare Tunnel 在 443 端口提供服务，链接不带端口，例如 `https://console.<根域名>`。

这一规则适用于登录空间的登录书与聊天提示、游戏中 `/link` 给出的链接、服务器通知邮件，以及代理的 `/felis web` 和 `/felis migrate`。更改访问方式后，felis-api 重启时采用新的规则。代理每次执行 `/felis web` 或 `/felis migrate` 时向 felis-api 读取面板地址，因此无论代理是否运行在 Felis 主机上，都无须重启或另行配置。felis-api 不可达时，代理改用 `felis-link.properties` 中的 `panel-hostname`、`admin-hostname` 与 `panel-port`；安装器为主机上的代理维护 `panel-port`。

### 在面板中更改访问方式 {#change-access-method}

1. 打开「平台设置 → 访问与安全」，找到「访问方式与域名」卡片。
2. 在「访问方式」中选择「直接访问」「自有反向代理」或「Cloudflare Tunnel」。
3. 填写「面板域名」和「管理控制台域名」。管理控制台域名不在面板域名之下时，字段下方说明原因，「应用访问方式」不可用。
4. 选择 Cloudflare Tunnel 时，先按[在面板中接入隧道](#cloudflare-panel)在 Cloudflare 中创建隧道，再填写：
   - 「Cloudflare Tunnel Token」：隧道的连接令牌。每次应用 Cloudflare Tunnel 访问方式都须重新填写。
   - 「Access 应用 AUD 标签」与「Access 团队域名」：可选，两项同时填写或同时留空，见[为管理控制台添加 Access](#cloudflare-access)。
5. 选择「应用访问方式」，确认对话框，并完成身份验证。

::: warning 注意
更改访问方式会重启面板，访问地址可能随之变化。Passkey 与面板域名绑定，更改域名后用户需用邮件验证码登录并重新注册 Passkey。从 Cloudflare Tunnel 切换到直接访问或自有反向代理时，Felis 删除集群中的隧道连接器及其令牌，停止并删除 `felis setup` 安装的主机连接器 `cloudflared-felis.service`，并重新开放面板端口。
:::

### 自有反向代理 {#reverse-proxy}

选择自有反向代理后，Felis 只记录域名，反向代理由运维人员自行配置：

- 上游地址为 `https://127.0.0.1:30443`。该端口使用自签证书，反向代理须跳过上游 TLS 校验。
- 转发原始的 `Host` 请求头，Felis 据此区分面板与管理控制台。
- 反向代理须将访客地址追加到 `X-Forwarded-For`；Caddy、nginx 和 Traefik 默认如此。
- 本机与集群节点始终视为受信任代理。反向代理位于其他机器或 CDN 之后时，在「访问方式与域名」卡片的「额外信任的代理地址」中填写其出口地址或 CIDR 网段，每行一项或以逗号分隔。未填写时，所有访客都显示为代理的地址，登录限流会同时作用于所有访客。
- 用防火墙限制面板端口，只允许反向代理访问。否则直接访问端口的客户端可以伪造 `X-Forwarded-For` 中的地址。

Caddy 配置示例（管理控制台域名与面板域名各一段）：

```text
op.console.example.com {
    reverse_proxy https://127.0.0.1:30443 {
        transport http { tls_insecure_skip_verify }
        header_up Host {host}
    }
}

console.example.com {
    reverse_proxy https://127.0.0.1:30443 {
        transport http { tls_insecure_skip_verify }
        header_up Host {host}
    }
}
```

### Cloudflare Tunnel 与 Access {#cloudflare}

Cloudflare Tunnel 方式由连接器主动连接 Cloudflare，不需要对公网开放面板端口。所有请求都经由连接器到达，因此 felis-api 信任 `CF-Connecting-IP` 中的访客地址，并仍要求自己的登录。两种设置途径的范围不同：

| 设置途径 | 隧道与域名路由 | 管理控制台的 Access 应用 | 连接器 |
| --- | --- | --- | --- |
| 面板（「访问方式与域名」卡片、首次设置向导） | 运维人员在 Cloudflare 中创建 | 运维人员在 Cloudflare 中创建 | 集群中的 `felis-cloudflared` |
| `felis setup` | Felis 创建 | Felis 创建，只放行「Admit」中填写的邮箱或邮箱域名 | 主机服务 `cloudflared-felis.service` |

#### 在面板中接入隧道 {#cloudflare-panel}

1. 在 Cloudflare Zero Trust → Networks → Tunnels 中创建远程管理的隧道。
2. 为面板域名和管理控制台域名各添加一条 Public Hostname，服务地址填 `https://felis-api.felis.svc.cluster.local:443`，并在 TLS 设置中开启 No TLS Verify。
3. 复制隧道的 Tunnel Token，在「访问方式与域名」卡片中填写并应用。

Felis 将令牌存入集群 Secret `felis-cloudflared`，在集群中部署连接器 `felis-cloudflared`，等待其连接 Cloudflare（最长 120 秒），随后将 felis-api 的 Service 改为仅集群内可访问，关闭面板端口。连接器未能就绪时，任务以 `felis-cloudflared did not become ready (NodePort kept open to prevent lockout)` 失败，面板端口保持开放。

隧道失效、无法通过域名打开面板时，在主机上执行 `sudo felis setup`，在访问方式中选择「Local only」：Felis 删除集群中的连接器并重新开放面板端口。

#### 为管理控制台添加 Access {#cloudflare-access}

在面板中设置 Cloudflare Tunnel 时，Felis 只建立隧道，不创建 Access 应用。此时能打开管理控制台域名的人都能看到管理控制台登录页，「访问方式与域名」卡片显示「管理控制台未校验 Cloudflare Access」。建议在 Cloudflare 中为管理控制台域名添加 Access 应用，使请求在到达 Felis 之前先通过身份检查：

1. 在 Cloudflare Zero Trust → Access → Applications 中添加 Self-hosted 应用，应用域名填写管理控制台域名。
2. 为该应用添加 Allow 策略，只放行管理员的邮箱地址或邮箱域名。
3. 在应用概览页复制 AUD 标签，连同团队域名（形如 `your-team.cloudflareaccess.com`）填入「Access 应用 AUD 标签」与「Access 团队域名」，再填写 Tunnel Token 并重新应用访问方式。

填写这两项后，felis-api 还会校验管理控制台请求携带的 Access 令牌，拒绝未经该 Access 应用放行的请求。应用前须确认该 Access 应用已覆盖管理控制台域名，否则管理员无法进入管理控制台。两项均留空时，Access 只在 Cloudflare 边缘执行。

#### 使用 `felis setup` {#cloudflare-setup}

- `felis setup` 在主机上登录 Cloudflare，创建名为 `felis` 的隧道，为两个域名配置路由，为管理控制台创建 Access 应用，写入 `/etc/felis/cloudflared.yml` 并安装 `cloudflared-felis.service`。
- 连接器确认工作后，Felis 在 nftables 表 `felis_edge` 中将面板端口限制为仅回环地址可访问。连接器未确认工作时不会关闭端口，任务报告 `edge origin NOT fenced: ...`，面板端口保持可访问；隧道恢复后重新应用即可。
- 失败后重试是安全的：重试会复用已创建的隧道、DNS 记录和 Access 应用，不会重复创建。

检查端口限制，以及在隧道失效时从主机重新开放面板端口：

```bash
sudo nft list table inet felis_edge     # 查看限制规则
sudo nft delete table inet felis_edge   # 重新开放面板端口
```

隧道、DNS 记录和 Access 应用保存在 Cloudflare 账户中，卸载 Felis 后仍然存在，清理方法见[清理 Cloudflare 资源](/operations/uninstall#cloudflare-cleanup)。

## 面板 TLS 证书 {#tls}

安装器在首次安装时生成自签证书 `/etc/felis/panel-tls.crt` 和私钥 `/etc/felis/panel-tls.key`：RSA 2048 位，有效期 825 天，包含管理控制台域名、面板域名、`localhost`、`127.0.0.1` 和主机 IP。每次运行安装器都会将这对文件应用为 Secret `felis-api-tls`，由 felis-api 在启动时加载。文件已存在时，安装器不会重新生成。

- 使用自有反向代理或 Cloudflare Tunnel 时，公网 TLS 由反向代理或 Cloudflare 终止，自签证书只用于其与 felis-api 之间的连接。
- `felis domain set` 会为新域名重新签发安装器的自签证书，并保留旧证书；其他颁发者签发的证书保持不变，见[更换根域名](#change-domain)。
- k3s 自身的证书与面板证书无关，其续期见 [k3s 证书](/operations/troubleshooting#k3s-certificates)。

改用自有证书，或在自签证书到期前重新生成：

1. 将 PEM 格式的证书和私钥写入 `/etc/felis/panel-tls.crt` 和 `/etc/felis/panel-tls.key`（私钥权限 0600）。删除这两个文件则由安装器重新生成自签证书。
2. 重新运行安装器，使其更新 Secret `felis-api-tls`。
3. 重启 felis-api，使其加载新证书：

   ```bash
   sudo k3s kubectl -n felis rollout restart deployment/felis-api
   ```

::: warning 注意
重启 felis-api 时面板和登录短暂不可用，游戏中的玩家不受影响。
:::

## 更换根域名 {#change-domain}

根域名写入多个位置：主机与 Pod 的配置文件、面板证书、两个命名空间中的 Secret `felis-config`、Secret `felis-api-tls`、游戏代理的 `felis-link.properties`、登录空间 MinecraftServer 的环境变量（`FELIS_ROOT_DOMAIN`、`FELIS_PANEL_HOSTNAME`），以及 Cloudflare 隧道和 DNS。`felis domain set` 依次更新主机上的各个位置，再重启读取它们的组件；`felis domain check` 逐项报告每个位置的状态。安装器保留已安装的域名，以不同的 `FELIS_ROOT_DOMAIN` 重新运行时会停止并提示使用此命令。

前提条件：

- `<根域名>`、`console.<根域名>`、`op.console.<根域名>` 和 `*.<根域名>` 的 DNS 记录已指向本主机。通配符不覆盖三级域名 `op.console.<根域名>`，须为它单独建立记录。
- 已配置邮件中继，以便用户在 Passkey 失效后用邮件验证码登录，见[邮件中继](/operations/monitoring#mail-relay)。

操作步骤：

1. 查看计划。命令列出每个位置、更新后的值和影响，不做修改：

   ```bash
   sudo felis domain set new.example.net
   ```

2. 执行更换：

   ```bash
   sudo felis domain set -yes new.example.net
   ```

3. 检查结果。仍有位置落后时退出码为 1：

   ```bash
   sudo felis domain check
   ```

面板中的对应操作位于「平台设置 → 访问与安全」→「访问方式与域名」→「根域名」：「检查当前域名」和「更换域名」。

::: warning 注意
更换根域名会重启游戏代理，断开所有在线玩家；服务器地址改为 `<名称>.<新根域名>`，旧地址不再路由。会话 Cookie 属于旧域名，所有用户须重新登录；面板域名变化时，为旧域名注册的 Passkey 失效，计划会列出受影响的 Passkey 数量。
:::

`felis domain set` 保留以下内容：

- `[auth]` 中手动设置的面板域名和管理控制台域名（即不是 `console.<根域名>`、`op.console.<根域名>` 的值）。需要随之迁移时，先手动修改 `/etc/felis/felis.host.toml`，再运行 `set`。
- 其他 `[auth]` 键（`access_jwt_aud`、`client_ip_header`）以及两个配置文件中的其他所有行。文件无法逐行修改时（多行值、带引号或点号的键），命令拒绝执行并指出需要修复的内容。
- 运维人员自备的证书。安装器的自签证书会为新域名重新签发，旧证书和私钥保存为 `*.pre-domain-<时间>`；其他颁发者的证书若不覆盖新域名，命令在任何修改前停止，换成覆盖新域名的证书后再运行。

需要另行处理的内容：

- **Cloudflare**：隧道路由和 Access 应用仍使用旧域名。更换后重新运行 `sudo felis setup` 的 Cloudflare 步骤，或在面板中重新应用 Cloudflare Tunnel 访问方式；`felis domain check` 会将隧道的域名与新域名比对。
- **其他主机上的游戏代理**：远程的 `felis-link.properties` 不在本机处理范围内，`set` 会打印需要写入的三个键。
- **游戏代理指纹**：更换后首次重新运行安装器时，代理会再重启一次。

`set` 可以安全地重复执行：再次运行只修改仍然落后的位置，中断后重新运行也是如此。若游戏代理的启动时间早于 `felis-link.properties` 的最近修改时间，`check` 会将代理报告为落后；执行 `sudo systemctl restart felis-velocity` 可清除该提示。

## 轮换凭据 {#rotate-credentials}

`felis rotate-token` 替换一项由安装器生成的凭据，并重启使用它的组件。在怀疑凭据泄露，或具备主机权限的人员离开时轮换。

```bash
sudo felis rotate-token velocity        # 只打印将写入的内容和中断影响
sudo felis rotate-token -yes velocity   # 执行轮换
```

每次轮换都先将新值写入 `/etc/felis/secrets.env`。之后的步骤失败时，重新运行安装器即可将新值同步到所有位置。旧值在 felis-api（或镜像仓库）重启后失效，仍使用旧值的调用方会被拒绝，直到获得新值。

| 类型 | 面板名称 | 替换的内容 | 中断影响 |
| --- | --- | --- | --- |
| `ops` | 运维令牌 | `felis backup-now` 使用的令牌，Secret `felis-ops-token` | felis-api 重启 |
| `velocity` | 代理令牌 | 游戏代理的令牌：Secret `felis-service-token` 和主机代理 `felis-link.properties` 中的 `service-token` | felis-api 重启，面板、登录和代理的请求暂停数秒；代理重新读取文件，玩家保持连接 |
| `limbo` | 登录空间令牌 | 登录空间的令牌 `felis-limbo-token` 及其在 `minecraft` 命名空间中的副本 | felis-api 重启，随后登录空间重启，其中的玩家被断开 |
| `build` | 构建令牌 | 构建任务的令牌 `felis-build-token` 及其在构建命名空间中的副本 | felis-api 重启；此时正在获取构建上下文的构建失败，可重新发起 |
| `registry` | 镜像仓库凭据 | 镜像仓库的 platform、build 和 prune 写入令牌：Secret `felis-registry-auth` 和构建任务的 `felis-registry-push` | 镜像仓库重启（此时的推送失败，拉取会重试），随后 felis-api 重启 |
| `forwarding` | 转发密钥 | Velocity 转发密钥：`/opt/felis/velocity/forwarding.secret` 和两个命名空间中的 Secret `felis-forwarding-secret` | 所有运行中的服务器保存世界并重启，游戏代理重启，所有在线玩家被断开 |
| `db` | 数据库密码 | 数据库角色的密码：felis-postgres 中的角色、`felis.host.toml` 和 `felis.pod.toml` 中的 `[database] url`，以及两个命名空间中的 Secret `felis-config` | felis-api 重启；此时连接数据库的备份、恢复或文件任务失败，可重新执行 |

面板中的对应操作位于「平台设置 → 访问与安全」→「凭据轮换」：在要替换的凭据旁选择「轮换」，确认中断影响并完成身份验证。

::: warning 注意
轮换 `forwarding` 会重启所有运行中的服务器和游戏代理，断开所有在线玩家。在玩家较少时执行。
:::

各类型的补充说明：

- **velocity**：轮换等待代理日志 `Felis: service-token reloaded from … (fingerprint <12 hex digits>)`。felis-api 重启后 60 秒内未出现该日志时（较早版本的插件），代理被重启，所有在线玩家断开。文件保留原修改时间，因此 `felis domain check` 不会将代理报告为落后。其他主机上的代理不受处理：将其 `felis-link.properties` 中的 `service-token` 设为 Secret `felis/felis-service-token` 中的值，数秒内生效。
- **forwarding**：世界正被备份、恢复或文件修改占用的服务器保持运行，并在计划和输出中列出；在其重启前玩家无法加入，相关操作完成后从面板停止并重新启动它。下次运行安装器时代理会再重启一次。其他主机上的代理须将 Secret `felis/felis-forwarding-secret` 中的值写入其转发密钥文件并重启。
- **db**：新密码以 SCRAM-SHA-256 校验值传给 PostgreSQL，不会以明文出现在失败语句的日志中。只有用新密码连接成功后才更新配置副本；连接失败时命令停止并说明原因，重新运行安装器可按 `secrets.env` 统一角色和所有副本。安装器未托管的外部数据库（未设置 `[database] deployment`）会被拒绝：在数据库所在处修改密码，再更新各副本的 `[database] url`。`felis.pod.toml` 必须是独立文件，因为 Pod 通过不同的地址访问数据库。

## 应急访问 {#break-glass}

`sudo felis break-glass` 打开一个仅限 root 的全屏控制台，直接操作数据库，不依赖面板和 Web 登录。它用于所有者无法登录时的本地恢复，仅在紧急情况下使用。

控制台提供以下操作：

- 「Provision or reset the Owner account」：创建或重置所有者账号，并开启本地会话登录。
- 「Add an Operator account」：新增一个管理员账号。
- 「Halt a running server」：停止一台运行中的服务器。
- 「Back up a world now (Sync)」：立即备份一个世界。

尚无工作人员账号时，控制台直接引导创建首位所有者。已有工作人员账号时，控制台先询问由哪位管理员或所有者执行，并通过与登录验证码相同的中继（数据库可访问时使用面板中保存的中继，否则使用 `felis.toml` 的 `[smtp]`）向其已验证邮箱发送 6 位验证码。验证码 10 分钟内有效，输错 5 次作废；k3s 停止时也能发送，且不计入 API 的邮件额度。邮件注明发起请求的主机和系统用户。

只有输入正确的验证码，本次操作才以 `recovery` 记入该账号名下。其他情况（账号不存在、没有已验证邮箱、没有可用中继、发信失败、验证码过期或输错 5 次，或在验证码提示处主动跳过）都须输入 `OVERRIDE` 才能继续，审计记录会注明原因。在任一界面按 Esc 会重新开始并发送新的验证码。

创建或重置所有者后，控制台退出时打印一次性设置链接，在浏览器中打开即可验证邮箱并注册 Passkey，随后打印管理控制台地址。

审计记录为 `break_glass.recovery`、`break_glass.root_override` 或 `break_glass.operator_create`（新增管理员），来源为 `break-glass`。只有经验证码证明的操作 `verified` 为 true，并带有 `verified_by: email_otp` 和 `code_sent_to`；`OVERRIDE` 的记录带有 `otp_skipped`（`unknown_admin`、`no_verified_email`、`no_relay`、`send_failed`、`code_expired`、`code_rejected`、`operator_skipped`），失败时另有 `otp_skip_detail`。root 可以事后修改这些记录，因此它们只用于归属，不构成证明。查询最近的应急操作：

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c "
  SELECT created_at, action, actor, payload->>'verified' AS verified,
         payload->>'otp_skipped' AS skipped, payload->>'otp_skip_detail' AS detail
  FROM audit_logs WHERE source = 'break-glass' ORDER BY created_at DESC LIMIT 20;"
```

登录失败、验证码锁定等其他登录问题见[登录问题](/operations/troubleshooting#sign-in-problems)。
