---
title: API 参考
description: Felis HTTP API 的接口面、认证方式、访问等级、通用行为与主要接口分组。
---

# API 参考 {#api}

本页说明 Felis HTTP API 的整体结构：两个接口面、认证方式、访问等级、所有操作共有的行为，以及主要接口分组。面向编写脚本、开发集成或参与 Felis 开发的读者。每个操作的参数、请求体与响应结构以 OpenAPI 文档为准。

## 概览 {#overview}

felis-api 由 `felis` 二进制提供，同时运行两个接口面：

| 接口面 | 调用方 | 访问位置 | 认证方式 |
| --- | --- | --- | --- |
| 内部接口 | 游戏代理、登录空间、镜像构建任务、文件与导出任务、主机上的部分 `felis` 命令 | 集群内 ClusterIP Service `felis-api-internal`，端口 `8081`，明文 HTTP | 按调用方分配的服务令牌；任务传输使用一次性令牌 |
| 外部接口 | Web 面板、使用 API 密钥的脚本与 AI 工具 | 面板域名：玩家控制台 `console.<root_domain>` 与管理控制台 `op.console.<root_domain>` | `__Host-felis_session` 会话 Cookie 或 API 密钥；`/mcp` 接受 API 密钥与应用授权 |

外部接口通过 NodePort Service `felis-api`（端口 `443`）提供，前面是安装时选择的访问方式，面板页面与 API 同域。内部接口不经过零信任认证，也不发布到节点的外部地址。游戏服务器的网络策略禁止访问它，只有登录空间例外；镜像构建任务通过自己的出站策略访问它；游戏代理在主机上通过 ClusterIP 连接。访问方式见[访问与域名](/operations/access#access-methods)。

完整的 OpenAPI 3.1 文档发布在 [/openapi.yaml](/openapi.yaml)，同时描述两个接口面。文档使用以下扩展字段：

| 字段 | 位置 | 含义 |
| --- | --- | --- |
| `x-felis-face` | 每个操作 | 所属接口面：`internal`、`external`，或两者（如 `/healthz`） |
| `x-felis-tier` | 每个操作 | 访问等级，见[访问等级](#access-tiers) |
| `x-felis-key` | 接受登录账户的外部接口操作 | API 密钥能否调用该操作以及所需的权限范围，见[密钥的权限范围](#key-scopes) |
| `x-felis-callers` | 内部接口操作 | 允许调用该操作的服务令牌调用方 |
| `x-felis-setup-allowed` | 外部接口操作 | 仍处于首次设置阶段的账户可以调用的操作，见[首次设置锁定](#setup-lockdown) |
| `x-felis-common-responses` | 文档顶层 | 在给定条件下任何操作都可能返回的响应，不在各操作下重复列出 |

文档中的服务器地址使用占位域名 `example.test`。实际部署中，外部接口位于面板域名下，内部接口只能在集群内访问。

## 认证 {#authentication}

### 服务令牌 {#service-tokens}

内部接口使用 `Authorization: Bearer <service-token>` 认证。每个调用方持有独立令牌，每个操作只接受 `x-felis-callers` 中列出的调用方：

| 调用方 | Secret（`felis` 命名空间） | 使用者 | 可访问的接口 |
| --- | --- | --- | --- |
| `velocity` | `felis-service-token` | 游戏代理插件 | 服务器列表、唤醒、认领、状态、进服事件、大厅菜单、管理员登录批准、账号绑定、黑名单、玩家进入策略 |
| `limbo` | `felis-limbo-token`，副本位于 `minecraft` 命名空间 | 登录空间 | 生成绑定码、查询绑定状态、黑名单、玩家进入策略 |
| `build` | `felis-build-token`，副本位于 `felis-build` 命名空间 | 镜像构建任务 | 读取投稿的构建上下文 |
| `ops` | `felis-ops-token` | felis-api 执行的「立即备份世界」任务 | 世界备份、恢复世界 |
| `mod` | `felis-mod-token` | 集群外服务器上的账号绑定模组 | 生成绑定码；这类绑定码不能用于登录已有账户 |

缺少令牌或令牌无效时返回 `401`；令牌有效但调用方不在该操作的列表中时返回 `403 wrong_caller`。审计日志以 `internal:<caller>` 记录内部调用的来源。令牌由 chart 在首次安装时生成，升级时沿用；替换方法见[轮换凭据](/reference/configuration#rotate-credentials)。

### 会话 {#sessions}

外部接口接受会话 Cookie `__Host-felis_session` 或 API 密钥，后者见 [API 密钥](#api-keys)。Cookie 带有 `HttpOnly`、`Secure`、`SameSite=Lax` 属性，`__Host-` 前缀使其只对签发它的主机有效，因此管理控制台的会话不会发送到玩家控制台。服务端只保存 Cookie 的 SHA-256 摘要。

会话由以下登录方式签发：

- Passkey 登录；
- 邮箱验证码登录；
- TOTP 动态口令登录；
- 所有者账户的密码登录；
- 游戏内绑定码登录；
- 管理员登录（在管理控制台发起，由已在游戏内的管理员批准）；
- 首次设置链接中的设置令牌（用于初始化第一个所有者）。

会话有效期为 12 小时，使用期间自动续期：带会话的请求最多每分钟一次把到期时间延长至此后 12 小时。连续 12 小时未使用的会话失效，需要重新登录。

安装位于 Cloudflare Access 之后时，felis-api 是否校验管理控制台请求的 Access 令牌见 [使用 Cloudflare Tunnel](/operations/access#cloudflare)。提交登录凭据或发起登录的接口按来源地址和登录标识分别限流，每个来源地址每分钟最多 20 次请求；同一标识无论对应账户是否存在都计入同一额度，超出限制时返回 `429 rate_limited` 并附带 `Retry-After` 响应头。查询可用登录方式的 `POST /api/v1/auth/options` 不计入该限制。每个来源网络发送登录验证码另有每小时份额，用尽后返回 `429 mail_rate_limited`。

### API 密钥 {#api-keys}

API 密钥让脚本以创建者本人的身份调用外部接口。请求头的格式为 `Authorization: Bearer felis_pat_…`：

```bash
curl -H "Authorization: Bearer $FELIS_API_KEY" https://console.example.com/api/v1/me/servers
```

- **开启条件**：所有者在平台设置中开启后才可创建与使用密钥，默认关闭，见[API 密钥与应用授权](/guide/platform-settings#api-keys)。关闭后所有已有密钥立即失效，重新开启后未过期也未撤销的密钥恢复可用。
- **身份**：密钥代表创建它的账户。同一请求同时带有会话 Cookie 与 API 密钥时返回 `401`。
- **权限范围**：创建时必须以 `scope` 指定 `read`、`operate` 或 `full`，见[密钥的权限范围](#key-scopes)。
- **有效期与数量**：每个密钥都必须设置有效期，普通密钥最长 365 天。每个账户最多 10 个密钥。
- **随会话撤销**：用户退出其他设备，或所有者、管理员撤销该用户的全部会话时，该账户的全部密钥与应用授权一并撤销。从备份恢复数据库后，全部密钥与应用授权同样失效。
- **管理密钥**：管理员与所有者创建密钥时可设置 `admin: true`。管理密钥只在管理控制台域名下具有管理权限，必须设置不超过 90 天的有效期。
- **存储与审计**：创建响应返回一次明文密钥，服务端只保存其 SHA-256 摘要。审计日志以 `api_key:<前缀>` 记录来源，前缀是密钥开头的 18 个字符。
- **跨站检查**：使用 API 密钥的请求不受[跨站写入](#common-behaviour)检查限制。

### 密钥的权限范围 {#key-scopes}

每个接受登录账户的操作以 `x-felis-key` 标明 API 密钥的调用条件。范围依次包含：`full` 包含 `operate`，`operate` 包含 `read`。

| 值 | 密钥的调用条件 |
| --- | --- |
| `read` | 任意范围的密钥 |
| `operate` | 范围为 `operate` 或 `full` 的密钥 |
| `full` | 范围为 `full` 的密钥 |
| `approval` | 范围为 `full` 的密钥，执行前须经本人批准 |
| `partly-approval` | 范围为 `full` 的密钥，其中一部分请求须经本人批准，条件见该操作的说明 |
| `session` | 不接受密钥，见[会话限定的操作](#session-only) |

密钥的范围不足时返回 `403 key_scope`。范围只限制密钥可以调用的操作，访问等级与服务器归属的检查同样适用。

### 操作审批 {#approvals}

需要批准的操作由密钥发起时不会执行，返回 `403 approval_required`，错误对象附带 `approval`：

```json
{
  "error": {
    "code": "approval_required",
    "message": "…",
    "request_id": "…",
    "approval": {
      "id": "…",
      "url": "https://op.console.example.com/account/approvals/…",
      "expires_at": "2026-01-02T00:00:00Z"
    }
  }
}
```

该账户的用户在面板中打开 `url` 并批准后，平台执行已保存的请求。调用方以 `GET /api/v1/account/approvals/{id}` 查询状态与结果。

- 请求在 24 小时内有效，处理记录保留 7 天。
- 相同的请求等待批准期间再次提交时，返回同一个审批。
- 每个密钥最多同时有 10 个等待批准的请求，超出时返回 `409 approval_limit`。
- 批准时重新检查密钥与账户：密钥已撤销或账户权限已变更的请求不会执行。
- 执行结果中的登录链接等一次性凭据只在面板中显示，不包含在查询结果中。

### 应用授权 {#oauth}

AI 工具等应用可以通过 OAuth 2.1 授权码流程（PKCE，`S256`）取得访问令牌，无需创建 API 密钥。使用方式见[AI 工具（MCP）](/guide/mcp#authorize)。

| 路径 | 用途 |
| --- | --- |
| `/.well-known/oauth-protected-resource/mcp` | 受保护资源的元数据 |
| `/.well-known/oauth-authorization-server` | 授权服务器的元数据 |
| `POST /api/v1/oauth/register` | 动态注册客户端 |
| `/authorize` | 面板中的授权页面 |
| `POST /api/v1/oauth/token` | 以授权码或刷新令牌换取访问令牌 |

访问令牌有效期为 1 小时，只能用于签发它的面板域名下的 `/mcp`，调用其他接口时返回 `401`。刷新令牌每次使用后更换。权限范围、管理权限、有效期、撤销与审批的规则与 API 密钥相同；每个账户最多授权 20 个应用。

### 访问等级 {#access-tiers}

每个操作的 `x-felis-tier` 取以下值之一：

| 等级 | 接口面 | 要求 |
| --- | --- | --- |
| `public` | 内部、外部 | 无需认证。包括健康检查、指标、登录入口和退出登录 |
| `service` | 内部 | 有效的服务令牌，且调用方列在 `x-felis-callers` 中 |
| `app` | 外部 | 任意已登录账户或 API 密钥。针对服务器的操作还检查归属 |
| `admin` | 外部 | 管理员或所有者的会话或管理密钥，且请求经管理控制台域名到达 |
| `owner` | 外部 | 所有者的会话或管理密钥，且请求经管理控制台域名到达 |

管理控制台只对工作人员开放：普通用户的会话从管理控制台域名发出的任何请求都返回 `403 forbidden`。管理员或所有者经玩家控制台域名登录时，只具有 `app` 等级的权限。角色说明见[角色](/guide/administration#roles)。

### 会话限定的操作 {#session-only}

以下操作只接受已登录的会话，使用 API 密钥的请求返回 `403 session_required`：

- 创建、查看或撤销 API 密钥，以及更改 API 密钥的平台开关。
- 授权应用，以及批准或拒绝[操作审批](#approvals)中的请求。
- 增加、删除或更改本人的登录方式、邮箱与游戏角色关联。
- 撤销本人的会话，以及迁移账户。

### 首次设置锁定 {#setup-lockdown}

仍处于首次设置阶段的账户（例如尚未验证邮箱的新所有者）只能调用标记为 `x-felis-setup-allowed` 的操作，其余操作返回 `403 setup_required`。完成设置向导后限制解除，见[完成初始化](/guide/deployment#setup-wizard)。

## 通用行为 {#common-behaviour}

以下行为适用于所有操作，OpenAPI 文档不在各操作下重复说明：

- **响应头**：每个响应都包含 `X-Request-Id`（请求传入的值格式合法时沿用）、`X-Content-Type-Options: nosniff`、`X-Frame-Options: DENY`、`Referrer-Policy: no-referrer` 和 `Content-Security-Policy: default-src 'none'`。请求经过 TLS 边缘（`X-Forwarded-Proto: https`）时，还会添加 `Strict-Transport-Security`。
- **错误格式**：错误响应统一为 `{"error": {"code": "...", "message": "...", "request_id": "..."}}`。`code` 是稳定的机器可读代码；`request_id` 与 `X-Request-Id` 一致，可用于在服务端日志中查找对应记录。`500` 错误的详细信息只写入服务端日志。
- **暂时不可用**：Kubernetes API 或数据库没有响应时，任何操作都可能返回 `503 platform_unavailable`；服务器所在节点的磁盘已满时，文件操作返回 `503 node_disk_full`。两者都附带 `Retry-After` 响应头，给出建议的重试间隔。写入请求收到 `platform_unavailable` 时，更改可能已经生效，重试之前应先读取当前状态。
- **路由**：不存在的路径返回 `404 not_found`；路径存在但方法不匹配时返回 `405 method_not_allowed`，并附带 `Allow` 响应头。
- **跨站写入**：浏览器从其他站点发起的 POST、PUT、PATCH、DELETE 请求在认证之前返回 `403 cross_site`。判定依据是 `Sec-Fetch-Site` 为 `same-site` 或 `cross-site`，或 `Origin` 的主机与请求主机不同。不发送这两个头的调用方（如插件和脚本）不受影响。
- **请求体**：JSON 请求体超过 1 MiB 时返回 `413 too_large`；需要 JSON 请求体的操作收到其他 `Content-Type` 时返回 `415 unsupported_media_type`。请求体必须持续到达：30 秒后平均速度低于 16 KiB/s 时，连接会被关闭。
- **事件流**：控制台和构建日志使用 Server-Sent Events，每行附带 `id:`（该行的日志时间，Unix 纳秒）。客户端在一小时内携带 `Last-Event-ID` 重连时，从该行之后继续发送。服务端每分钟重新检查调用方，会话或权限失效时以 `event: revoked` 结束事件流。事件流在 30 分钟后或服务端关闭时断开，客户端随后重连即可。

## 接口分组 {#endpoints}

下表列出主要接口分组。路径中的 `{name}` 是服务器标识，见[创建服务器](/guide/create-server)。

### 内部接口 {#internal-endpoints}

| 分组 | 路径 | 等级 | 说明 |
| --- | --- | --- | --- |
| 健康与指标 | `/healthz`、`/readyz`、`/metrics` | `public` | 存活与就绪探测；Prometheus 指标。Kubernetes API 不可用时 `/readyz` 返回 `503 not_ready`；数据库不可用时仍返回就绪，响应中的 `db` 为 `unavailable`。`/healthz` 同时属于外部接口 |
| 会话验证 | `/session/minecraft/hasJoined` | `public` | 游戏代理的多来源会话验证：按优先级依次询问已配置的认证源，Mojang 优先 |
| 服务器生命周期 | `/api/v1/servers`、`/api/v1/internal/servers/{name}/…` | `service` | 服务器列表、唤醒、状态、认领、就绪回调、进服事件、大厅菜单数据 |
| 玩家 | `/api/v1/internal/player/…` | `service` | 菜单访问判断、全局黑名单 |
| 账号绑定 | `/api/v1/internal/account/…` | `service` | 生成绑定码、查询绑定状态、账户迁移 |
| 管理员登录 | `/api/v1/internal/op-login/…` | `service` | 列出待批准的管理员登录请求并在游戏内批准 |
| 玩家进入策略 | `/api/v1/internal/settings/entry-policy` | `service` | 游戏代理和登录空间读取当前策略 |
| 控制台地址 | `/api/v1/internal/console-urls` | `service` | 游戏代理读取玩家控制台与管理控制台的地址，地址包含当前访问方式所需的端口 |
| 构建上下文 | `/api/v1/internal/submissions/{id}/context` | `service` | 构建任务读取投稿内容 |
| 主机命令 | `/api/v1/internal/servers/{name}/backup`、`…/restore` | `service` | 备份运行中、休眠或已停止的服务器的世界；整机重建时恢复世界 |
| 任务传输 | `/api/v1/internal/file-uploads/{id}`、`/api/v1/internal/file-browser/{id}`、`/api/v1/internal/exports/{id}` | `public` | 文件与导出任务使用一次性令牌传输数据 |

### 外部接口 {#external-endpoints}

| 分组 | 路径 | 等级 | 说明 |
| --- | --- | --- | --- |
| 登录 | `/api/v1/auth/…` | `public` | Passkey、邮箱验证码、管理员登录、绑定码、设置令牌、退出登录 |
| 当前用户 | `/api/v1/me`、`/api/v1/me/servers`、`/api/v1/me/server-quota` | `app` | 账户信息、本人的服务器与建服配额；在配额内创建与修改本人的服务器 |
| 服务端软件 | `/api/v1/software…` | `app` | 可选核心、游戏版本、构建与所需 Java 版本 |
| 账户 | `/api/v1/account/…` | `app` | 账号绑定、邮箱、Passkey、会话管理、API 密钥、账户迁移 |
| MCP | `/mcp` | `app` | AI 工具使用的 MCP 服务（Streamable HTTP），见[AI 工具（MCP）](/guide/mcp) |
| 应用授权 | `/api/v1/oauth/…`、`/.well-known/oauth-…` | `public`、`app` | 见[应用授权](#oauth) |
| 操作审批 | `/api/v1/account/approvals…` | `admin` | 列出、查看、批准与拒绝密钥与应用发起的请求 |
| 服务器操作 | `/api/v1/servers/{name}/…` | `app` | 唤醒、停止、取消停止（`DELETE …/stop`）、重启、认领、状态、退役、任务记录 |
| 启动设置 | `GET /api/v1/servers/{name}/startup-settings` | `app` | 服务器所有者、「管理组」协作者与管理员读取 JVM 参数、启动参数、用户环境变量与停止命令 |
| 控制台与玩家 | `/api/v1/servers/{name}/console`、`…/console/recent`、`…/command`、`…/access/…`、`…/allowlist` | `app` | 控制台事件流、最近的输出与 RCON 命令；白名单、封禁、踢出、OP、LuckPerms |
| 文件 | `/api/v1/servers/{name}/files…`、`…/file` | `app` | 浏览、编辑、上传（含分片上传）、下载、解压、重命名 |
| 备份与导出 | `/api/v1/backups`、`/api/v1/servers/{name}/backup`、`…/restore-backup`、`…/world/export`、`/api/v1/exports/…` | `app` | 世界备份列表、立即备份、恢复、导出与下载 |
| 计划任务 | `/api/v1/servers/{name}/schedules…` | `app` | 计划任务的增删改与立即执行 |
| 程序 | `/api/v1/programs…`、`/api/v1/programs/{name}/frp` | `app` | 列出、创建与修改程序，读取与保存 frp 隧道。启停、文件、备份、计划任务、协作者与删除使用 `/api/v1/servers/{name}/…`；仅适用于游戏服务器的操作返回 `409 not_for_programs`。见[程序](/guide/programs) |
| 我的提交 | `/api/v1/me/submissions…` | `app` | 整合包投稿与上传 |
| 服务器管理 | `POST /api/v1/servers`、`PATCH /api/v1/servers/{name}`、`/api/v1/fleet`、`/api/v1/nodes`、`/api/v1/servers/{name}/migrations…` | `admin` | 创建与修改服务器、全平台服务器列表、执行节点、服务器迁移 |
| 镜像与构建 | `/api/v1/images`、`/api/v1/images/build…` | `admin` | 镜像白名单；构建、构建日志、取消、安全扫描与 SBOM |
| 投稿审核 | `/api/v1/submissions…` | `admin` | 批准或拒绝投稿 |
| 用户管理 | `/api/v1/users…` | `owner` | 用户、配额、会话、Passkey、游戏角色绑定 |
| 平台设置 | `/api/v1/settings/…`、`/api/v1/updates/…`、`/api/v1/platform/db-backup` | `owner` | 玩家进入策略、全局黑名单、唤醒与归档策略、自助建服默认配额、心跳、故障切换、邮件中继、认证源、API 密钥开关、版本更新报告、数据库备份状态 |
| 故障切换 | `/api/v1/nodes/{node}/failover` | `owner` | 读取切换计划并对失联节点执行故障切换 |
| 紧急停止 | `POST /api/v1/servers/{name}/emergency-stop` | `owner` | 立即停止服务器 |
| 平台任务 | 见[平台任务接口](#platform-tasks) | `owner` | 更改访问方式、根域名与上传存储，备份与恢复，异地副本，诊断，凭据轮换，批准与隔离节点等 |

部分写入接口可以检测读取之后发生的更改：平台设置、维护窗口与用户配额使用 `revision`（清除用户配额的 `DELETE` 请求以查询参数传入），服务器标签（`PUT /api/v1/servers/{name}/tags`）与启动设置使用 `base`，分配服务器（`POST /api/v1/servers/{name}/assignment`）使用 `expected_owner_id`。提交的值与当前保存的内容不一致时返回 `409`，已保存的内容不变。各字段是否必填见 OpenAPI 文档；省略可选字段时不作比较。

保存平台设置的请求必须包含 OpenAPI 文档标为必填的全部字段。例如，玩家进入策略缺少 `useLobby` 或 `requireAccountLink`、唤醒策略缺少 `maxRunningServers` 或 `wakeCooldownSeconds` 时返回 `400 bad_request`，已保存的设置不变。

### 服务器高级启动设置 {#server-startup-settings}

`GET /api/v1/servers/{name}/startup-settings` 仅允许该服务器的所有者、「管理组」协作者与管理员读取，返回 `java_flags`、`args`、`env` 与 `stop_commands` 四个数组。`env` 的每项包含 `name` 与 `value`，空值以空字符串返回；平台托管的环境变量不包含在响应中。这些值不出现在公开服务器状态或服务器列表中。环境变量可能包含密钥，授予「管理组」级别前应确认其中的内容。

服务器所有者与「管理组」协作者通过 `PATCH /api/v1/me/servers/{name}` 修改，管理员通过 `PATCH /api/v1/servers/{name}` 修改，请求体使用相同的四个字段。省略字段或传入 `null` 保留原值，传入 `[]` 清空对应设置；环境变量的清空只移除用户设置，保留平台托管值。所有字段先校验，再一起保存；不符合限制时返回 `400 bad_startup_settings`。请求体可附带 `base` 对象，以相同的字段名（包括 `extraPorts`）给出编辑开始时读取的列表；当前保存的列表与之不同时，整个请求被拒绝。这种情况以及并发变更无法合并时返回 `409 conflict`，须重新读取后重试。高级启动设置的限制与生效时间见[JVM 与启动参数](/guide/server-settings#startup-settings)。

### 额外端口 {#server-extra-ports}

服务器所有者与「管理组」协作者使用 `PATCH /api/v1/me/servers/{name}`，管理员使用 `PATCH /api/v1/servers/{name}`，通过 `extraPorts` 数组设置额外端口，例如 `{"extraPorts":[{"protocol":"UDP","port":24454},{"protocol":"TCP","port":8123}]}`。每项只接受 `protocol`（`TCP` 或 `UDP`）与内部 `port`（1–65535），最多五项，同协议端口不可重复。托管游戏、RCON 和健康检查 TCP 端口返回 `400 bad_extra_ports`。客户端不能指定对外端口；省略或传入 `null` 保留原值，`[]` 清空。全部字段校验成功后一起保存，运行中修改不会重启游戏。

管理者状态与自己的服务器列表可返回 `extraPorts`，每项包含 `protocol`、`port`，以及确认应用后的 `nodePort` 和可用时的完整直连 `address`。`extraPortsPending` 表示尚未确认应用；未确认的外口和地址不会充作有效映射。公共状态不返回这些字段。地址使用节点对外 IP，不使用 Cloudflare Tunnel 域名。

服务器被放弃，或其所有者的账户被删除时，额外端口、高级启动设置、显示名称与通知设置被清空，自动停止、启动时限以及崩溃与主机重启后的处理方式恢复为默认值，自动启动策略恢复为 `ownerOnly`，平台随后等待端口撤销确认，确认之前服务器保留原所有权。删除账户的请求不等待清理完成，未完成的部分由清理任务继续执行。认领与分配服务器不改变这些设置。使用方式见[额外端口](/guide/server-settings#extra-ports)。

### 磁盘用量 {#server-disk-usage}

服务器状态与列表中的 `disk` 仅对该服务器的所有者、协作者和管理员返回，首次统计之前省略；停止后的服务器仍可返回用量。字段如下：

| 字段 | 说明 |
| --- | --- |
| `usedBytes`、`limitBytes` | 最近的已知用量与配额，单位为字节 |
| `coverage` | `usedBytes` 的统计范围：`complete` 为整个世界卷；`partial` 为未完成的统计，数值是下限；`none` 表示从未统计成功，`usedBytes` 为 0 |
| `sampledAt` | 最近一次完整统计的时间；尚无完整统计时，为首次失败的时间 |
| `stale` | 为 `true` 时，用量未经确认：最近一次统计失败，样本超过 15 分钟，或清理后的用量已低于配额、正在等待平台确认 |
| `unmeasured` | 仅在统计失败阻止启动时出现，值为 `true` |

`diskFull` 表示磁盘状态是否阻止启动，用量达到配额与统计失败两种情况均为 `true`。公共状态也可返回该标记，但不包含具体用量。启动限制以 `diskFull` 为准。

`diskFull` 为 `true` 时，启动和重启接口返回 `409 disk_full`，错误消息以字节为单位列出最近统计的用量与配额。用量达到配额的限制在新的完整统计低于配额后解除；连续 3 次统计失败后，最近的已知用量低于配额的 90% 时同样解除，达到 90% 或从未统计成功时继续限制启动。正常停止、文件管理与下载继续可用。统计口径与更新延迟见[磁盘配额](/guide/server-resources#disk-quota)。

### 运行中的资源上限 {#server-running-limits}

`cpu` 与 `memory` 为已保存的资源上限。运行中的服务器在重启之前仍使用启动时的上限；两者不同时，服务器状态附带 `runningCpu` 或 `runningMemory`，其值为当前生效的上限。`runningCpu` 为 `0` 表示没有 CPU 上限。

### 平台任务接口 {#platform-tasks}

平台任务接口全部属于外部接口，等级为 `owner`。felis-api 通过其 ServiceAccount 获准的 Kubernetes 权限修改集群；数据库任务和大部分异地副本任务在 felis-api 创建的 Job 中执行，执行方式见[平台任务](/reference/architecture#platform-tasks)。面板中的对应位置见[运维概览](/operations/#panel-host-operations)。

| 方法与路径 | 用途 |
| --- | --- |
| `GET /api/v1/platform/host` | 平台概览：版本、根域名、访问方式、上传存储、定时任务、告警、数据库备份、异地副本，以及看门狗记录的内存与磁盘 |
| `POST /api/v1/platform/host/quiet` | 暂停告警邮件，`until` 最长为 7 天之后；`null` 恢复发送 |
| `POST /api/v1/platform/host/ignore` | 忽略或恢复一项看门狗检查 |
| `POST /api/v1/platform/offsite/key` | 读取平台保存的异地副本加密密钥，记入审计日志；平台没有保存密钥时返回 `404` |
| `GET /api/v1/platform/audit-export` | 导出审计日志 |
| `GET /api/v1/settings/node-control` | 列出平台任务；`actions` 字段列出本安装支持的操作 |
| `POST /api/v1/settings/node-control/tasks` | 启动平台任务 |
| `GET /api/v1/settings/node-control/tasks/{id}` | 读取任务阶段、错误与执行日志 |
| `GET /api/v1/settings/node-control/tasks/{id}/artifact` | 下载任务生成的文件，例如支持包 |
| `POST /api/v1/settings/node-control/tasks/{id}/retry` | 以失败任务为基础创建新的尝试 |

看门狗未启用时，前两项 `POST` 接口返回 `503 node_control_unavailable`。

启动任务的请求体包含以下字段：

| 字段 | 说明 |
| --- | --- |
| `action` | 操作名称，见下表 |
| `confirmMaintenance` | 会断开玩家、重启面板或替换数据的操作必须为 `true` |
| `name` | 节点操作的节点名称 |
| `params` | 操作自身的输入，随任务保存，例如域名或模式 |
| `secrets` | 操作所需的凭据，例如存储桶密钥或 Cloudflare Tunnel 令牌。只写入对应的 Secret，不随任务保存，也不会返回；任务记录的 `secretNames` 只列出启动时提供了哪些凭据。重试接口不接受凭据：重试启动时提供过凭据的任务返回 `400 bad_request`，应重新启动任务并附带凭据 |

支持的操作：

| 分组 | `action` |
| --- | --- |
| 访问与存储 | `connection-configure`（访问方式）、`domain-check`、`domain-set`（根域名）、`storage-configure`（上传存储） |
| 系统设置 | `host-settings`（数据库备份的时间与份数、游戏代理的内存）、`server-forwarding`（转发方式）、`converge`（系统服务器补全）、`rotate-token`（凭据轮换） |
| 备份 | `backup-now`（立即备份世界）、`db-backup`、`db-verify`、`db-delete`、`db-restore`（数据库备份） |
| 异地副本 | `offsite-configure`、`offsite-disable`、`offsite-sync`、`offsite-list`、`offsite-check-key`、`offsite-take-over`、`restore-host`（从异地副本重建） |
| 诊断 | `doctor`（健康检查）、`support-bundle`（支持包） |
| 节点 | `approve`（批准）、`fence`（隔离）、`unfence`（解除隔离） |

接口定义中的其他操作在集群安装中不受支持。实际可用的操作以 `actions` 字段为准，例如停用数据库备份的定时任务后，`db-` 开头的操作不可用。

任务记录包含 `state`（`running`、`succeeded`、`failed`）、`stage`、`error`、任务结束后提供的执行日志 `log`、操作报告的数据 `result`，以及生成文件时的 `artifact`。felis-api 重启后保留最近 20 项任务，每项日志保留最后 16 KiB。同一时间只运行一个任务，另一个任务运行期间再次启动返回 `409 node_operation_busy`；启动本安装不支持的操作返回 `409 host_action_unsupported`。
