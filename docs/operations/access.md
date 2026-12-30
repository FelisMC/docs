---
title: 域名与 HTTPS
description: 为面板与游戏服务器设置域名、取得浏览器信任的证书，以及更换域名前后的操作。
---

# 域名与 HTTPS {#access}

安装完成后，面板通过 `https://<公网 IP>:30443` 访问，使用自签名证书。设置**根域名**后，面板与每台游戏服务器拥有各自的域名；更改**访问方式**后，面板使用浏览器信任的证书。两者均在「平台设置 → 访问与安全 → 访问方式与域名」中设置。

## 选择访问方式 {#access-methods}

Felis 自身只提供自签名证书，不会向证书颁发机构申请证书。需要受信任的证书时，使用反向代理或 Cloudflare Tunnel：

| 访问方式 | 面板地址 | 证书 | 对公网放行 | 适用情况 |
| --- | --- | --- | --- | --- |
| 直接访问（默认） | `https://console.<根域名>:30443` | 自签名，浏览器显示警告 | 25565、30443 | 测试，或仅由少数人使用面板 |
| 自有反向代理 | `https://console.<根域名>` | 由反向代理申请，受信任 | 25565、80、443 | 拥有域名，推荐使用 Caddy |
| Cloudflare Tunnel | `https://console.<根域名>` | 由 Cloudflare 提供，受信任，域名范围见[Cloudflare 证书](#cloudflare-certificate) | 25565 | 域名由 Cloudflare 管理，或 80、443 端口无法使用 |

::: info 主机位于中国大陆时
使用中国大陆的云主机时，域名须先完成 ICP 备案，与使用的端口无关。未备案的域名可能被云服务商阻断，表现为 Caddy 无法取得证书、页面打不开或连接被重置。备案完成前暂不设置根域名，通过 `https://<公网 IP>:30443` 访问面板，玩家使用 IP 地址加入。

宽带运营商封锁 80 与 443 端口时，使用直接访问或 Cloudflare Tunnel。
:::

三种方式均不影响玩家加入游戏，游戏连接始终直接到达主机的 25565 端口。

使用自签名证书或 IP 地址访问面板时，浏览器不允许注册 Passkey，其他登录方式不受影响。

### 面板的两个地址 {#panel-hostnames}

| 名称 | 默认域名 | 使用者 |
| --- | --- | --- |
| 面板 | `console.<根域名>` | 服务器的所有者与协作者；社区托管模式下为全部用户。登录页显示为「团队运维控制台」（默认）或「玩家控制台」（社区托管模式）。 |
| 管理控制台 | `op.console.<根域名>`；接入 Cloudflare Tunnel 时为 `op-console.<根域名>` | 所有者与管理员。登录页显示为「运维控制台」。 |

当前使用的域名显示在「平台设置 → 访问与安全」的「管理控制台域名」中，可以自行修改，见[自定义域名的限制](#hostname-rules)。本文档中的 `op.console.<根域名>` 均指该域名。

管理功能只能在管理控制台中使用，在面板地址中打开时提示没有权限。尚未设置根域名时，两者共用 `https://<主机地址>:30443`。

## 设置或更换根域名 {#change-domain}

::: warning 更换后所有用户须重新登录
更换根域名会重启面板与游戏代理，断开所有在线玩家，并使原有 Passkey 失效。服务器地址改为 `<子域名>.<新根域名>`，旧地址不再可用。

平台有多台服务器且未启用正式大厅时，设置根域名后，使用 IP 地址或根域名加入的玩家须有默认服务器，否则会被拒绝。尚未指定默认服务器时，确认对话框中提供「默认目标（选填）」，默认选中这些玩家当前进入的服务器，见[默认服务器](/guide/player-entry#single-server)。
:::

### 更换前 {#before-change-domain}

1. **添加 DNS 记录。** 将 `<根域名>`、`*.<根域名>`、`console.<根域名>` 与 `op.console.<根域名>` 指向主机的公网 IP，见[域名](/guide/requirements#dns)。使用 Cloudflare 的 DNS 时，将记录设为「仅 DNS」。已接入 Cloudflare Tunnel 时，只需添加 `<根域名>` 与 `*.<根域名>` 两条记录；面板与管理控制台的域名在隧道中添加 Published application，已有同名的 DNS 记录时须先删除，见[接入隧道](#cloudflare-panel)。
2. **准备不依赖 Passkey 的登录方式。** 每位所有者与管理员在「账户 → 认证器与密码」中选择「设置认证器应用」并启用，所有者还应设置密码。
3. **验证该登录方式。** 在浏览器的无痕窗口中，使用「使用认证器（TOTP）登录」或「使用所有者密码登录」登录一次。

::: warning 使用邮箱验证码代替第 2 步的条件
更换域名后，所有者与管理员也可以使用邮箱验证码登录，前提是账户的邮箱已验证，且平台已配置[邮件服务](/guide/platform-settings#mail-relay)。仅有 Passkey 的账户会在更换后无法登录。

执行更换的账户在更换后没有可用的登录方式时，面板拒绝更换。其他管理员的登录方式不在检查范围内，须自行确认。
:::

### 更换 {#set-domain}

1. 打开「平台设置 → 访问与安全」，在「访问方式与域名」中找到根域名。
2. 填写新的根域名，选择「设置域名」或「更换域名」。
3. 对话框中显示「默认目标（选填）」时，选择使用 IP 地址或根域名加入的玩家所进入的服务器，或选择「不设置默认目标」，然后确认。
4. 等待任务完成，在新地址重新登录。

也可以在主机上执行：

```bash
sudo felis domain set -yes example.com
```

需要同时指定默认服务器时，在域名之前附加 `-default-server <服务器名>`。不附加 `-yes` 时，该命令只显示影响、新的面板与管理控制台地址，以及恢复旧域名的命令。命令行不检查域名能否解析，也不检查当前账户能否在新地址登录。

根域名设置后可以更换，不能清空。

### 更换后 {#after-change-domain}

1. 使用 TOTP、密码或邮箱验证码登录新的管理控制台。其地址默认为 `https://op.console.<根域名>:30443`，使用反向代理或 Cloudflare Tunnel 时不带端口。在「账户 → Passkey 注册管理」中重新注册 Passkey，并删除标为「注册于其他域名」的 Passkey。
2. 选择「检查当前域名」，处理日志中标为 `warn` 的项目。DNS 一行列出各域名解析到的地址，`<根域名>` 与 `*.<根域名>` 须指向主机的公网 IP。
3. 同步更新域名所在的其他位置：
   - **自有反向代理**：将站点名称改为新的面板域名与管理控制台域名，并取得新证书。
   - **Cloudflare**：更新两条 Published application 与 Access 应用，然后在面板中重新应用访问方式。
   - **自有证书**：换用覆盖新域名的证书，见[使用自有证书](#own-certificate)。
4. 将新的服务器地址告知玩家。

### 更换域名后无法登录 {#locked-out-after-change}

| 无法登录的账户 | 处理方法 |
| --- | --- |
| 邮箱已验证的任意账户 | 平台已配置邮件服务时，使用邮箱验证码登录 |
| 所有者 | 在主机上执行 `sudo felis break-glass` 重置登录方式，见[恢复所有者登录](/operations/owner-recovery) |
| 管理员 | 由所有者在「用户管理」中打开该用户，选择「生成链接」，或选择「解绑 Passkey」 |
| 普通用户 | 在游戏中执行 `/link` 取得绑定码 |

也可以执行 `sudo felis domain set -yes <旧根域名>` 恢复旧域名，旧 Passkey 随之恢复可用。

此前没有根域名，且采用直接访问方式时，执行以下命令，其中 `<IP>` 为打开面板所用的 IP 地址。管理功能随即可以重新通过 `https://<IP>:30443` 使用：

```bash
sudo felis domain set -yes <IP>.nip.io
```

## 没有域名时的地址 {#no-domain}

没有域名时，玩家通过 IP 地址只能进入同一台服务器：仅有一台服务器时进入该服务器，有多台时进入「玩家进入策略」指定的服务器，未指定时进入最早创建的一台，见[默认服务器](/guide/player-entry#single-server)。启用[正式大厅](/guide/player-entry#lobby)且未指定默认服务器时，进入大厅。需要让每台服务器拥有独立地址时，可以使用公共的 nip.io 服务：`<任意名称>.203.0.113.10.nip.io` 会自动解析到 `203.0.113.10`，无需注册或添加 DNS 记录。

1. 按[更换前](#before-change-domain)准备好登录方式。
2. 将根域名设置为 `<公网 IP>.nip.io`，例如 `203.0.113.10.nip.io`。也可以在主机上执行：

   ```bash
   sudo felis domain set -yes 203.0.113.10.nip.io
   ```

完成后，服务器地址为 `<子域名>.203.0.113.10.nip.io`，面板地址为 `https://console.203.0.113.10.nip.io:30443`。证书仍为自签名。

nip.io 由第三方运营，服务中断或主机更换 IP 后，上述地址不再可用。长期使用时建议注册自有域名。

## 使用反向代理取得证书 {#reverse-proxy}

以下步骤使用 Caddy，证书由 Caddy 自动申请与续期。

1. [设置根域名](#change-domain)，并确认 `console` 与 `op.console` 两个域名已解析到主机。
2. 在云服务商的安全组与主机防火墙中放行 80/tcp 与 443/tcp。主机防火墙的命令如下，未启用防火墙时无需执行：

   ::: code-group

   ```bash [firewalld（Rocky、CentOS、Fedora 等）]
   sudo firewall-cmd --permanent --add-service=http --add-service=https
   sudo firewall-cmd --reload
   ```

   ```bash [ufw（Ubuntu、Debian）]
   sudo ufw allow 80,443/tcp
   ```

   :::

3. 在主机上[安装 Caddy](https://caddyserver.com/docs/install)，将 `/etc/caddy/Caddyfile` 的内容设置为：

   ```text
   console.example.com, op.console.example.com {
       reverse_proxy https://127.0.0.1:30443 {
           transport http {
               tls_insecure_skip_verify
           }
           header_up Host {host}
       }
   }
   ```

4. 启动 Caddy 并加载配置：

   ```bash
   sudo systemctl enable --now caddy
   sudo systemctl reload caddy
   ```

   在浏览器中打开 `https://op.console.example.com`，确认没有证书警告。
5. 打开「平台设置 → 访问与安全」，将「访问方式」改为「自有反向代理」，选择「应用访问方式」并确认。
6. 在云服务商的安全组中关闭 30443/tcp，使面板只能通过反向代理访问。反向代理位于其他机器时，只对该机器的地址开放。主机位于家庭或办公网络时，在路由器中删除该端口的转发。k3s 直接转发该端口，主机上的 firewalld 与 ufw 规则对其不起作用。

使用 nginx 或 Traefik 时，须满足以下要求：

- 上游为 `https://127.0.0.1:30443`，并跳过上游证书校验；
- 原样转发 `Host` 请求头；
- 将访客地址追加到 `X-Forwarded-For`；
- 允许足够大的请求体。上传以分片进行，每片最大 32 MiB，nginx 须相应调高 `client_max_body_size`；
- 主机启用 SELinux（Rocky Linux、CentOS、Fedora 等的默认设置）并使用 nginx 时，执行 `sudo setsebool -P httpd_can_network_connect 1`，允许 nginx 连接上游。

本机与全部集群节点始终受信任，包括各节点 Pod 网段的前两个地址；之后加入的节点在约 1 分钟内生效。反向代理位于其他机器或 CDN 之后时，在「额外信任的代理地址」中填写其出口地址或 CIDR 网段。未填写时，所有访客显示为同一地址，登录限流会同时作用于所有访客。

## 使用 Cloudflare Tunnel {#cloudflare}

隧道连接器运行在集群中并主动连接 Cloudflare，面板无需对公网开放端口。

### 接入隧道 {#cloudflare-panel}

1. [设置根域名](#change-domain)。`<根域名>`、`*.<根域名>` 与 `op.console.<根域名>` 直接指向主机，并在 Cloudflare 中关闭代理（仅 DNS）。完成第 6 步之前，管理控制台仍使用 `op.console.<根域名>`。
2. 在 Cloudflare 控制台的 Networking → Tunnels 中创建隧道，并在其 Overview 标签页的 Tunnel token 中复制令牌。无需执行页面显示的安装命令。
3. 已有 `console.<根域名>` 的 DNS 记录时，先将其删除，否则 Cloudflare 拒绝保存。在隧道的 Routes 标签页中选择 Add route → Published application（旧称 Public Hostname），为 `console.<根域名>` 与 `op-console.<根域名>` 各添加一条。Service URL 填写 `https://felis-api.felis.svc.cluster.local:443`，并在 Additional application settings → TLS 中开启 Disable TLS certificate verification（旧称 No TLS Verify）。
4. 在浏览器中打开 `https://op-console.<根域名>`，确认没有证书错误。此时隧道尚未连接，Cloudflare 的错误页面属于正常现象。
5. 配置[不依赖 Passkey 的登录方式](#before-change-domain)。管理控制台域名由 `op.console.<根域名>` 改为 `op-console.<根域名>` 后，已注册的 Passkey 失效，须重新注册。
6. 打开「平台设置 → 访问与安全」，将「访问方式」改为「Cloudflare Tunnel」，「管理控制台域名」随之改为 `op-console.<根域名>`。填写「Cloudflare Tunnel Token」，选择「应用访问方式」并确认。

连接器须在 2 分钟内连上 Cloudflare。未连上时任务失败，访问方式保持原样，此时检查 Tunnel Token，以及主机能否访问 Cloudflare 的 7844 端口。连接成功后，Felis 关闭 30443 端口，面板只能通过隧道访问。

「Cloudflare Tunnel Token」可以粘贴整条安装命令，面板从中取出令牌。每次重新应用该访问方式时，都须重新填写令牌；更改失败后，其他填写的内容保留在表单中，令牌不会保留。

### Cloudflare 证书 {#cloudflare-certificate}

Cloudflare 的免费证书（Universal SSL）只覆盖域名本身与第一级子域名，例如 `example.com`、`console.example.com` 与 `op-console.example.com`。以下域名属于更下级的子域名，没有其他证书时浏览器显示 `ERR_SSL_VERSION_OR_CIPHER_MISMATCH`：

- `op.console.example.com`；
- 根域名自身为子域名（例如 `mc.example.com`）时的 `console.mc.example.com` 与 `op-console.mc.example.com`。

可以采用以下任一方法：

- 将「面板域名」与「管理控制台域名」改为免费证书覆盖的域名，并以这两个域名添加 Published application。两个域名须符合[自定义域名的限制](#hostname-rules)，例如另一个未被游戏占用的域名 `example.net` 与 `op.example.net`；
- 在 Cloudflare 中购买 Advanced Certificate Manager，为这两个域名申请证书，或启用 Total TLS；
- 改用[反向代理](#reverse-proxy)，由 Caddy 免费申请两个域名的证书。

### 为管理控制台添加 Access {#cloudflare-access}

建议为管理控制台添加 Cloudflare Access，使访客在看到登录页之前先通过身份检查：

1. 在 Cloudflare 的 Zero Trust → Access controls → Applications 中选择 Create new application → Self-hosted and private，在 Add public hostname 中填写管理控制台域名，默认为 `op-console.<根域名>`。
2. 添加 Allow 策略，只放行管理员的邮箱。
3. 在应用的 Additional settings 中复制 Application Audience (AUD) Tag，连同 Zero Trust → Settings 中的团队域名（形如 `your-team.cloudflareaccess.com`）填入「Access 应用 AUD 标签」与「Access 团队域名」，重新填写 Tunnel Token 并应用访问方式。

填写这两项后，未通过该 Access 应用的请求会被 Felis 拒绝。应用前确认 Access 应用的域名正确，否则管理员无法进入管理控制台。

隧道、DNS 记录与 Access 应用保存在 Cloudflare 账户中，卸载 Felis 后须自行清理，见[Cloudflare 资源](/operations/uninstall#cloudflare-cleanup)。

## 使用自有证书 {#own-certificate}

采用直接访问方式时，可以将自签名证书替换为自有证书。证书须为 PEM 格式，并同时覆盖 `console.<根域名>` 与 `op.console.<根域名>`。

1. 写入证书与私钥：

   ```bash
   sudo k3s kubectl -n felis create secret tls felis-api-tls \
     --cert=panel.crt --key=panel.key --dry-run=client -o yaml \
     | sudo k3s kubectl apply -f -
   ```

2. 重启面板以加载证书。面板短暂不可用，游戏中的玩家不受影响：

   ```bash
   sudo k3s kubectl -n felis rollout restart deployment/felis-api
   ```

证书到期前须重复上述步骤。需要自动续期时，使用[反向代理](#reverse-proxy)。

升级 Felis 时，证书保持不变。使用 `helm rollback` 回滚到 v0.1.0 安装的修订版本时，证书恢复为当时的证书，须重新写入自有证书。

## 切换访问方式 {#change-access-method}

在「平台设置 → 访问与安全 → 访问方式与域名」中选择新的访问方式，填写「面板域名」与「管理控制台域名」，选择「应用访问方式」并确认。面板会重启，访问地址可能随之变化。管理控制台改用新域名时，先完成[更换前](#before-change-domain)的准备。

更改域名，或在直接访问与其他方式之间切换时，游戏代理随面板一同重启，所有在线玩家断开，稍后可以重新加入。

从 Cloudflare Tunnel 切换到其他方式时，Felis 删除隧道连接器，并在 30443 端口重新开放面板。切换到直接访问前，先在安全组与防火墙中放行 30443/tcp。该端口已被集群中的其他服务占用时，切换任务失败。切换完成后，在 Cloudflare 中将面板与管理控制台域名的 DNS 记录由隧道改为主机的公网 IP，并关闭代理（仅 DNS），否则无法通过这两个域名打开面板。

曾以受信任证书打开过面板的浏览器可能拒绝自签名证书，且不提供继续访问的选项。切换到直接访问之前，请先[安装自有证书](#own-certificate)，或改用其他浏览器。

反向代理或 Cloudflare Tunnel 失效、面板无法打开时，在主机上切换到直接访问：

```bash
sudo felis access local -yes
```

该命令输出管理控制台的新地址。域名的 DNS 记录尚未指向主机时，将输出中的一行加入浏览器所在设备的 hosts 文件，再打开该地址，见 [`felis access`](/reference/cli#access)。

切换失败时，Felis 恢复原来的访问方式与 Tunnel Token。切换因面板重启或主机断电而中断时，Felis 在恢复运行后约 1 分钟内自动处理：新设置尚未保存的，恢复原来的访问方式；已经保存的，完成切换并关闭原来的入口。

## 参考 {#access-reference}

### 自定义域名的限制 {#hostname-rules}

管理控制台域名须符合以下任一条件，其他组合会被面板拒绝：

- 与面板域名相同，或位于面板域名之下，例如 `play.example.com` 与 `op.play.example.com`；
- 与面板域名同属根域名，例如根域名为 `example.com` 时的 `play.example.com` 与 `admin.example.com`。

国际化域名（例如中文域名）须以 `xn--` 形式填写，包括顶级域。

Passkey 只能在其注册的域名及该域名的下级域名使用。第一种情况下，Passkey 注册在面板域名上；第二种情况下，Passkey 注册在根域名上。更改域名后，原来的注册域名仍包含两个域名时保持不变，例如管理控制台从 `op-console.<根域名>` 改回 `op.console.<根域名>` 后，Passkey 继续注册在根域名上。注册域名发生变化时，已有的 Passkey 失效。

两个域名为默认值时随根域名一同更换，手动设置的其他值保持不变。直接访问时，清空后恢复默认值；使用反向代理或 Cloudflare Tunnel 时，「管理控制台域名」不能为空。设置根域名后，通过 IP 地址只能访问面板，管理功能不可用；根域名包含该 IP 时（例如 `<IP>.nip.io`）除外。

### 面板链接 {#panel-links}

Felis 发给玩家的面板链接随访问方式变化：直接访问时附带端口，例如 `https://console.<根域名>:30443`；使用反向代理或 Cloudflare Tunnel 时不附带端口。该规则适用于登录空间、`/link`、`/felis web`、`/felis migrate` 与通知邮件。

### 访客地址 {#client-address}

登录限流按访客地址计算，地址来源取决于访问方式：

| 访问方式 | 访客地址来源 |
| --- | --- |
| 直接访问 | TCP 连接的对端地址 |
| 自有反向代理 | `X-Forwarded-For` 中从右往左第一个不属于受信任代理的地址。本机与集群节点始终受信任。 |
| Cloudflare Tunnel | `CF-Connecting-IP` |

### 自签名证书 {#tls}

自签名证书在首次安装时生成，有效期 10 年，保存在 Secret `felis-api-tls` 中，包含面板域名、管理控制台域名、公网 IP 与主控的 IP 地址。升级与重新安装时保留；更换域名后，或面板启动时发现地址已变化，Felis 重新签发证书，浏览器须再次确认。自有证书始终保持原样，不覆盖新域名时，任务日志提示更换。

k3s 自身的证书与面板证书无关，见 [k3s 证书即将过期](/operations/troubleshooting#k3s-certificates)。
