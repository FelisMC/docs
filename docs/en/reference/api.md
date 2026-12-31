---
title: API reference
description: The faces, authentication, access tiers, shared behaviour and main endpoint groups of the Felis HTTP API.
---

# API reference {#api}

This page describes the structure of the Felis HTTP API: its two faces, authentication, access tiers, the behaviour every operation shares, and the main endpoint groups. It is for readers who write scripts, build integrations or contribute to Felis. The parameters, request bodies and response schemas of each operation are defined in the OpenAPI document.

## Overview {#overview}

felis-api is served by the `felis` binary and runs two faces at once:

| Face | Callers | Where it is reached | Authentication |
| --- | --- | --- | --- |
| Internal face | The game proxy, the login space, image build jobs, file and export jobs, some `felis` commands on the host | The in-cluster ClusterIP Service `felis-api-internal`, port `8081`, plain HTTP | A per-caller service token; one-time tokens for job transfers |
| External face | The web panel, and scripts and AI tools that use an API key | The panel hostnames: the player console `console.<root_domain>` and the operator console `op.console.<root_domain>` | The `__Host-felis_session` session cookie or an API key; `/mcp` accepts an API key or an application authorization |

The external face is served through the NodePort Service `felis-api` (port `443`), behind the access method chosen at install time; the panel pages and the API share the same host. The internal face is never wrapped in Zero Trust and is never published on a node's external address. The network policies of game servers block access to it, with the login space as the only exception; image build jobs reach it through their own egress policy; the game proxy reaches it from the host through the ClusterIP. See [Access and domains](/en/operations/access#access-methods) for the access methods.

The complete OpenAPI 3.1 document is published at [/openapi.yaml](/openapi.yaml) and describes both faces. It uses these extension fields:

| Field | Where | Meaning |
| --- | --- | --- |
| `x-felis-face` | Every operation | The face it belongs to: `internal`, `external`, or both (such as `/healthz`) |
| `x-felis-tier` | Every operation | The access tier, see [Access tiers](#access-tiers) |
| `x-felis-key` | External operations that take a signed-in account | Whether an API key may call the operation and the permissions it needs, see [Key permissions](#key-scopes) |
| `x-felis-callers` | Internal operations | The service-token callers allowed to call the operation |
| `x-felis-setup-allowed` | External operations | Operations an account still in first-run setup may call, see [Setup lockdown](#setup-lockdown) |
| `x-felis-common-responses` | Document root | Responses any operation can give under a stated condition, not repeated under each operation |

The server URLs in the document use the placeholder domain `example.test`. In a deployment, the external face lives under the panel hostnames and the internal face is reachable only inside the cluster.

## Authentication {#authentication}

### Service tokens {#service-tokens}

The internal face authenticates with `Authorization: Bearer <service-token>`. Each caller holds its own token, and each operation accepts only the callers listed in `x-felis-callers`:

| Caller | Secret (`felis` namespace) | Used by | Reaches |
| --- | --- | --- | --- |
| `velocity` | `felis-service-token` | The game proxy plugin | The server list, wake, claim, status, join events, the lobby menu, staff login approval, account linking, the blacklist, the player entry policy |
| `limbo` | `felis-limbo-token`, with a replica in the `minecraft` namespace | The login space | Binding codes, link status, the blacklist, the player entry policy |
| `build` | `felis-build-token`, with a replica in the `felis-build` namespace | Image build jobs | A submission's build context |
| `ops` | `felis-ops-token` | The **Back up worlds now** task that felis-api runs | World backups, world restores |
| `mod` | `felis-mod-token` | The account link mods of servers outside the cluster | Binding codes; these codes cannot sign in to an existing account |

A missing or invalid token returns `401`; a valid token for a caller the operation does not list returns `403 wrong_caller`. The audit log records internal calls with the source `internal:<caller>`. The chart generates the tokens at first install and keeps them on upgrade; see [Rotating credentials](/en/reference/configuration#rotate-credentials) for replacing them.

### Sessions {#sessions}

The external face accepts the session cookie `__Host-felis_session` or an API key; the latter is described in [API keys](#api-keys). The cookie is `HttpOnly`, `Secure` and `SameSite=Lax`, and its `__Host-` prefix keeps it valid only for the host that issued it, so an operator console session is never sent to the player console. The server stores only the SHA-256 digest of the cookie.

Sessions are issued by these sign-in methods:

- passkey sign-in;
- email code sign-in;
- TOTP authenticator code sign-in;
- password sign-in for the Owner account;
- in-game binding code sign-in;
- staff login (started on the operator console and approved by a staff member who is in the game);
- the setup token in the first-run setup link (used to initialize the first Owner).

A session lasts 12 hours and renews while in use: a request carrying the session extends its expiry to 12 hours later, at most once a minute. A session left unused for 12 hours expires and requires signing in again.

When the installation sits behind Cloudflare Access, whether felis-api verifies the Access token on operator console requests is described in [Using Cloudflare Tunnel](/en/operations/access#cloudflare). The endpoints that start a sign-in or submit a credential are rate-limited per source address, at 20 requests per minute, and per sign-in identifier; an identifier spends the same quota whether or not an account exists for it. Over the limit they return `429 rate_limited` with a `Retry-After` header. `POST /api/v1/auth/options`, which reports the available sign-in methods, is outside this limit. Each source network also has an hourly share of sign-in codes; once it is spent, requests for codes return `429 mail_rate_limited`.

### API keys {#api-keys}

An API key lets a script call the external face as the account that created it. The request header takes the form `Authorization: Bearer felis_pat_…`:

```bash
curl -H "Authorization: Bearer $FELIS_API_KEY" https://console.example.com/api/v1/me/servers
```

- **Availability**: the Owner must turn API keys on in the platform settings before keys can be created or used. The setting is off by default; see [API keys and authorized applications](/en/guide/platform-settings#api-keys). When it is turned off, every existing key stops working immediately. When it is turned on again, keys that have neither expired nor been revoked work again.
- **Identity**: a key represents the account that created it. A request that carries both a session cookie and an API key returns `401`.
- **Permissions**: the request that creates a key must set `scope` to `read`, `operate` or `full`; see [Key permissions](#key-scopes).
- **Validity and limit**: every key must have an expiry; an ordinary key can last at most 365 days. Each account can hold up to 10 keys.
- **Revocation with sessions**: when a user signs out other devices, or the Owner or an Admin revokes all of that user's sessions, every key and application authorization of the account is revoked as well. All keys and application authorizations also stop working after the database is restored from a backup.
- **Admin keys**: Admins and the Owner can set `admin: true` when they create a key. An admin key holds administrative permissions only on the operator console domain. It must have a validity period of no more than 90 days.
- **Storage and audit**: the creation response returns the plain-text key once; the server stores only its SHA-256 digest. The audit log records the source as `api_key:<prefix>`, where the prefix is the first 18 characters of the key.
- **Cross-site checks**: requests made with an API key are not subject to the [cross-site write](#common-behaviour) check.

### Key permissions {#key-scopes}

Each operation that takes a signed-in account states in `x-felis-key` when an API key may call it. The permissions build on each other: `full` includes `operate`, and `operate` includes `read`.

| Value | Keys that may call the operation |
| --- | --- |
| `read` | Every key |
| `operate` | Keys with `operate` or `full` |
| `full` | Keys with `full` |
| `approval` | Keys with `full`; the account holder must approve the request before it runs |
| `partly-approval` | Keys with `full`; the account holder must approve some of the requests, as stated in the description of the operation |
| `session` | None, see [Session-only operations](#session-only) |

A key with insufficient permissions receives `403 key_scope`. These permissions only limit which operations a key may call; the checks of the access tier and of server ownership apply as well.

### Approval of operations {#approvals}

When a key calls an operation that needs approval, the operation does not run. The response is `403 approval_required`, and its error object carries `approval`:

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

Once the account holder opens `url` in the panel and approves the request, the platform runs the request as it was stored. The caller reads the state and the result from `GET /api/v1/account/approvals/{id}`.

- A request is valid for 24 hours, and its record is kept for 7 days.
- Sending the same request again while it waits returns the same approval.
- A key can have up to 10 requests waiting for approval; beyond that the response is `409 approval_limit`.
- The key and the account are checked again at approval: a request does not run if its key has been revoked or the account has lost the permission.
- One-time credentials in a result, such as sign-in links, are shown only in the panel and are left out of the answer to the caller.

### Application authorization {#oauth}

Applications such as AI tools can obtain an access token through the OAuth 2.1 authorization code flow (PKCE with `S256`) without an API key. See [AI tools (MCP)](/en/guide/mcp#authorize) for its use.

| Path | Purpose |
| --- | --- |
| `/.well-known/oauth-protected-resource/mcp` | Metadata of the protected resource |
| `/.well-known/oauth-authorization-server` | Metadata of the authorization server |
| `POST /api/v1/oauth/register` | Dynamic client registration |
| `/authorize` | The authorization page in the panel |
| `POST /api/v1/oauth/token` | Exchanges an authorization code or a refresh token for an access token |

An access token is valid for 1 hour and only for `/mcp` on the panel hostname that issued it; other endpoints answer it with `401`. A refresh token is replaced each time it is used. Permissions, administrative permissions, validity, revocation and approval follow the same rules as API keys. Each account can authorize up to 20 applications.

### Access tiers {#access-tiers}

The `x-felis-tier` of each operation takes one of these values:

| Tier | Face | Requirement |
| --- | --- | --- |
| `public` | Internal, external | No authentication. Covers the health checks, metrics, the sign-in endpoints and sign-out |
| `service` | Internal | A valid service token whose caller is listed in `x-felis-callers` |
| `app` | External | Any signed-in account or API key. Operations on a server also check its ownership |
| `admin` | External | A session or an admin key of an Admin or the Owner that arrives through the operator console hostname |
| `owner` | External | A session or an admin key of the Owner that arrives through the operator console hostname |

The operator console is open to staff only: any request from a User session on the operator console hostname returns `403 forbidden`. An Admin or the Owner signed in through the player console hostname has `app`-tier access only. See [Roles](/en/guide/administration#roles) for the roles.

### Session-only operations {#session-only}

The following operations accept a signed-in session only; a request made with an API key returns `403 session_required`:

- Creating, listing or revoking API keys, and changing the platform switch for API keys.
- Authorizing applications, and approving or denying requests that need [approval](#approvals).
- Adding, removing or changing the account's own sign-in methods, e-mail address and game profile links.
- Revoking the account's own sessions, and migrating the account.

### Setup lockdown {#setup-lockdown}

An account still in first-run setup (for example, a new Owner who has not verified an email address yet) may call only the operations marked `x-felis-setup-allowed`; every other operation returns `403 setup_required`. The restriction ends when the setup wizard is complete; see [Completing the setup](/en/guide/deployment#setup-wizard).

## Shared behaviour {#common-behaviour}

The following applies to every operation and is not repeated under each one in the OpenAPI document:

- **Response headers**: every response carries `X-Request-Id` (a well-formed inbound value is kept), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` and `Content-Security-Policy: default-src 'none'`. `Strict-Transport-Security` is added when the request came through the TLS edge (`X-Forwarded-Proto: https`).
- **Error format**: error responses use `{"error": {"code": "...", "message": "...", "request_id": "..."}}`. `code` is a stable machine-readable code; `request_id` matches `X-Request-Id` and locates the matching entry in the server log. The details of a `500` error are written only to the server log.
- **Temporary unavailability**: any operation can return `503 platform_unavailable` while the Kubernetes API or the database does not answer; file operations return `503 node_disk_full` while the disk of the server's node is full. Both carry a `Retry-After` header with the suggested wait. A write that receives `platform_unavailable` may already have taken effect; read the current state before repeating it.
- **Routing**: a path no operation serves returns `404 not_found`; a path served under other methods returns `405 method_not_allowed` with an `Allow` header.
- **Cross-site writes**: a POST, PUT, PATCH or DELETE that a browser sends from another site returns `403 cross_site` before authentication. The request counts as cross-site when `Sec-Fetch-Site` is `same-site` or `cross-site`, or when the host in `Origin` differs from the request's host. Callers that send neither header, such as plugins and scripts, are unaffected.
- **Request bodies**: a JSON body over 1 MiB returns `413 too_large`; an operation that takes a JSON body returns `415 unsupported_media_type` for any other `Content-Type`. A request body must keep arriving: after 30 seconds it has to average 16 KiB/s or the connection is closed.
- **Event streams**: the console and the build logs use Server-Sent Events and tag each line with `id:` (the line's log time in Unix nanoseconds). A client that reconnects with `Last-Event-ID` within the hour resumes right after that line. The server re-checks the caller every minute and ends the stream with `event: revoked` once the session or the access is gone. A stream also closes after 30 minutes and on server shutdown; the client reconnects.

## Endpoint groups {#endpoints}

The tables below list the main endpoint groups. `{name}` in a path is the server ID; see [Creating a server](/en/guide/create-server).

### Internal face {#internal-endpoints}

| Group | Path | Tier | Purpose |
| --- | --- | --- | --- |
| Health and metrics | `/healthz`, `/readyz`, `/metrics` | `public` | Liveness and readiness probes; Prometheus metrics. `/readyz` returns `503 not_ready` while the Kubernetes API is unavailable; during a database outage it stays ready and reports `db` as `unavailable`. `/healthz` belongs to the external face as well |
| Session verification | `/session/minecraft/hasJoined` | `public` | Multi-source session verification for the game proxy: asks the configured authentication sources in priority order, Mojang first |
| Server lifecycle | `/api/v1/servers`, `/api/v1/internal/servers/{name}/…` | `service` | Server list, wake, status, claim, readiness callback, join events, lobby menu data |
| Players | `/api/v1/internal/player/…` | `service` | Menu access decisions, the global blacklist |
| Account linking | `/api/v1/internal/account/…` | `service` | Binding codes, link status, account migration |
| Staff login | `/api/v1/internal/op-login/…` | `service` | Lists pending staff login requests and approves them in the game |
| Player entry policy | `/api/v1/internal/settings/entry-policy` | `service` | The game proxy and the login space read the current policy |
| Console addresses | `/api/v1/internal/console-urls` | `service` | The game proxy reads the player and operator console addresses, with the port the current access method needs |
| Build context | `/api/v1/internal/submissions/{id}/context` | `service` | Build jobs read a submission's contents |
| Host commands | `/api/v1/internal/servers/{name}/backup`, `…/restore` | `service` | World backups of running, hibernated or stopped servers; world restores during a host rebuild |
| Job transfers | `/api/v1/internal/file-uploads/{id}`, `/api/v1/internal/file-browser/{id}`, `/api/v1/internal/exports/{id}` | `public` | File and export jobs move data with a one-time token |

### External face {#external-endpoints}

| Group | Path | Tier | Purpose |
| --- | --- | --- | --- |
| Sign-in | `/api/v1/auth/…` | `public` | Passkey, email code, staff login, binding code, setup token, sign-out |
| Current user | `/api/v1/me`, `/api/v1/me/servers`, `/api/v1/me/server-quota` | `app` | Account details, the user's own servers and server quota; creating and changing their own servers within it |
| Server software | `/api/v1/software…` | `app` | Available cores, game versions, builds and the Java each needs |
| Account | `/api/v1/account/…` | `app` | Account linking, email, passkeys, sessions, API keys, account migration |
| MCP | `/mcp` | `app` | The MCP server for AI tools (Streamable HTTP), see [AI tools (MCP)](/en/guide/mcp) |
| Application authorization | `/api/v1/oauth/…`, `/.well-known/oauth-…` | `public`, `app` | See [Application authorization](#oauth) |
| Approvals | `/api/v1/account/approvals…` | `admin` | List, view, approve and deny the requests of keys and applications |
| Server actions | `/api/v1/servers/{name}/…` | `app` | Wake, stop, cancel a stop (`DELETE …/stop`), restart, claim, status, retirement, job records |
| Startup settings | `GET /api/v1/servers/{name}/startup-settings` | `app` | The server owner, collaborators at the **Manager** level and Admins read JVM arguments, server arguments, user environment variables and stop commands |
| Console and players | `/api/v1/servers/{name}/console`, `…/console/recent`, `…/command`, `…/access/…`, `…/allowlist` | `app` | The console event stream, the most recent output and RCON commands; whitelist, bans, kicks, OP, LuckPerms |
| Files | `/api/v1/servers/{name}/files…`, `…/file` | `app` | Browse, edit, upload (including chunked uploads), download, unzip, rename |
| Backups and exports | `/api/v1/backups`, `/api/v1/servers/{name}/backup`, `…/restore-backup`, `…/world/export`, `/api/v1/exports/…` | `app` | World backup list, backup now, restore, export and download |
| Schedules | `/api/v1/servers/{name}/schedules…` | `app` | Create, change, delete and run scheduled tasks |
| Programs | `/api/v1/programs…`, `/api/v1/programs/{name}/frp` | `app` | List, create and change programs; read and save frp tunnels. Starting, stopping, files, backups, schedules, collaborators and deletion use `/api/v1/servers/{name}/…`; operations that exist for game servers only return `409 not_for_programs`. See [Programs](/en/guide/programs) |
| My submissions | `/api/v1/me/submissions…` | `app` | Modpack submissions and uploads |
| Server administration | `POST /api/v1/servers`, `PATCH /api/v1/servers/{name}`, `/api/v1/fleet`, `/api/v1/nodes`, `/api/v1/servers/{name}/migrations…` | `admin` | Create and change servers, the platform-wide server list, execution nodes, server migration |
| Images and builds | `/api/v1/images`, `/api/v1/images/build…` | `admin` | The image whitelist; builds, build logs, cancellation, security scans and SBOMs |
| Submission review | `/api/v1/submissions…` | `admin` | Approve or reject submissions |
| User administration | `/api/v1/users…` | `owner` | Users, quotas, sessions, passkeys, game profile links |
| Platform settings | `/api/v1/settings/…`, `/api/v1/updates/…`, `/api/v1/platform/db-backup` | `owner` | Player entry policy, the global blacklist, wake and archive policies, the self-service default quota, heartbeat, failover, mail relay, authentication sources, the API key switch, update report, database backup status |
| Failover | `/api/v1/nodes/{node}/failover` | `owner` | Read the failover plan and fail over a lost node |
| Emergency stop | `POST /api/v1/servers/{name}/emergency-stop` | `owner` | Stop a server immediately |
| Platform tasks | See [Platform task endpoints](#platform-tasks) | `owner` | Change the access method, root domain and upload storage; backups and restores, the off-site copy, diagnostics, credential rotation, approving and fencing nodes, and more |

Some write endpoints can detect a change made after the data was read: platform settings, the maintenance window and user quotas use `revision` (a query parameter on the `DELETE` request that clears a user's quotas), server tags (`PUT /api/v1/servers/{name}/tags`) and startup settings use `base`, and server assignment (`POST /api/v1/servers/{name}/assignment`) uses `expected_owner_id`. When the submitted value does not match what is stored, the request returns `409` and the stored data stays unchanged. The OpenAPI document marks which of these fields are required; omitting an optional one skips the comparison.

A request that saves platform settings must contain every field the OpenAPI document marks as required. A player entry policy without `useLobby` or `requireAccountLink`, for example, or a wake policy without `maxRunningServers` or `wakeCooldownSeconds`, returns `400 bad_request`, and the stored settings stay unchanged.

### Server advanced settings {#server-startup-settings}

`GET /api/v1/servers/{name}/startup-settings` allows only that server's owner, its collaborators at the **Manager** level and Admins to read the four arrays `java_flags`, `args`, `env` and `stop_commands`. Each `env` item contains `name` and `value`; empty values are returned as empty strings. Platform-managed environment variables are excluded. These values do not appear in public server status or server lists. Environment variables may contain secrets; review them before granting the **Manager** level.

Server owners and collaborators at the **Manager** level update them through `PATCH /api/v1/me/servers/{name}`, and Admins through `PATCH /api/v1/servers/{name}`, using the same four fields. Omitting a field or passing `null` keeps its value; passing `[]` clears it. Clearing environment variables removes only user settings and preserves platform-managed values. All fields are validated before they are saved together. Invalid settings return `400 bad_startup_settings`. The body may carry a `base` object that gives, under the same field names (including `extraPorts`), the lists as they were read when the edit started; the whole request is refused when a stored list differs from it. This case and a concurrent change that cannot be merged return `409 conflict`; read the settings again before retrying. See [JVM and startup options](/en/guide/server-settings#startup-settings) for limits and when changes take effect.

### Additional ports {#server-extra-ports}

Owners and collaborators at the **Manager** level use `PATCH /api/v1/me/servers/{name}` and administrators use `PATCH /api/v1/servers/{name}` with an `extraPorts` array, for example `{"extraPorts":[{"protocol":"UDP","port":24454},{"protocol":"TCP","port":8123}]}`. Each entry accepts only `protocol` (`TCP` or `UDP`) and an internal `port` (1–65535). Up to five entries are allowed, with unique protocol/port pairs. Managed game, RCON and health-check TCP ports return `400 bad_extra_ports`. Clients cannot select external ports. Omitted or `null` values keep the current list; `[]` removes it. All fields are validated before being saved together, and changing ports while running does not restart the game.

Manager status and owned server-list rows can include `extraPorts`, with `protocol`, `port`, and a confirmed external `nodePort` plus a complete direct `address` when available. `extraPortsPending` indicates that application is not yet confirmed; unconfirmed external ports and addresses are not presented as valid mappings. Public status omits these fields. Addresses use the node's external IP rather than a Cloudflare Tunnel hostname.

When a server is given up or its owner's account is deleted, the extra ports, advanced startup settings, display name and notification settings are cleared, automatic stop, the start time limit and the handling of crashes and host restarts return to their defaults, the autostart policy returns to `ownerOnly`, and the platform waits for port removal to be confirmed; until then the server keeps its current ownership. The request that deletes an account does not wait for this cleanup; the cleanup job completes whatever remains. Claiming and assigning a server leave these settings unchanged. See [Extra ports](/en/guide/server-settings#extra-ports).

### Disk usage {#server-disk-usage}

Server status and lists return `disk` only to the server owner, its collaborators and administrators, and omit it before the first measurement; stopped servers can still report usage. The fields are:

| Field | Description |
| --- | --- |
| `usedBytes`, `limitBytes` | The last known usage and the quota, in bytes |
| `coverage` | What `usedBytes` covers: `complete` is the whole world volume; `partial` is an unfinished measurement, so the figure is a lower bound; `none` means no measurement has succeeded, and `usedBytes` is 0 |
| `sampledAt` | Time of the last complete measurement; of the first failed one while none has completed |
| `stale` | `true` when the usage is unconfirmed: the last measurement failed, the sample is older than 15 minutes, or usage has fallen below the quota after a cleanup and awaits confirmation by the platform |
| `unmeasured` | Present, with the value `true`, only while failed measurements block startup |

`diskFull` indicates that the disk state blocks startup; it is `true` both when usage reaches the quota and when failed measurements block startup. Public status may include this flag without disclosing usage. Use `diskFull` to determine whether startup is blocked.

Start and restart endpoints return `409 disk_full` while `diskFull` is `true`; the message names the last measured usage and the quota in bytes. The block for a full quota is released when a new complete measurement is below the quota. After three failed measurements in a row it is also released when the last known usage is below 90% of the quota; at 90% or more, or when no measurement has ever succeeded, startup stays blocked. Normal stops, file management and downloads remain available. See [Disk quota](/en/guide/server-resources#disk-quota) for measurement rules and update delays.

### Limits of a running server {#server-running-limits}

`cpu` and `memory` are the saved resource limits. A running server keeps the limits it started with until it restarts; while they differ, the server status includes `runningCpu` or `runningMemory` with the limit currently in force. A `runningCpu` of `0` means that no CPU limit applies.

### Platform task endpoints {#platform-tasks}

All platform task endpoints belong to the external face and have the tier `owner`. felis-api changes the cluster through the Kubernetes permissions granted to its ServiceAccount; database tasks and most off-site copy tasks run in Jobs that felis-api creates. See [Platform tasks](/en/reference/architecture#platform-tasks). The panel location of each operation is listed in the [Operations overview](/en/operations/#panel-host-operations).

| Method and path | Purpose |
| --- | --- |
| `GET /api/v1/platform/host` | Platform overview: version, root domain, access method, upload storage, scheduled tasks, alerts, database backups, off-site copy, and the memory and disk figures the watchdog recorded |
| `POST /api/v1/platform/host/quiet` | Pause alert mail until `until`, at most 7 days ahead; `null` resumes it |
| `POST /api/v1/platform/host/ignore` | Ignore one watchdog check or stop ignoring it |
| `POST /api/v1/platform/offsite/key` | Read the off-site encryption key the platform keeps; recorded in the audit log. Returns `404` when the platform keeps no key |
| `GET /api/v1/platform/audit-export` | Export the audit log |
| `GET /api/v1/settings/node-control` | List platform tasks; the `actions` field lists the operations this installation supports |
| `POST /api/v1/settings/node-control/tasks` | Start a platform task |
| `GET /api/v1/settings/node-control/tasks/{id}` | Read a task's stage, error and execution log |
| `GET /api/v1/settings/node-control/tasks/{id}/artifact` | Download the file a task produced, such as a support bundle |
| `POST /api/v1/settings/node-control/tasks/{id}/retry` | Create a new attempt from a failed task |

The first two `POST` endpoints return `503 node_control_unavailable` while the watchdog is not enabled.

The request body that starts a task has these fields:

| Field | Description |
| --- | --- |
| `action` | The operation, see the table below |
| `confirmMaintenance` | Must be `true` for operations that disconnect players, restart the panel or replace data |
| `name` | The node name for node operations |
| `params` | The operation's own inputs, kept with the task, such as a domain or a mode |
| `secrets` | Credentials the operation needs, such as bucket keys or a Cloudflare Tunnel token. They are written only to the matching Secret, are never stored with the task and are never returned; `secretNames` in the task record lists only which credentials the task was started with. The retry endpoint takes no credentials: for a task that was started with some it returns `400 bad_request`, and the task has to be started again with the credentials |

The supported operations are:

| Group | `action` |
| --- | --- |
| Access and storage | `connection-configure` (access method), `domain-check`, `domain-set` (root domain), `storage-configure` (upload storage) |
| System settings | `host-settings` (time and number of database backups, memory of the game proxy), `server-forwarding` (forwarding mode), `converge` (system server completion), `rotate-token` (credential rotation) |
| Backups | `backup-now` (back up worlds now), `db-backup`, `db-verify`, `db-delete`, `db-restore` (database backups) |
| Off-site copy | `offsite-configure`, `offsite-disable`, `offsite-sync`, `offsite-list`, `offsite-check-key`, `offsite-take-over`, `restore-host` (rebuild from the off-site copy) |
| Diagnostics | `doctor` (health check), `support-bundle` (support bundle) |
| Nodes | `approve`, `fence`, `unfence` |

The other operations in the interface definition are not supported in a cluster install. The `actions` field lists the operations that are available; for example, the `db-` operations are unavailable when the scheduled database backup is disabled.

A task record carries `state` (`running`, `succeeded`, `failed`), `stage`, `error`, the execution `log` once the task has finished, the data the operation reports in `result`, and `artifact` when it produced a file. After felis-api restarts, the 20 most recent tasks are kept, each with the last 16 KiB of its log. One task runs at a time: starting another while one runs returns `409 node_operation_busy`, and starting an operation this installation does not support returns `409 host_action_unsupported`.
