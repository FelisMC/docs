---
title: Platform settings and audit log
description: Runtime mode, mail service, limits on running servers, backup retention, API keys, branding, and the audit log.
---

# Platform settings and audit log {#platform-settings}

The platform settings are under **Platform → Platform settings**. Only the platform Owner can change them. They are divided into these tabs:

| Tab | Settings |
| --- | --- |
| General | [Runtime mode and optional components](#runtime-mode), [Branding](#branding), [Default interface language](#default-language) |
| Player entry | [Player entry policy](/en/guide/player-entry#entry-policy), [Startup and wake policy](#wake-policy), [Global blacklist](/en/guide/player-entry#blacklist) |
| Notifications and retention | [Mail delivery](#mail-relay), [Monitoring heartbeat](#heartbeat), [Backup and audit retention](#retention) |
| Access and security | [Access and domain](/en/operations/access), [Upload storage](/en/operations/storage#upload-storage), [Game proxy](/en/guide/requirements#proxy-heap), [Credential rotation](/en/reference/configuration#rotate-credentials), [System server completion](#access-security), [API keys](#api-keys) |
| Distributed | [Managing nodes](/en/guide/distributed#node-operations) |

If somebody else has changed the same setting during editing, saving is refused, and the setting must be reloaded before it is edited again.

## Runtime mode {#runtime-mode}

| | Team operations (default) | Community hosting |
| --- | --- | --- |
| Suitable for | Servers created and managed centrally by admins | Players who own and manage their own servers |
| Who can sign in to the panel | The Owner, admins, and the owners and collaborators of servers | All players |
| Regular users can create or claim servers | No | Claiming is available. Creating is off by default and is [turned on](/en/guide/administration#self-service) under **Users → Self-service servers and default quota**. Both are subject to [quotas](/en/guide/administration#quotas) |
| Submitting modpacks | Owners and collaborators of servers only, when **Allow member submissions** is on; admins always | Yes, when **Allow member submissions** is on; admins always |
| [Require panel account linking](/en/guide/player-entry#web-login) | Off by default | On by default |
| Reclaiming worlds nobody plays | Never | Servers nobody has joined for 15 days in a row are archived and released, except protected servers; see [World cleanup](/en/operations/backup#world-cleanup) |

To change the mode:

1. Open **Platform settings → General** and choose the mode under **Runtime mode and optional components**.
2. Select **Save mode & components**.
3. In the confirmation dialog, keep the preselected options, which adjust the entry requirement to the new mode, and select **Confirm switch**. If the option is cleared, **Require panel account linking** keeps its present setting.

::: warning Before switching to Community hosting
After the switch, any player with a linked Minecraft account can claim a server that has no owner. The claimant takes over the world, files and console of the server; previous collaborators are removed and scheduled tasks are turned off. [Turn on protection](/en/guide/servers#permissions) before the switch for servers that must stay with the admins.
:::

The change takes effect immediately. Existing servers, worlds, ownership and quotas are kept. After a switch to Team operations, regular users who have no role on any server can no longer sign in to the panel. After a switch to Community hosting, servers that nobody has joined for 15 days are archived and released once the notice period (3 days by default) has passed.

With **Require panel account linking** on in Team operations mode, new players enter the game after they submit the binding code. An account is created for them, but it cannot sign in to the panel.

### Optional components {#optional-components}

| Setting | Description |
| --- | --- |
| Dedicated lobby server | When on, players can choose a server and wait for it to start on a Paper lobby server, which uses about 800 MB of additional memory. Players whose address matches no server enter the lobby if no default destination is set; players who connect with the address of a server enter that server directly. To send all players to the lobby first, select **Lobby** on the **Player entry** tab. When off, the lightweight login space is used; before saving, confirm **Turn off the lobby?** with **Turn off and save**. For the effects, see [Lobby](/en/guide/player-entry#lobby). Turning it on for the first time requires accepting the Minecraft EULA. |
| Custom container images | Turns on the [image whitelist, builds and reviews](/en/guide/images). The platform then downloads the tools needed for builds automatically. Builds started before the download has finished stay on **Building** and fail after the time limit (30 minutes by default); to follow the download, see [mirror-build-tools](/en/reference/cli#mirror-build-tools). When it is turned off, servers that already use a custom image keep running. |
| Allow member submissions | Allows signed-in regular users to upload modpacks, which are built after review by an admin. The switch is under **Admin → Images & builds → Submissions**. Admins and the Owner can always submit. |

## Mail service {#mail-relay}

The mail service sends sign-in codes, alert e-mails and [server notifications](/en/guide/server-settings#notifications). Without it, users can still sign in with a passkey, TOTP, a password or a binding code from the game, but no alerts are sent.

1. Get the SMTP address, port, user name and password from the mail provider. Most providers require a separately created app password.
2. Open **Platform settings → Notifications and retention → Mail delivery** and fill in the fields:

   | Field | Value |
   | --- | --- |
   | Server host | For example `smtp.example.com` |
   | Port | 587 (recommended), 465, 25 or 2525 |
   | Sender address | An address that the provider allows for this account, without a display name |
   | User name, Password | The SMTP account. QQ Mail, 163 Mail, Gmail and similar services need an authorization code (app password). An empty password field keeps the current password; enter it again when the server host, port or user name changes |
   | Hourly mail cap | At or below the limit of the provider. 120 messages if left empty. Codes, account notices and server notifications are counted together |
   | Require an encrypted connection | Keep this on. Turn it off only for a mail server in a trusted internal network |

3. Select **Check and save**. The system sends a test message to the sender address. When it has been sent, the settings are saved and take effect immediately.
4. Verify the e-mail address of the Owner under **Account → Email Verification**. Alerts are sent only to an Owner whose address is verified.
5. Return to **Mail delivery**, select **Send test message**, and make sure that it arrives.

If saving fails, check the following:

| Error | Cause |
| --- | --- |
| The server cannot be reached | The address or port is wrong, or the cloud provider blocks outbound mail ports. Most cloud providers block port 25 by default; use 587 or 465. |
| Encryption fails | The port does not match the type of encryption, or the certificate of the mail server is invalid |
| Authentication fails | The user name or password is wrong, or an app password is required |
| The sender address is refused | The sender address has not been authorised at the provider |

For other mail issues, see [E-mails do not arrive](/en/operations/troubleshooting#mail-problems).

**Revert to install-time settings** deletes the mail settings saved in the panel. A normal installation has no install-time mail settings, so the platform then stops sending mail.

::: info Note
The SMTP password is stored in plain text in the platform database, and is also contained in the database backups on the host. Use a dedicated mailbox, and store backups copied off the host in a safe place.
:::

## Startup and wake policy {#wake-policy}

These settings are under **Player entry → Startup and wake policy** and take effect as soon as **Save and apply** is selected:

| Setting | Description |
| --- | --- |
| Running server limit | 0–10000; `0` means no limit. Once the limit is reached, no further servers can be started, whether from the panel, by joining players or by schedules. Lowering the limit does not stop running servers. |
| Wake cooldown | 0–3600 seconds, 30 by default; `0` means no limit. The shortest time between two wakes of the same server. |

If the host is short of memory, a server waits until memory is released, even if the limit has not been reached.

## Monitoring heartbeat {#heartbeat}

If the whole host goes down, Felis cannot send an alert itself. An external service can watch for this: Felis requests a given address every 5 minutes, and when the requests stop, the service notifies the administrator.

1. Create a check with a period of 5 minutes at a monitoring service such as [Healthchecks.io](https://healthchecks.io), and copy its address.
2. Open **Platform settings → Notifications and retention → Monitoring heartbeat**, enter the address and save it.

Treat the address like a key. Once saved, only its protocol and host name are shown. After removing the address, also pause the check at the monitoring service. For details, see [External heartbeat](/en/operations/monitoring#heartbeat).

## Backup and audit retention {#retention}

These settings are under **Notifications and retention → Backup and audit retention** and take effect when **Save retention settings** is selected:

| Group | Field | Range | Default |
| --- | --- | --- | --- |
| Manual backups | Kept per server | 1–100 | 5 |
| | Days kept | 1–3650 | 30 |
| | Minutes between two backups | 0–1440; `0` means no limit | 10 |
| Automatic backups and task backups | Automatic backup interval (hours) | 0–720; `0` turns them off | 24 |
| | Automatic backups kept | 1–100 per server | 7 |
| | Task backups kept | 1–100 per server | 7 |
| | Days kept | 1–3650 | 90 |
| Store and audit | Days a removed world's archive is kept | 1–3650 | 90 |
| | Backup store cap (GiB) | `0` means no limit | 0 |
| | Days audit rows are kept | 30–3650; `0` keeps them forever | 365 |

How a change affects existing backups:

- A shorter number of days applies only to backups created afterwards. A longer one also extends existing backups.
- After the number of backups kept has been lowered, each server deletes its surplus backups when it creates the next backup of the same kind.
- Setting a backup store cap does not delete existing backups right away. When the cap is reached, manual backups of regular users and task backups are paused, and an automatic backup is created only for a server that already has its full number, where it replaces the oldest one. At the cap, the platform also deletes older backups, including manual ones, before it archives a world that is about to be removed; see [Backup store cap](/en/operations/backup#retention). The cap is divided equally among the users who own a server or have backups; admins are not limited.

To free disk space immediately, see [Freeing disk space](/en/operations/storage#free-space).

## API keys and authorized applications {#api-keys}

When this setting is on, users can create API keys for scripts and authorize [AI tools](/en/guide/mcp) to run operations as their account. It is off by default.

1. Open **Platform settings → Access and security → API keys** and turn on **Allow users to create API keys and authorize applications**.
2. Select **Save API key setting**.
3. Users [create a key](/en/guide/account#api-keys) under **Account → API keys**, or start the authorization from an AI tool.

When the setting is turned off, all existing keys and authorized applications stop working immediately. When it is turned on again, those that have not expired or been revoked work again.

Admins and the Owner can select **Include administrative permissions** for a key or an application, which can then call the management API; see [Administrative permissions](/en/guide/mcp#admin). Sensitive operations run after approval in the panel; see [Approving operations](/en/guide/mcp#approvals).

## Branding {#branding}

These settings are under **General → Branding**. Visitors see them the next time the panel loads:

| Setting | Description |
| --- | --- |
| Panel name | Up to 40 characters. Felis is shown if it is empty |
| Logo | Shown in the sidebar, the top bar and the sign-in page; at most 256 KiB |
| Sign-in background image | At most 2 MiB |
| Sign-in notice | Up to 1000 characters of plain text, shown above the sign-in card |
| Show “Powered by Felis” | Shows a credit link on the sign-in page and at the bottom of the sidebar. On by default |

Images must be PNG or WebP files, and a PNG may be at most 4096 pixels wide and high. An uploaded image is saved immediately. For the other settings, select **Save branding settings**.

## Default interface language {#default-language}

Under **General → Default interface language**, choose **Follow browser language**, 简体中文 or English for users who open the panel for the first time. The language that a user chooses takes precedence. It can also be changed on the sign-in page and in the setup wizard. With **Follow browser language**, the panel is shown in English if the browser language is not supported. Notification e-mails always contain both Chinese and English.

## Access and security {#access-security}

Actions on the **Access and security** tab restart the panel or the game proxy. The panel is briefly unavailable after a change of the access method, the domain or the upload storage. A change of the domain or of the game proxy memory, or a switch between **Direct access** and another access method, also disconnects all online players, who can rejoin shortly afterwards. Only one action can run at a time, and its progress and log are shown on the page.

**System server completion** creates a missing login space or lobby again, and sets the default idle action for servers that have none; see [A system server is missing](/en/operations/troubleshooting#system-servers-missing).

## Audit log {#audit-log}

Felis records management actions and sensitive actions, including the creation, backup and deletion of servers, changes to files, schedules, changes to platform settings, and refused sign-ins.

### Searching the records {#audit-browse}

Open **Platform → Audit log**. The latest records are shown first. The following filters can be combined:

| Filter | How it matches | Example |
| --- | --- | --- |
| Actor | Contains the text | `alice` |
| Action | All or part of a name shown in the table, or the start of an action code | Stop, `file.delete`, `server.` (creating, changing, restarting and deleting servers) |
| Target | Matches exactly | Server ID, node name, username |
| From, Until | In the time zone of the browser | |
| Keyword | Searches the actor, action, target and parameters | `op.` |

Common actions:

| To find | Action |
| --- | --- |
| Who deleted or changed files | `file.` |
| Who created, assigned or deleted servers | `server.` |
| Who started or stopped a server | `wake`, `stop`, `emergency_stop` |
| Backups created, downloaded or deleted | `backup.` |
| Changes to platform settings | `platform.`; `smtp.` for the mail service, `auth_sources.` for authentication sources |
| Refused sign-ins | `auth.` |

Select a record to see the client address, the browser and the parameters. Records of changes show the values before and after. The time of a record is the time of the action. Records of user operations include the username; some records left by older versions hold only the account ID.

In the records of file operations, the parameter `state` describes the result: `started` means that a background operation was started, whose result is shown under **Background operations** on the **Files** tab; `unknown` means that the result could not be determined and the files may have changed. Records of downloads from a URL contain the address without its query and fragment.

### Export and retention {#audit-export}

Audit records are kept for 365 days by default; change this under [Backup and audit retention](#retention). To keep them longer, export them before they expire:

1. Open **Maintenance & Backups → Backups** and find **Audit log export**.
2. Choose the start and end dates and select **Download**. The file is in JSON Lines format, with one record per line.

They can also be exported on the host:

```bash
sudo felis db audit-export -since 2026-01-01 -until 2026-07-01 > felis-audit-2026h1.jsonl
```

The export includes the start date and excludes the end date. Dates are in UTC.
