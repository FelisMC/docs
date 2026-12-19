---
title: 访问与域名
description: 面板的访问方式、面板 TLS 证书、更换根域名和应急访问。
---

# 访问与域名 {#access}

本页面向运维人员，说明用户如何访问 Felis 面板、如何在直接访问、自有反向代理和 Cloudflare Tunnel 之间切换、面板使用的 TLS 证书、如何更换根域名，以及在没有所有者能够登录时如何恢复访问。

## 访问方式 {#access-methods}

面板以两个域名提供服务，二者都由根域名派生：

| 域名 | 默认值 | 用途 |
| --- | --- | --- |
| 面板域名 | `console.<根域名>` | 玩家与普通用户使用的面板 |
| 管理控制台域名 | `op.console.<根域名>` | 所有者和管理员使用的管理控制台 |

两个域名保存在 Secret `felis-config` 的 `[auth]` 中（`panel_hostname`、`admin_hostname`），见[felis.toml](/reference/configuration#felis-toml)。面板和 API 在主机的 HTTPS NodePort 上提供服务，默认端口为 30443（Helm 参数 `access.panelNodePort`）。

尚未设置根域名时，面板与管理控制台共用主机地址 `https://<主机地址>:30443`：以 IP 地址或 `localhost` 访问即进入管理控制台。根域名在网页初始化的「访问方式」步骤或面板中设置，见[更换根域名](#change-domain)。

管理控制台域名须是面板域名下的域名，例如面板域名为 `play.example.com` 时，管理控制台域名可以是 `op.play.example.com`。Passkey 注册在面板域名上，浏览器只允许在该域名及其下级域名上注册和使用；`play.example.com` 与 `admin.example.com` 这样互不从属的组合会使管理控制台无法注册 Passkey，面板与 API 都拒绝这样的组合。

设置根域名后，管理控制台按请求的主机名识别。裸 IP 地址仅在根域名内含该地址（例如 `<IP>.nip.io` 或 `<IP>.sslip.io`）或 `admin_hostname` 设为该 IP 时才算作管理控制台；其他地址一律按玩家面板处理，管理功能返回 403。Passkey 与面板域名绑定，通过 IP 地址访问时无法使用 Passkey。

Felis 支持三种访问方式：

| 访问方式 | TLS | Felis 所做的修改 | 访客地址来源 |
| --- | --- | --- | --- |
| 直接访问 | 面板的自签证书，浏览器首次访问时警告 | 记录两个域名并重启 felis-api | TCP 连接的对端地址 |
| 自有反向代理 | 由 Caddy、nginx、Traefik 等反向代理终止 | 记录两个域名，将 `client_ip_header` 设为 `X-Forwarded-For`，并重启 felis-api | `X-Forwarded-For` 中从右往左第一个不属于受信任代理的地址 |
| Cloudflare Tunnel | 由 Cloudflare 边缘终止 | 在集群中部署隧道连接器 `felis-cloudflared`，将 felis-api 改为仅集群内可访问，关闭面板端口，详见 [Cloudflare Tunnel 与 Access](#cloudflare) | `CF-Connecting-IP` |

访客地址用于登录接口的按客户端限流。访问方式在网页初始化时选择，之后可在面板中随时更改。

::: info 说明
直接访问和自有反向代理仅以所有者的登录（Passkey 或邮件验证码）保护管理控制台。Cloudflare Access 可在此之前再增加一层身份检查，Access 应用须在 Cloudflare 中自行添加，见[为管理控制台添加 Access](#cloudflare-access)。无论使用哪种方式，felis-api 都要求自己的登录会话，账号和角色始终以 Felis 数据库为准。
:::

### 面板链接 {#panel-links}

Felis 发给玩家和服务器所有者的面板链接随访问方式变化：

- 直接访问时，面板只在 NodePort 上提供服务，链接带有该端口，例如 `https://console.<根域名>:30443`。
- 自有反向代理和 Cloudflare Tunnel 在 443 端口提供服务，链接不带端口，例如 `https://console.<根域名>`。

这一规则适用于登录空间的登录书与聊天提示、游戏中 `/link` 给出的链接、服务器通知邮件，以及代理的 `/felis web` 和 `/felis migrate`。更改访问方式后，felis-api 重启时采用新的规则。代理每次执行 `/felis web` 或 `/felis migrate` 时向 felis-api 读取面板地址，无须重启。

### 在面板中更改访问方式 {#change-access-method}

1. 打开「平台设置 → 访问与安全」，找到「访问方式与域名」卡片。
2. 在「访问方式」中选择「直接访问」「自有反向代理」或「Cloudflare Tunnel」。
3. 填写「面板域名」和「管理控制台域名」。管理控制台域名不在面板域名之下时，字段下方说明原因，「应用访问方式」不可用。
4. 选择 Cloudflare Tunnel 时，先按[在面板中接入隧道](#cloudflare-panel)在 Cloudflare 中创建隧道，再填写：
   - 「Cloudflare Tunnel Token」：隧道的连接令牌。每次应用 Cloudflare Tunnel 访问方式都须重新填写。
   - 「Access 应用 AUD 标签」与「Access 团队域名」：可选，两项同时填写或同时留空，见[为管理控制台添加 Access](#cloudflare-access)。
5. 选择「应用访问方式」，并确认对话框。

::: warning 注意
更改访问方式会重启面板，访问地址可能随之变化。Passkey 与面板域名绑定，更改域名后用户需用邮件验证码登录并重新注册 Passkey。从 Cloudflare Tunnel 切换到直接访问或自有反向代理时，Felis 删除集群中的隧道连接器，并重新开放面板端口。
:::

所选的访问方式保存在集群中。重新运行安装命令或升级时，chart 保留 felis-api 当前的访问方式。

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

Cloudflare Tunnel 方式由集群中的连接器 `felis-cloudflared` 主动连接 Cloudflare，不需要对公网开放面板端口。所有请求都经由连接器到达，因此 felis-api 信任 `CF-Connecting-IP` 中的访客地址，并仍要求自己的登录。隧道、域名路由与管理控制台的 Access 应用均由运维人员在 Cloudflare 中创建。

#### 在面板中接入隧道 {#cloudflare-panel}

1. 在 Cloudflare Zero Trust → Networks → Tunnels 中创建远程管理的隧道。
2. 为面板域名和管理控制台域名各添加一条 Public Hostname，服务地址填 `https://felis-api.felis.svc.cluster.local:443`，并在 TLS 设置中开启 No TLS Verify。
3. 复制隧道的 Tunnel Token，在「访问方式与域名」卡片中填写并应用。

Felis 将令牌存入 Secret `felis-cloudflared`，在集群中部署连接器 `felis-cloudflared`，并等待连接器连上 Cloudflare，最长 2 分钟。连接器就绪后，Felis 将 felis-api 的 Service 改为仅集群内可访问，关闭面板端口。连接器在 2 分钟内未连上时任务失败，访问方式保持原样，日志提示检查 Tunnel Token 以及集群到 Cloudflare 7844 端口的连通性。更换 Tunnel Token 后，连接器以新令牌重新启动。

::: warning 注意
应用后面板只能经隧道访问。应用前确认两条 Public Hostname 均已配置，且服务地址与 TLS 设置正确。
:::

#### 为管理控制台添加 Access {#cloudflare-access}

Felis 只建立隧道，不创建 Access 应用。此时能打开管理控制台域名的人都能看到管理控制台登录页，「访问方式与域名」卡片显示「管理控制台未校验 Cloudflare Access」。建议在 Cloudflare 中为管理控制台域名添加 Access 应用，使请求在到达 Felis 之前先通过身份检查：

1. 在 Cloudflare Zero Trust → Access → Applications 中添加 Self-hosted 应用，应用域名填写管理控制台域名。
2. 为该应用添加 Allow 策略，只放行管理员的邮箱地址或邮箱域名。
3. 在应用概览页复制 AUD 标签，连同团队域名（形如 `your-team.cloudflareaccess.com`）填入「Access 应用 AUD 标签」与「Access 团队域名」，再填写 Tunnel Token 并重新应用访问方式。

填写这两项后，felis-api 还会校验管理控制台请求携带的 Access 令牌，拒绝未经该 Access 应用放行的请求。应用前须确认该 Access 应用已覆盖管理控制台域名，否则管理员无法进入管理控制台。两项均留空时，Access 只在 Cloudflare 边缘执行。

隧道、DNS 记录和 Access 应用保存在 Cloudflare 账户中，卸载 Felis 后仍然存在，清理方法见[清理 Cloudflare 资源](/operations/uninstall#cloudflare-cleanup)。

## 面板 TLS 证书 {#tls}

chart 在首次安装时生成自签证书，保存在 Secret `felis-api-tls` 中，由 felis-api 在启动时加载。证书有效期 10 年，包含 felis-api 的集群内域名，以及安装时已知的面板域名与管理控制台域名。升级与重新运行安装命令时，chart 保留已有的 Secret，不会重新签发。

- 使用自有反向代理或 Cloudflare Tunnel 时，公网 TLS 由反向代理或 Cloudflare 终止，自签证书只用于其与 felis-api 之间的连接。
- 更换根域名或更改访问方式中的域名后，若 chart 生成的证书不覆盖新的面板域名与管理控制台域名，Felis 为新域名重新签发同类自签证书，felis-api 重启后加载。自有证书保持原样，任务日志提示换用覆盖新域名的证书。
- k3s 自身的证书与面板证书无关，其续期见 [k3s 证书](/operations/troubleshooting#k3s-certificates)。

改用自有证书：

1. 用 PEM 格式的证书与私钥替换 Secret `felis-api-tls`：

   ```bash
   sudo k3s kubectl -n felis create secret tls felis-api-tls \
     --cert=panel.crt --key=panel.key --dry-run=client -o yaml \
     | sudo k3s kubectl apply -f -
   ```

2. 重启 felis-api，使其加载新证书：

   ```bash
   sudo k3s kubectl -n felis rollout restart deployment/felis-api
   ```

删除该 Secret 后重新运行安装命令，chart 会重新生成自签证书。

::: warning 注意
重启 felis-api 时面板和登录短暂不可用，游戏中的玩家不受影响。
:::

## 更换根域名 {#change-domain}

根域名在面板的「平台设置 → 访问与安全」→「访问方式与域名」→「根域名」中设置与更换。

前提条件：

- `<根域名>`、`console.<根域名>`、`op.console.<根域名>` 和 `*.<根域名>` 的 DNS 记录已指向本主机。通配符不覆盖三级域名 `op.console.<根域名>`，须为它单独建立记录。
- 已配置邮件中继，以便用户在 Passkey 失效后用邮件验证码登录，见[邮件中继](/operations/monitoring#mail-relay)。

操作步骤：

1. 选择「更换域名」，填写新的根域名，并确认对话框。
2. Felis 更新两个命名空间中的 Secret `felis-config` 并重启 felis-api。felis-api 重新启动后，将新域名同步给游戏代理与登录空间，并重启游戏代理。
3. 选择「检查当前域名」。检查逐项报告配置 Secret、运行中的 felis-api、登录空间、游戏代理与 DNS 是否已使用新域名；仍有项目落后时任务失败，日志中的每一行 `FAIL` 说明落后的原因。

::: warning 注意
更换根域名会重启游戏代理，断开所有在线玩家；服务器地址改为 `<名称>.<新根域名>`，旧地址不再路由。会话 Cookie 属于旧域名，所有用户须重新登录；面板域名变化时，为旧域名注册的 Passkey 失效。
:::

面板域名与管理控制台域名为默认值（`console.<根域名>`、`op.console.<根域名>`）时随根域名一同更换；手动设置的其他值保持不变。

更换后另需处理：

- **Cloudflare**：隧道路由和 Access 应用仍使用旧域名。在 Cloudflare 中更新 Public Hostname 与 Access 应用，然后在面板中重新应用 Cloudflare Tunnel 访问方式。
- **面板证书**：chart 生成的自签证书随域名一同重新签发。使用自有证书时，按[面板 TLS 证书](#tls)换用覆盖新域名的证书。

## 应急访问 {#break-glass}

`sudo felis break-glass` 在 felis-api 中打开一个全屏控制台，直接操作数据库，不依赖面板和 Web 登录。它用于所有者无法登录时的本地恢复，仅在紧急情况下使用。控制台运行在 felis-api 容器内，因此要求 felis-api 与 PostgreSQL 正在运行。

控制台提供以下操作：

- 「Provision or reset the Owner account」：创建或重置所有者账号，并开启本地会话登录。
- 「Add an Operator account」：新增一个管理员账号。
- 「Halt a running server」：停止一台运行中的服务器。
- 「Back up a world now (Sync)」：立即备份一个世界。

尚无工作人员账号时，控制台直接引导创建首位所有者。已有工作人员账号时，控制台先询问由哪位管理员或所有者执行，并通过与登录验证码相同的中继（数据库可访问时使用面板中保存的中继，否则使用 `felis.toml` 的 `[smtp]`）向其已验证邮箱发送 6 位验证码。验证码 10 分钟内有效，输错 5 次作废，且不计入 API 的邮件额度。邮件注明发起请求的主机和系统用户。

只有输入正确的验证码，本次操作才以 `recovery` 记入该账号名下。其他情况（账号不存在、没有已验证邮箱、没有可用中继、发信失败、验证码过期或输错 5 次，或在验证码提示处主动跳过）都须输入 `OVERRIDE` 才能继续，审计记录会注明原因。在任一界面按 Esc 会重新开始并发送新的验证码。

创建或重置所有者后，控制台退出时打印一次性登录链接（未设置域名时使用本机 IP 地址），随后打印管理控制台地址。在浏览器中打开该链接即以所有者身份登录，随后可添加 Passkey、身份验证器或邮箱。重置会清除所有者的密码并移除其身份验证器，已注册的 Passkey 保留；填写的邮箱与原邮箱不同时须重新验证。通过该链接登录后，所有者在新浏览器上因错误尝试过多而暂停的登录方式随即恢复。

审计记录为 `break_glass.recovery`、`break_glass.root_override` 或 `break_glass.operator_create`（新增管理员），来源为 `break-glass`。只有经验证码证明的操作 `verified` 为 true，并带有 `verified_by: email_otp` 和 `code_sent_to`；`OVERRIDE` 的记录带有 `otp_skipped`（`unknown_admin`、`no_verified_email`、`no_relay`、`send_failed`、`code_expired`、`code_rejected`、`operator_skipped`），失败时另有 `otp_skip_detail`。主机的 root 用户可以事后修改这些记录，因此它们只用于归属，不构成证明。查询最近的应急操作：

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c "
  SELECT created_at, action, actor, payload->>'verified' AS verified,
         payload->>'otp_skipped' AS skipped, payload->>'otp_skip_detail' AS detail
  FROM audit_logs WHERE source = 'break-glass' ORDER BY created_at DESC LIMIT 20;"
```

登录失败、验证码锁定等其他登录问题见[登录问题](/operations/troubleshooting#sign-in-problems)。
