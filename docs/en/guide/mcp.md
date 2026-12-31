---
title: AI tools (MCP)
description: Connect AI tools such as Claude Code, Codex and ChatGPT to Felis through MCP, choose their permissions, and approve sensitive operations.
searchWords:
  mcp: agent AI automation Claude ChatGPT Codex Cursor
  approvals: approve confirm
---

# AI tools (MCP) {#mcp}

Felis includes an MCP (Model Context Protocol) server. After an AI tool that supports MCP is connected, it can view status and run operations as the current account, for example start a server, analyse logs, change configuration files and create backups.

The [permissions](#permissions) of the connection limit what a tool can do. A tool never exceeds the permissions that the account has in the panel.

## Requirements {#requirements}

The platform owner must first [allow users to create API keys and authorize applications](/en/guide/platform-settings#api-keys). The requirements for the panel address depend on the type of tool:

| Tool | Requirement for the panel address |
| --- | --- |
| Tools that run on a local computer, such as Claude Code, Codex, Cursor and VS Code | The computer can reach the panel. For a self-signed certificate, see [Self-signed certificate](#self-signed). |
| Web-based tools, such as ChatGPT and Claude on the web | Reachable from the internet with a trusted certificate; see [Domains and HTTPS](/en/operations/access). |

## Server address {#address}

The **API keys** section of the **Account** page shows the **MCP server address**, which is the panel address followed by `/mcp`:

| Panel access | Example address |
| --- | --- |
| Domain | `https://console.example.com/mcp` |
| IP address | `https://203.0.113.10:30443/mcp` |

The Owner and admins who need [administrative permissions](#admin) should copy the address shown on the **Account** page of the admin console.

## Connecting by authorization {#authorize}

Tools that support OAuth can be authorized in the browser, without copying a key.

For Claude Code or Codex, run the following commands with the actual server address:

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

In ChatGPT, Claude on the web and similar tools, open the connector or plugin settings, add a custom MCP server and enter the server address.

The browser then opens the **Authorize application access** page:

1. Sign in to the panel if you are not signed in yet.
2. Check **Returns to**. The application name is supplied by the application and does not prove its identity.
3. Select **Permissions** and **Validity**, then select **Authorize**.

::: warning
Select **Deny** if you did not start the request. An authorized application can operate your servers within the selected permissions.
:::

Authorized applications appear in the **API keys** list with the label **Application**. Each account can authorize up to 20 applications.

## Connecting with an API key {#api-key}

Use an API key if the tool does not support OAuth or runs on a host without a browser. [Create a key](/en/guide/account#api-keys) in the panel, then add it to the configuration of the tool:

::: code-group

```bash [Claude Code]
claude mcp add --transport http --scope user felis https://console.example.com/mcp \
  --header "Authorization: Bearer felis_pat_…"
```

```toml [Codex]
# ~/.codex/config.toml; the key is stored in the environment variable FELIS_API_KEY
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

For other tools, select the HTTP (Streamable HTTP) transport, enter the server address and add the request header `Authorization: Bearer <key>`.

## Self-signed certificate {#self-signed}

When the panel is accessed through an IP address, it uses a self-signed certificate by default, and AI tools refuse the connection. A [trusted certificate](/en/operations/access) solves this. For use on a single computer, the tool can also be configured to trust the certificate.

Export the certificate on the Felis host:

```bash
sudo k3s kubectl -n felis get secret felis-api-tls -o jsonpath='{.data.tls\.crt}' | base64 -d > felis.crt
```

Copy `felis.crt` to the computer that runs the tool, and set the following environment variable before starting Claude Code:

```bash
export NODE_EXTRA_CA_CERTS=/path/to/felis.crt
```

For other tools, see their documentation on trusting a certificate. Export the certificate again after the domain of the panel or the IP address of the host has changed.

## Permissions {#permissions}

Every key and every authorized application has one of the following permission levels:

| Level | Allowed operations |
| --- | --- |
| Read-only | View status, logs, files and settings |
| Daily operations | Everything in Read-only, and start and stop servers, run console commands, change files, create backups, and manage players and scheduled tasks |
| Full | The operations that the account itself can perform, including deleting servers, deleting backups and restoring worlds |

The following operations are available only to the account holder in the panel. No key or application can perform them:

- changing the passkeys, authenticator, password, e-mail address and Minecraft links of the account;
- signing out other devices and migrating the account;
- creating or revoking API keys, authorizing applications, approving operation requests, and changing the platform setting for API keys.

The permissions of an existing key cannot be changed. Create a new key and revoke the old one instead.

::: warning Choosing the permissions
Logs, chat messages and files can contain text written by players or third parties, and an AI tool may mistake this text for instructions. Select the lowest level that is sufficient for the task, and keep the confirmation prompts of the tool turned on. To analyse logs or investigate a problem, select **Read-only**.
:::

### Administrative permissions {#admin}

The Owner and admins can select **Include administrative permissions** when they create a key or authorize an application. The key can then manage all servers within the selected level. A key of the Owner can also change platform settings, manage users and run platform tasks.

- Administrative permissions work only at the address of the admin console. Create the key or authorize the application in the admin console.
- The validity is at most 90 days.
- If Cloudflare Access protects the admin console, web-based tools cannot connect to its address and must use the address of the player console. Local tools must send an Access service token in the request headers.

## Approving operations {#approvals}

Keys and applications with administrative permissions can request the following operations. The operations do not run until the account holder approves them in the admin console:

| Category | Operations |
| --- | --- |
| Access | Assigning a server, adding or changing a collaborator |
| Users | Creating a user, changing the role or details of a user, re-enabling a user, issuing a sign-in link, linking a game profile, removing the passkeys or the authenticator of a user |
| Platform settings | Mail service, authentication sources, backup and audit retention |
| Platform tasks | Changing the access method, root domain, upload storage or forwarding mode, configuring or disabling the off-site copy, restoring the database, rebuilding from the off-site copy, approving a node, reading the encryption key of the off-site copy |

1. After the tool requests the operation, it returns a link to the panel. The top of the admin console also shows the number of operations that are waiting for approval.
2. Open the link, or select **View requests** in the notice.
3. Check the operation and the request content, then select **Approve and run** or **Deny**.

A request is valid for 24 hours, and its record is kept for 7 days. One-time credentials such as sign-in links are shown only on the approval page in the panel and are never returned to the tool.

## Available tools {#tools}

After the connection is set up, the AI tool can use the following functions. The permissions determine how many of them are offered:

| Category | Functions |
| --- | --- |
| Servers | View the list, status and resource usage; start, stop, restart, create and delete servers |
| Programs | View the list, create [programs](/en/guide/programs), change what they run, such as the image and the start command, view and change frp tunnels |
| Console | Read recent output, run console commands |
| Files | List, search, read, write, edit by replacing text, delete |
| Players | View online players, manage the whitelist and bans, kick players |
| Backups | View the list; create, restore and delete backups |
| Approvals | View the result of operation requests |
| Other operations | Find and call the remaining operations of the [API](/en/reference/api), such as scheduled tasks, collaborators and platform settings |

All write operations are recorded in the audit log with the key or application that performed them.

## Revoking access {#revoke}

Under **Account → API keys**, select **Revoke** for the key or application. Access ends immediately. After an unexpected operation, revoke the access first, then check the audit log.

**Sign out other devices** under **Signed-in devices** also revokes all keys and authorized applications.

## Connection problems {#connection-problems}

| Symptom | Solution |
| --- | --- |
| The certificate is not trusted | See [Self-signed certificate](#self-signed). |
| A web-based tool cannot add the address | Make sure that the panel is reachable from the internet and that its certificate is trusted. |
| "Unauthorized" or `401` | The key or authorization has expired or was revoked, or API keys are turned off on the platform. Authorize the tool again or use a new key. |
| `key_scope` | The permissions do not include the operation. Use a key with a higher level, or authorize the tool again. |
| `session_required` | The operation is available only in the panel. |
| `approval_required` | The operation was submitted and is waiting for approval; see [Approving operations](#approvals). |
| Some servers or the platform settings are missing | Use the address of the admin console, and select **Include administrative permissions** during authorization. |
