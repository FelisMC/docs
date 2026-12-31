---
title: AI 工具（MCP）
description: 通过 MCP 将 Claude Code、Codex、ChatGPT 等 AI 工具连接到 Felis，设置权限范围，并审批敏感操作。
searchWords:
  mcp: agent 智能体 AI 自动运维 Claude ChatGPT Codex Cursor
  approvals: 审批 批准 同意
---

# AI 工具（MCP） {#mcp}

Felis 内置 MCP（Model Context Protocol）服务。支持 MCP 的 AI 工具连接后，以当前账户的身份查看状态并执行运维操作，例如启动服务器、分析日志、修改配置文件与创建备份。

工具能够执行的操作由[权限范围](#permissions)限定，不会超出该账户在面板中的权限。

## 前提 {#requirements}

平台所有者须先[允许用户创建 API 密钥与授权应用](/guide/platform-settings#api-keys)。此外，不同类型的工具对面板地址有不同要求：

| 工具 | 对面板地址的要求 |
| --- | --- |
| 在本机运行的工具，如 Claude Code、Codex、Cursor、VS Code | 所在设备可以访问面板。使用自签名证书时，见[自签名证书](#self-signed)。 |
| 网页版工具，如 ChatGPT、Claude 网页版 | 可从公网访问，并使用受信任的证书，见[域名与 HTTPS](/operations/access)。 |

## 服务地址 {#address}

「账户」页面的「API 密钥」部分显示「MCP 服务地址」，即面板地址加上 `/mcp`：

| 访问面板的方式 | 服务地址示例 |
| --- | --- |
| 域名 | `https://console.example.com/mcp` |
| IP 地址 | `https://203.0.113.10:30443/mcp` |

所有者与管理员需要使用[管理权限](#admin)时，应复制管理控制台「账户」页面显示的地址。

## 通过授权连接 {#authorize}

支持 OAuth 的工具可以直接在浏览器中授权，无需复制密钥。

在 Claude Code 或 Codex 中，执行以下命令，并将地址替换为实际的服务地址：

::: code-group

```bash [Claude Code]
claude mcp add --transport http --scope user felis https://console.example.com/mcp
claude mcp login felis
```

```bash [Codex]
codex mcp add felis --url https://console.example.com/mcp
codex mcp login felis
```

:::

在 ChatGPT、Claude 网页版等工具中，打开连接器或插件设置，添加自定义 MCP 服务器并填写服务地址。

随后，浏览器打开「授权应用访问」页面：

1. 尚未登录面板时，先完成登录。
2. 核对「返回地址」。应用名称由应用自行提供，不能作为判断依据。
3. 选择「权限范围」与「有效期」，然后选择「授权」。

::: warning 注意
授权请求不是由本人发起时，应选择「拒绝」。授权后，对方可以按所选权限操作服务器。
:::

已授权的应用显示在「API 密钥」列表中，带有「应用」标记。每个账户最多授权 20 个应用。

## 使用 API 密钥连接 {#api-key}

工具不支持 OAuth，或运行在没有浏览器的主机上时，使用 API 密钥连接。先在面板中[创建密钥](/guide/account#api-keys)，再写入工具的配置：

::: code-group

```bash [Claude Code]
claude mcp add --transport http --scope user felis https://console.example.com/mcp \
  --header "Authorization: Bearer felis_pat_…"
```

```toml [Codex]
# ~/.codex/config.toml，密钥保存在环境变量 FELIS_API_KEY 中
[mcp_servers.felis]
url = "https://console.example.com/mcp"
bearer_token_env_var = "FELIS_API_KEY"
```

```json [Cursor]
// ~/.cursor/mcp.json
{
  "mcpServers": {
    "felis": {
      "url": "https://console.example.com/mcp",
      "headers": { "Authorization": "Bearer felis_pat_…" }
    }
  }
}
```

:::

其他工具选择 HTTP（Streamable HTTP）传输方式，填写服务地址，并添加请求头 `Authorization: Bearer <密钥>`。

## 自签名证书 {#self-signed}

通过 IP 地址访问面板时，默认使用自签名证书，AI 工具会拒绝连接。使用[受信任的证书](/operations/access)可以解决此问题。仅供本机使用时，也可以让工具信任该证书。

在 Felis 主机上导出证书：

```bash
sudo k3s kubectl -n felis get secret felis-api-tls -o jsonpath='{.data.tls\.crt}' | base64 -d > felis.crt
```

将 `felis.crt` 复制到运行工具的设备，并在启动 Claude Code 之前设置环境变量：

```bash
export NODE_EXTRA_CA_CERTS=/path/to/felis.crt
```

其他工具信任证书的方法见该工具的文档。更换面板域名或主机的 IP 地址后，须重新导出证书。

## 权限范围 {#permissions}

创建密钥与授权应用时，须选择一个权限范围：

| 权限范围 | 允许的操作 |
| --- | --- |
| 只读 | 查看状态、日志、文件与设置 |
| 日常运维 | 只读范围内的操作，以及启动与停止服务器、执行控制台命令、修改文件、创建备份、管理玩家与计划任务 |
| 完整 | 账户本人可以执行的操作，包括删除服务器、删除备份与恢复世界 |

以下操作只能由本人在面板中完成，任何密钥与应用均无法执行：

- 更改本人的 Passkey、认证器、密码、邮箱与 Minecraft 关联；
- 退出其他设备与迁移账户；
- 创建或撤销 API 密钥、授权应用、批准操作请求，以及更改 API 密钥的平台开关。

已创建的密钥不能更改权限范围，需要调整时应创建新的密钥并撤销原有密钥。

::: warning 谨慎选择权限范围
日志、聊天记录与文件可能包含由玩家或第三方写入的文字，AI 工具有可能将其误认为指令。应选择能够完成任务的最小范围，并保留工具自身的操作确认。仅需分析日志或排查故障时，选择「只读」。
:::

### 管理权限 {#admin}

所有者与管理员可以在创建密钥或授权应用时勾选「包含管理权限」，使其能够在所选范围内管理全部服务器；所有者的密钥还可以更改平台设置、管理用户与执行平台任务。

- 管理权限只在管理控制台的地址下生效，须在管理控制台中创建密钥或授权应用。
- 有效期最长为 90 天。
- 管理控制台受 Cloudflare Access 保护时，网页版工具无法连接管理控制台的地址，应使用玩家控制台的地址；本机工具须在请求头中附带 Access 的服务令牌。

## 操作审批 {#approvals}

包含管理权限的密钥与应用可以发起以下操作，但操作不会立即执行，须经本人在管理控制台中批准：

| 类别 | 操作 |
| --- | --- |
| 访问权限 | 分配服务器、添加或更改协作者 |
| 用户 | 创建用户、更改用户的角色或资料、重新启用用户、签发登录链接、关联游戏角色、移除用户的 Passkey 或认证器 |
| 平台设置 | 邮件服务、认证源、备份与审计保留 |
| 平台任务 | 更改访问方式、根域名、上传存储与转发方式，配置或停用异地副本，恢复数据库，从异地副本重建，批准节点，读取异地副本的加密密钥 |

1. 工具发起操作后，返回一个面板链接，管理控制台顶部同时显示待批准的操作数量。
2. 打开链接，或在顶部提示中选择「查看请求」。
3. 核对操作名称与请求内容，选择「批准并执行」或「拒绝」。

请求在 24 小时内有效，处理记录保留 7 天。登录链接等一次性凭据只显示在面板的审批页面中，不会返回给工具。

## 可用工具 {#tools}

连接后，AI 工具可以调用以下功能，实际显示的数量取决于权限范围：

| 类别 | 功能 |
| --- | --- |
| 服务器 | 查看列表、状态与资源用量，启动、停止、重启、创建与删除 |
| 程序 | 查看列表，创建[程序](/guide/programs)，更改镜像、启动命令等运行设置，查看与修改 frp 隧道 |
| 控制台 | 读取最近的输出，执行控制台命令 |
| 文件 | 浏览、搜索、读取、写入、按内容替换与删除 |
| 玩家 | 查看在线玩家，管理白名单与封禁，踢出玩家 |
| 备份 | 查看列表，创建、恢复与删除 |
| 审批 | 查看操作请求的处理结果 |
| 其他操作 | 查找并调用 [API](/reference/api) 中的其余操作，例如计划任务、协作者与平台设置 |

所有写入操作均记入审计日志，来源为对应的密钥或应用。

## 撤销访问 {#revoke}

在「账户 → API 密钥」中，对相应的密钥或应用选择「撤销」，访问权限立即失效。发现异常操作时，应先撤销，再检查审计日志。

在「已登录的设备」中选择「退出其它设备」时，全部密钥与应用授权同时撤销。

## 连接问题 {#connection-problems}

| 现象 | 处理方式 |
| --- | --- |
| 提示证书不受信任 | 见[自签名证书](#self-signed)。 |
| 网页版工具无法添加地址 | 确认面板可从公网访问，且证书受信任。 |
| 提示未授权或 `401` | 密钥或授权已过期、已撤销，或平台已停用 API 密钥。重新授权，或更换密钥。 |
| 提示 `key_scope` | 所选权限范围不包含该操作。使用范围更大的密钥，或重新授权。 |
| 提示 `session_required` | 该操作只能在面板中完成。 |
| 提示 `approval_required` | 操作已提交，等待批准，见[操作审批](#approvals)。 |
| 看不到全部服务器或平台设置 | 使用管理控制台的地址，并在授权时勾选「包含管理权限」。 |
