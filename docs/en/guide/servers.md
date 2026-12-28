---
title: Server overview
description: The server list and the server page, tags and batch actions, and the permissions of each role.
---

# Server overview {#servers}

Each Minecraft server in Felis has its own files, memory limit and address. The **Servers** page lists all servers; select one to open its server page.

## Server page {#server-page}

The top of the page shows the status and address of the server, with buttons such as **Wake**, **Stop** and **Restart**. The other features are divided into tabs:

| Tab | Features | Details |
| --- | --- | --- |
| Console | Live log, sending commands | [Console and logs](/en/guide/console) |
| Monitoring | CPU, memory and disk usage, activity | [Performance and resources](/en/guide/server-resources#resource-usage) |
| Files | Upload, download, edit, compress and extract files, edit `server.properties` | [File manager](/en/guide/files), [server.properties](/en/guide/game-settings) |
| Plugins and mods | Upload, disable and delete JARs | [Plugins and mods](/en/guide/plugins) |
| Players | Online players, whitelist, ban list and wake list | [Whitelist, operators and bans](/en/guide/server-players) |
| Backups | Create, restore and download backups | [Backups and restore](/en/guide/server-backups) |
| Schedules | Run commands, restarts and backups on a schedule | [Scheduled tasks](/en/guide/schedules) |
| LuckPerms | Edit LuckPerms permissions | [LuckPerms permissions](/en/guide/server-players#luckperms) |
| Settings | Name, server software, memory, storage, idle handling, extra ports and collaborators | [Server settings](/en/guide/server-settings) |

The tabs shown depend on the permissions of the current account; see [Permissions](#permissions).

## Server list {#server-list}

Admins see all servers. Other accounts see the servers they own, collaborate on or can claim. The list can be searched, filtered by status, and sorted by name, status or number of players online. The search also accepts a full join address. Returning from a server page keeps the search, filters, order and page.

### Servers per page {#page-size}

The list shows 10 servers per page by default. **Servers per page** can be changed to 20, 50 or 100. The choice is stored in the current browser.

### Tags {#tags}

Tags group servers. On the **Settings** tab of a server, type a tag in the **Tags** row, press Enter or type a comma to add it, then select **Save Config**. When tags exist, a **Tags** button appears above the server list; open it and select a tag to filter by it. When several tags are selected, only servers that have all of them are shown.

- A server can have up to 6 tags. A tag has 1 to 20 characters and cannot contain commas or control characters.
- Tags that differ only in letter case are the same tag, and the first spelling is kept.
- Tags are visible to the server owner, collaborators and admins, and are edited by accounts that can [change settings](#permissions). They are cleared when the server is given up, and kept when it is assigned to another account.
- System services such as the login space and the lobby cannot have tags.

### Start, stop or restart several servers {#batch}

1. Select the check boxes of the servers, or the check box in the table header to select all servers on the page.
2. In the bar that appears above the list, select **Wake**, **Stop** or **Restart**.
3. For **Stop** and **Restart**, review the servers that have players online in the confirmation dialog, then confirm.

The servers are processed one by one in list order. When all have been submitted, the result of each submission appears below the bar, and the status in the list shows the progress; servers whose submission failed stay selected and can be tried again. Each server follows the same rules as a single action. Giving up and deleting servers are not available as batch actions, and system services cannot be selected.

## Permissions {#permissions}

Each server has one owner: the account that created it, claimed it or was assigned it. Other accounts can be added as [collaborators](/en/guide/collaborators) with the level **Operator** or **Manager**. Admins and the platform Owner can manage all servers; see [Roles](/en/guide/administration#roles).

| Action | Operator | Manager | Server owner | Admin |
| --- | :---: | :---: | :---: | :---: |
| Start, stop, restart, resume | ✓ | ✓ | ✓ | ✓ |
| View logs, monitoring and disk usage | ✓ | ✓ | ✓ | ✓ |
| Send console commands | ✓ (except `op`, `lp` and other permission commands) | ✓ | ✓ | ✓ |
| Kick and ban players, manage the whitelist and the wake list | ✓ | ✓ | ✓ | ✓ |
| View the list of backups, back up now | ✓ | ✓ | ✓ | ✓ |
| Restore, download, export and delete backups | — | ✓ | ✓ | ✓ |
| Files, plugins and mods, schedules, LuckPerms | — | ✓ | ✓ | ✓ |
| View and change settings (including startup arguments and environment variables), force stop | — | ✓ | ✓ | ✓ |
| Give up the server (Community hosting) | — | — | ✓ | ✓ |
| Add or remove collaborators, delete the server | — | — | — | ✓ |

The platform Owner has every admin permission and is the only one who can assign a server to another account (Community hosting only), turn on **Protected server**, use [Emergency stop](/en/guide/server-power#emergency-stop) and change the [forwarding mode](/en/guide/server-settings#forwarding-mode). A server cannot be assigned while it is being restored, backed up or migrated, or while its files are being changed.

While **Protected server** is on, only the platform Owner, the owner of the server and its collaborators can manage it, and other admins can only view its status. A protected server cannot be claimed or given up, admins cannot delete it, and it is not removed when [nobody joins for a long time](/en/guide/delete-server#idle-removal). Protection does not affect [automatic start](/en/guide/server-power#autostart): a joining player still starts the server according to its autostart policy. Turning protection on withdraws a pending request to give up or delete the server. After the platform Owner deletes a protected server, only the platform Owner and the former owner can view, restore and delete its archives.
