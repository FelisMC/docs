---
title: Managing servers
description: Create, claim, start, stop and maintain Minecraft servers in the panel, including the console, players, files, scheduled tasks and backups.
---

# Managing servers {#servers}

This page explains how to create and claim servers in the Felis panel, control when they start, stop and hibernate, and use the console, player management, the file manager, scheduled tasks and backups. It is written for server owners, Admins and the platform Owner.

## Permissions {#permissions}

What you can do depends on your account role and on who owns the server. In the table below, "server owner" is the account that claimed or created the server; "Owner" is the platform Owner role, which has every Admin right.

| Action | Who |
| --- | --- |
| Create a server | Admin; an account with a server quota can create servers of its own, see [Self-service creation](#self-service) |
| Change server settings | Admin; server owners can change their own servers, except the image |
| Claim an unowned server | Any account with a linked Minecraft account |
| Start a server | Server owner, Admin; other players as the [autostart policy](#autostart) allows |
| Stop, restart, force stop, console, player management, files, scheduled tasks, backups and restore | Server owner, Admin |
| Give up a server | Server owner, Admin |
| Delete a server | Admin |
| Emergency stop | Owner |

Admins see every server on the platform on the **Servers** page, with its owner, online players and autostart policy. Users see the servers they own and the servers they can claim. For the roles, see [Roles](/en/guide/administration#roles).

## Server list {#server-list}

The **Servers** page lists the servers you can see. You can search the list, filter it by status, and sort it by name, status or number of online players. The list also offers the following features.

### Servers per page {#page-size}

The list shows 20 servers per page by default. To change this, select 50 or 100 under **Servers per page** above the list. The selected number is saved in the current browser and used the next time the page opens.

### Tags {#tags}

Tags group servers. Server owners and Admins add or remove tags in the **Tags** row of the **Settings** tab: type a tag, then press Enter or type a comma to add it.

- A server can have up to 6 tags. Each tag has 1 to 20 characters and cannot contain commas or control characters.
- Tags that differ only in letter case are treated as the same tag, and the spelling entered first is kept.
- Tags appear below the server name in the list, and only server owners and Admins can see them.
- Releasing a given-up server clears its tags; assigning it to another account keeps them.
- System services, such as the login space and the lobby, cannot have tags.

The **Tags** filter above the list shows every tag that appears in the current list. Select a tag to filter by it, and select it again to clear the filter. When several tags are selected, only servers that carry all of them are shown.

### Batch start, stop and restart {#batch}

Tick the checkbox at the start of a server's row, or the checkbox in the header to select every server on the current page. A batch action bar then appears above the list. Admins can select any server, and other users can select only the servers they own; system services cannot be selected. A batch action applies only to the selected servers within the current filtered results.

- **Wake** runs immediately.
- **Stop** and **Restart** first ask for one confirmation. The confirmation lists the servers with players online and their player counts. When no player is online, it states only how many servers will be affected.
- Servers are processed one at a time in list order, and the batch action bar shows the progress, for example “Processing server 2 of 5”.

When every server has been processed, the results appear below the batch action bar. Each server is listed as done or with the reason it failed, and a summary states how many completed and how many failed. Failed servers stay selected so that you can run the action again, and successful servers are deselected. Each server follows the same rules as a single action: for example, a server pending reclamation cannot start, and a server under maintenance refuses a restart. Batch actions do not include giving up or deleting servers.

## Creating a server {#create-server}

A server an Admin creates is stopped and belongs by default to the Admin who created it. It can instead be created without an owner, in which case it belongs to no account until a user claims it; see [Claiming a server](#claim). An account with a server quota can create servers it owns itself; see [Self-service creation](#self-service).

1. Open **Servers** and select **New server**.
2. Under **Runs on**, select **Server software** or **Whitelisted image**. Regular accounts can select server software only.
3. Fill in the fields:

   | Field | Description |
   | --- | --- |
   | Server software | The core, game version, build or loader version, and Java version. See [Server software](/en/guide/software#types). |
   | Image | With **Whitelisted image**, an image from the image whitelist. See [Images and Minecraft versions](#images-versions). |
   | Name | 3–32 lowercase letters, digits or hyphens, with no hyphen at either end. `login`, `lobby`, `admin`, `panel`, `console`, `api`, `felis`, `velocity`, `registry`, `internal` and `www` are reserved by the platform. |
   | Subdomain | Same rules as the name. Players reach the server at `<subdomain>.<root>`. |
   | Display name (optional) | The name shown in the panel and the lobby menu. |
   | Server owner | Shown to Admins only; the current Admin by default. With **Unassigned; available to claim**, the server belongs to no account until a user claims it. The Owner can also select **Another account** and choose the owner from the account list. |
   | Execution node | Shown to Admins only, in a multi-node deployment: an online, approved node. See [Multi-node and high availability](/en/guide/distributed#overview). |
   | Memory | The container memory limit in GiB: at least 1, decimals such as 1.5 allowed; through the API, at least 768 MiB when it is set or changed. The Java heap is sized from it. When an Admin creates the server, the default is the smaller of 4 and the memory that can still be allocated, rounded down to a multiple of 0.5 GiB, and the field shows how much can still be allocated; see below. For self-service creation, see [Self-service creation](#self-service). |
   | Storage | The space the world files may use, in whole GiB: 10 by default. It can be changed after creation. See [Disk usage and quota](#disk-quota). |
   | Autostart policy | Defaults to **Wake list** when an Admin creates the server, and to **Owner only — wake from the panel** for self-service creation. See [Autostart policy](#autostart). |

4. With server software, accept the Minecraft End User License Agreement (EULA).
5. Select **Create**.

A new server hibernates after 600 seconds with nobody online; see [Idle handling](#idle).

The memory that can still be allocated is the node's allocatable memory less the memory already requested on it, and less a further 256 MiB. The requested memory covers the login space, the lobby, the control plane components and other servers; the 256 MiB holds, at the same time, one backup or file operation, one disk usage scan and the file browser that the platform runs beside its servers. A game server requests its full memory limit, so a server whose memory exceeds that figure can still be created, but it may fail to start until memory is freed, and backups and file operations may fail to run; the field says so in a warning style. In a multi-node deployment the figure belongs to the selected node, or, before a node is selected, to the node with the most memory left. When the platform cannot read the figure, the memory defaults to 4 and the field does not show it.

A server with an owner gets scheduled restore points while it is in use, and its owner is warned before the world is reclaimed for inactivity; see [World cleanup](/en/operations/backup#world-cleanup). A server without an owner gets no scheduled restore points until it is claimed, and has no account to warn; in team mode, such servers receive scheduled restore points as usual, and no server is reclaimed for inactivity. An owner chosen when an Admin creates the server is not limited by their quota; the server counts toward the owner's quota usage, with the same effect as [Assigning a server](/en/guide/administration#assign-server). A server created without an owner charges no user's quota; quotas are charged when the server is claimed. A name that matches the leftover world volume of a deleted server is refused until that volume is removed or another name is chosen.

### Self-service creation {#self-service}

**New server** appears on the **Servers** page, and the account can create servers it owns, when:

- It has a linked Minecraft account. See [Linking your account](/en/guide/players#account-linking).
- It has a server quota: the Owner set a quota for this account, or turned on the default quota under [Self-service servers](/en/guide/administration#self-service).

A self-created server runs server software only, and its resources count toward the account's quota. The panel shows the quota usage and what is left of it. The memory defaults to the smaller of 4 and what is left of the quota, rounded down to a multiple of 0.5 GiB, and a server whose memory or storage exceeds what is left cannot be created. Once the server count reaches its cap, **New server** is unavailable. In a multi-node deployment the server is placed on the approved node with the fewest user servers. Server owners can give up their servers; deleting a server remains an Admin action, see [Giving up and deleting a server](#retire).

### Images and Minecraft versions {#images-versions}

A server that runs an image can use only enabled images from the image whitelist, which Admins maintain. See [Image whitelist](/en/guide/administration#images). Modpacks that players submit join the whitelist once they are reviewed and built. See [Submissions](/en/guide/administration#submissions).

- When a server is created, it is pinned to the build its image tag points to at that moment. When the tag later points to a new build, existing servers stay as they are.
- After you change the image on the **Settings** tab, the server uses the build the tag points to now; selecting the same tag again also selects its latest build. A Minecraft version change may upgrade the world on the next start, and upgraded chunks cannot be used by older versions. Before saving, tick **The world is backed up. Change the image**.
- The game proxy passes the player's identity to servers with modern forwarding. For Paper-based images, Felis writes the forwarding settings before every start. Other server software must read the environment variable `FELIS_FORWARDING_SECRET` and enable Velocity modern forwarding itself, or use [legacy forwarding](#forwarding-mode).
- The login space and the lobby run the platform's Minecraft version; the client version players need is shown on the **Account** page. A target server may need another version or mods, which its owner announces.

## Claiming a server {#claim}

A server that belongs to no account can be claimed. The claiming account becomes the server owner, with console, whitelist and backup management rights, and its Minecraft UUID is added to the server's access whitelist.

To claim a server:

- The account must have a linked Minecraft account. See [Account linking](/en/guide/players#account-linking).
- The claim must fit the account's quota. See [Quotas](#quotas).
- The server must not be pending release or deletion.

You can claim:

- In the panel: on **Servers**, select **Claim** on a claimable server and confirm.
- In game: join the server and run `/felis claim`.
- In the lobby menu: click the **Claim & Start** tile. See [Joining](/en/guide/players#joining).

For claim errors, see [Account link and claim errors](/en/operations/troubleshooting#account-link-errors).

## Server settings {#edit-server}

Admins and server owners change the following directly on the server's **Settings** tab. The tab groups them into General, Server software, Resources, Start and run, Email notifications, Network and Advanced startup settings. Once something changes, **Discard changes** and **Save Config** appear at the bottom of the page; saving sends only the changed fields, and the rest keep their values. Before the page is closed or reloaded, the browser warns about unsaved changes.

- Display name and autostart policy.
- Server software. See [Changing the core or version](/en/guide/software#change).
- Image (Admins only). See [Images and Minecraft versions](#images-versions).
- Memory and CPU limit. Enter the CPU limit in cores (for example `1` or `1.5`) or millicores (for example `500m`); leave it empty for no limit. While the account has a CPU quota, an existing CPU limit cannot be cleared, and a server without a CPU limit needs one before its memory or storage can grow; other changes are unaffected.
- Storage. See [Disk usage and quota](#disk-quota).
- Idle handling. See [Idle handling](#idle).
- Restarting after a crash and resuming after a host restart. See [Crashes and host restarts](#recovery).
- Email notifications. See [Email notifications](#notifications).
- JVM arguments, server arguments, environment variables and stop commands. See [Advanced startup settings](#startup-settings).

Saving settings while the server is running or hibernating does not restart it: changes to memory, CPU, server software, image, idle handling and advanced startup settings take effect on the next start or restart, and the bottom of the page says so. Saving these changes while the server is starting restarts it with the new settings at once.

Raising the CPU, memory or storage of an owned server must fit the server owner's quota; lowering them is never held to it. The login space and the lobby are system services, which Admins manage under **Login & lobby**. See [Customizing the login space and lobby](/en/guide/players#customize-login-lobby).

### Advanced startup settings {#startup-settings}

Server owners and Admins can select **Show startup settings** under **Advanced startup settings** on the **Settings** tab to read and change that server's JVM arguments, server arguments, environment variables and stop commands. Admins manage the login space and the lobby; only the platform Owner can change the login space's advanced startup settings. Advanced startup settings are excluded from public server status and do not include platform-managed environment variables.

| Setting | Input and limits |
| --- | --- |
| JVM arguments | Enter one complete argument per item, up to 128 items and 1,024 bytes per item. Arguments cannot contain whitespace. Heap sizing options, including `-Xmx` and `-Xms`, and argument file options are rejected; the heap size is derived from the memory setting. |
| Server arguments | Each item is passed to the server as one argument, preserving spaces, order and empty strings. Up to 128 items and 2,048 bytes per item. |
| Environment variables | Enter names and values individually, up to 64 items. Names must be unique, use only English letters, digits and underscores, and cannot start with a digit; up to 128 bytes per name. Values may be empty and are limited to 4,096 bytes. |
| Stop commands | Commands run in the order entered, up to 16 items. Each item must be a single line of at most 1,024 bytes. Leading and trailing whitespace and one leading `/` are removed. |

All advanced settings together are limited to 64 KiB, measured in UTF-8 bytes. Environment variables cannot override `FELIS_*` or reserved runtime variables such as `JAVA_MEMORY`, `JAVA_FLAGS`, `JAVA_TOOL_OPTIONS`, `RCON_PASSWORD`, `PATH` and `HOME`. Removing an item and saving removes that value; unchanged settings keep their values.

Saved JVM arguments, server arguments and environment variables take effect on the next start or restart. Saving while the server is running or hibernating does not restart it; saving while it is starting restarts it with the new settings at once. On the next normal stop or explicit restart, stop commands are attempted over RCON in order after the world save attempt and before the process shuts down; the group has a total time limit of 30 seconds. Unavailable RCON, a command failure or a timeout does not prevent shutdown. Commands may run again after a failed attempt is retried. Force stop, emergency stop and automatic retries after a failed start skip these commands. Releasing a given-up server clears its advanced startup settings; assigning it to another account or account migration preserves them.

### Additional TCP and UDP ports {#extra-ports}

Server owners and administrators can add up to five entries under **Extra ports** in the **Network** section of the **Settings** tab. Select TCP or UDP and enter the internal port on which the plugin or mod listens. Internal ports range from 1 to 65535, and protocol/port pairs must be unique. Managed game, RCON and health-check TCP ports cannot be exposed.

The platform assigns external ports from 30000–32767. Once applied, each port shows a direct node address that can be copied. IPv6 addresses use brackets. Plugins listen on internal ports, and clients connect to external ports. For example, [Simple Voice Chat](https://modrepo.de/minecraft/voicechat/wiki/server_config) defaults to UDP 24454, [Dynmap](https://github.com/webbukkit/dynmap/wiki/Configuration.txt#webserver-port) to TCP 8123 and [BlueMap](https://bluemap.bluecolored.de/wiki/FAQ.html) to TCP 8100. Keep Simple Voice Chat's `port` set to the configured internal port, and set `voice_host` to the complete external address shown in the console. Open web maps at `http://node-IP:external-port/`.

Mappings can be changed while the server is running or stopped. Saving does not start or restart the game. Plugin configuration still takes effect as that plugin requires. The panel indicates pending configuration or an unavailable address until a direct address is confirmed. Wait for the confirmed address before configuring clients. Stopping a server retains its configured port allocations. Removing an entry revokes its mapping and releases the corresponding allocation.

Additional connections go directly to the node running the server, without using the existing Cloudflare Tunnel routes. The installer opens the default range in active firewalld or ufw configurations. Cloud security groups and NAT forwarding must also allow the relevant connections. Migration can change the direct node IP, so use the address currently shown in the console.

### Disk usage and quota {#disk-quota}

The storage size selected when creating a server is also its disk quota, and it can later be changed on the **Settings** tab. The new storage must exceed the usage of the latest measurement. A server stopped because its disk was full can be started again once the storage is raised and the platform confirms a new measurement below the quota. The change only moves the disk quota the platform enforces; the world volume keeps the size requested at creation, so on a storage class that enforces capacity the storage should not exceed the volume's actual size. The **Monitoring** tab and the file page show usage, the quota and the latest measurement time, including while the server is stopped. Usage counts allocated bytes in the world volume, including worlds, plugins, configuration, logs and temporary files within that volume. Sparse files count only allocated space, hard links count once, and symbolic links are not followed.

At 90% of the quota, the console displays a warning. Server owners with problem notifications enabled also receive an email. At 100%, the platform stops the server through the normal shutdown process, records the `DiskFull` stop reason, and refuses starts, start retries and restarts. File management and downloads remain available for cleanup. Once the platform confirms a new successful measurement below the quota, the server can be started again; it does not start automatically.

The platform schedules read-only volume scans serially every minute. Updates may take longer with more servers, slow volume mounts or large directory trees. Protection takes effect after periodic detection, so writes may continue during measurement and normal shutdown. A failed, timed-out or incomplete scan preserves the last successful result. Measurements older than three minutes are marked stale. Three consecutive scans that fail while reading the world volume are treated as usage reaching the quota. A scan that cannot start, for example because its node has no room to run it, does not count as a failure; the disk quota is not enforced meanwhile, and the watchdog alerts administrators when a running server has had no successful scan for 15 minutes. After cleanup, even a new measurement below the quota may still await confirmation. During this period, its timestamp is retained, current usage is shown as unavailable, and the startup restriction remains in effect. Usage without a successful measurement is unavailable rather than zero. Sampling failures do not release an existing full-disk startup block.

The file listing's available space is the smaller of the underlying filesystem's free space and what remains of the quota (the quota minus the latest measured usage). Uploads, extractions and copies check the space they need against this value before writing; when it is insufficient, the operation does not run and returns `507 volume_full`. The quota remainder follows the latest measurement, and only the filesystem's free space is checked before the first measurement. Writes can still fail when the underlying storage is full even if the server remains below its quota.

## Start, stop and hibernation {#power}

A server is in one of these states:

| State | Meaning |
| --- | --- |
| Running | The server is ready and players can join. |
| Starting | Resources are being scheduled, files prepared and images pulled, or Minecraft is starting and being checked for readiness. |
| Stopping | The world is being saved and the server shut down. |
| Stopped | The server is shut down and uses no memory or CPU. |
| Hibernating | The world has been saved; the process is being frozen and its memory written to swap. |
| Hibernated | The process is frozen with its memory kept on disk and uses no CPU. Resuming continues from the frozen state. See [Hibernation](#hibernate). |
| Timed out · retrying | The start timed out; the system is recreating the runtime instance and retrying. |
| Failed to start | The automatic retry limit has been reached. |

### Starting {#start}

A server starts:

- When you select **Wake** at the top of the server page.
- When a player joins its address, as the [autostart policy](#autostart) allows.
- When a player runs `/felis go <server>` in game or clicks its tile in the lobby menu.
- When a scheduled start task runs. See [Scheduled tasks](#schedules).

Every start is subject to the platform's running server limit and wake cooldown. See [Startup and wake policy](/en/guide/administration#wake-policy). A server pending release or deletion cannot start. While a backup, restore or file change is in progress, a start is refused with a maintenance notice.

While the server starts, its console page shows the current stage and diagnostics. When schedulable memory runs short, the page suggests reducing the server's memory, stopping other servers or adding node capacity. The default start budget is 300 seconds. After a timeout the system recreates the runtime instance up to 3 times, waiting longer before each attempt; if the server is still not ready, its state becomes **Failed to start**. Resolve the fault, then select **Retry start**. To investigate, see [Server stuck in Starting](/en/operations/troubleshooting#server-stuck-starting) and [Server failed to start](/en/operations/troubleshooting#server-failed).

### Stopping {#stop}

Select **Stop** at the top of the server page. If players are online, the server sends them an in-game notice and disconnects them 30 seconds later before stopping; starting the server again within that window calls the stop off. When the online count cannot be read, the panel warns that players may still be connected and asks for confirmation.

Entering `stop` (or `/stop` or `minecraft:stop`) in the console does not send the command to the game; the platform runs the same stop sequence as **Stop**. When the process exits normally after an in-game `/stop`, the server stays stopped and the exit is not counted as a crash; see [Automatic restart after a crash](#crash-restart).

### Idle handling {#idle}

A server whose online count stays at zero for the configured time hibernates or stops automatically, as selected; the next join wakes it according to the autostart policy. New servers hibernate after 600 seconds without players. Server owners and Admins turn **Idle handling** off on the **Settings** tab, choose how long the server waits without players, or choose the behaviour under **Idle action**. The online count is read over RCON; while it cannot be read, idle handling pauses and resumes once the count is readable again. The login space and the lobby never hibernate or stop when idle.

| Idle action | Behaviour |
| --- | --- |
| Hibernate (default) | Freezes the server process and writes its memory to swap. Resuming continues from the frozen state, with redstone circuits, entities and loaded chunks unchanged. A hibernated server uses no CPU and little memory. |
| Stop | Saves the world, ends the process and releases all memory and CPU. The world loads again on the next start. |

### Hibernation {#hibernate}

Hibernation has two phases, freezing and resuming. Each phase checks resources before it begins, and the server keeps its current state when they fall short:

1. Before freezing, the platform turns off automatic world saving and writes the whole world to disk, then checks that the node's free swap can hold all of the server's memory. When swap is short, the world cannot be saved, or the memory cannot be fully written to swap, the process resumes and the server stops normally instead.
2. Once frozen, the server's memory allocation shrinks to 128 MiB, so the node can give the rest to other servers.
3. When resuming, the platform first reclaims the server's original memory allocation, then checks that the node's available memory can hold what is in swap. While memory is short, the process stays frozen and the console shows **Resume is waiting for memory**; resuming continues once memory is available. The process runs again only after all of its memory has been read back.
4. Once the process runs again, automatic world saving is turned back on.

While a server is hibernated:

- The console shows the log from before the freeze and accepts no commands.
- The file manager is unavailable; resume or stop the server to manage its files.
- A backup reads the world saved before the freeze, and the server stays hibernated. Restoring a backup requires stopping the server.
- **Stop** ends the frozen process directly. The world was saved in full before the freeze, so stopping loses nothing that was saved.
- A scheduled stop stops the hibernated server, a scheduled restart skips it, and a scheduled start resumes it.

A frozen process exists only in the node's memory and swap. After a node restart, the platform keeps the world saved before the freeze and marks the server as stopped, with the reason in its lifecycle log. When a frozen process cannot resume, the platform starts the server again from the world saved before the freeze.

Hibernation relies on swap on the node. The installer creates a `/swapfile` as large as physical memory on nodes without swap; see [What the platform uses](/en/guide/requirements#platform-usage). When the node's free swap cannot hold a server's memory, that server stops when idle instead.

A server that hibernates runs with the game's own hang watchdog turned off (`max-tick-time` set to `-1`, and Paper's watchdog disabled), so that the jump in time after resuming is not taken for a hang. The platform records the previous `max-tick-time` before turning it off and restores that value at the next start once the server no longer hibernates (idle handling turned off or set to stop). The platform detects hangs instead: a server that does not answer RCON for 90 seconds is treated as crashed and handled according to [Restarting after a crash](#crash-restart).

### Restarting {#restart}

The top of the server page shows **Restart** while the server is running. Restarting saves and shuts down the current process, then starts the server again. The panel asks for confirmation when players are online or the player count cannot be read. Restart requests are refused during maintenance such as backups, restores or file changes.

### Force stop {#force-stop}

When the server process is unresponsive or a normal stop has not completed, the server owner or an Admin can select **Force stop** in the **Danger zone** of the **Settings** tab and confirm after reading the data loss warning. Force stop terminates the process immediately, without saving or waiting for the shutdown countdown or termination grace period. Online players will be disconnected. Changes since the last save may be lost.

After the request is accepted, the platform processes the stop and the panel continues updating the server state. The server cannot start again until the stop request has been processed. Force stop requires the operator; if the operator is unresponsive, the platform Owner uses the emergency stop below.

### Emergency stop {#emergency-stop}

When a normal stop does not respond, the Owner can use an emergency stop:

1. On the server's **Settings** tab, select **Emergency stop** in the **Danger zone**.
2. Select **Emergency stop** again in the confirmation dialog.

The emergency stop first saves the stop intent, then sets the workload's replicas directly to zero, bypassing the game process and the operator while keeping the normal termination grace period. World data is not deleted; unsaved changes may be lost. An accepted request does not prove that the process has exited: the panel keeps checking the game pod and shows **Stopping** until it has gone.

::: warning
An emergency stop disconnects every player on the server at once. When the control API is offline, the panel cannot act on the cluster: expand **Host emergency shutdown procedure** and run its commands on the host in order. Do not resolve a lost control connection by force-deleting worlds, pods or PVCs.
:::

When the panel cannot read a server's state within 12 seconds, it shows the time of the last successful read and retries on its own. The state shown then is for reference only and does not prove that the game process is healthy.

## Crashes and host restarts {#recovery}

### Restarting after a crash {#crash-restart}

When the server process exits unexpectedly (including being killed for running out of memory) or stops responding, the platform restarts the server by default. Automatic restarts have a limit on crashes in a row, so a server that keeps crashing is not restarted forever:

- While the crashes in a row stay within the limit, the server is restarted.
- Once they exceed the limit, the server stops, and its console page shows why, together with the cause of the latest crash.
- A crash more than an hour after the previous one starts the count over.

Admins and server owners set this under **Start and run** on the **Settings** tab:

| Setting | Default | Description |
| --- | --- | --- |
| Restart after a crash | On | When off, the platform stops the server once it detects that the process exited. The process may already have restarted briefly before the stop. |
| Restart at most | 3 times | From 1 to 20. |

A server stopped for crashing is not woken by players joining. Its owner or an Admin fixes the cause and selects **Wake** at the top of the server page, which also resets the crash count. When the process exits normally with exit code 0, for example after an in-game `/stop`, the platform stops the server without restarting it and without counting a crash; **Run history** records the normal exit.

The **Activity** list on the server's **Monitoring** tab shows the latest starts, stops, crashes, failed starts and host restarts.

### Resuming after a host restart {#resume-after-host-restart}

After a power loss or a restart of the host, the platform services start with the host, and servers that were running before resume by default. With **Resume after a host restart** turned off on the **Settings** tab, the server stays stopped once the host is back and its console page shows why; select **Wake** when it is needed, and players joining wake it under its autostart policy. A process exit caused by a host restart does not count as a crash.

::: tip
Whether the host powers on by itself after a power loss depends on the hardware or virtualization platform, for example the BIOS setting Restore on AC Power Loss. Unattended deployments need that setting turned on at the host.
:::

The login space and the lobby always restart and resume after a host restart, whatever these settings say; the platform alerts the platform owners about their problems. See [Monitoring and alerts](/en/operations/monitoring).

## Email notifications {#notifications}

When the platform has a [mail relay](/en/guide/administration#mail-relay), server events are mailed to the verified email of the server's owner; for an unclaimed server, to the platform owners. Admins and server owners turn on the notifications they want under **Email notifications** on the **Settings** tab:

| Notification | Default | Events |
| --- | --- | --- |
| Problems | On | Crashes and the outcome of the restart, a stop after crashing, failed starts, and resuming or staying stopped after a host restart. |
| Server started | Off | The server finished starting. |
| Server stopped | Off | The server finished stopping, including an idle stop. |

After a crash, the platform waits up to 3 minutes and sends the outcome of the restart and any events in between in one mail; a stop after crashing is sent at once. Events not sent within an hour are dropped. These mails count toward the relay's hourly limit. The login space and the lobby send no such mail.

## Autostart policy {#autostart}

The autostart policy decides who may wake a stopped or hibernated server. The server owner and Admins can always start it.

| Policy | Who can wake the server |
| --- | --- |
| Owner only — wake from the panel | Only the server owner and Admins. |
| Public — any player join wakes it | Any player who joins. |
| Wake list — previous players with wake permission can start the server | The server owner, Admins, and players on the wake list who hold wake permission. |

Server owners and Admins choose the policy under **Autostart policy** on the **Settings** tab. With the **Wake list** policy, a player is added to the list on their first join. The server owner or an Admin selects **Revoke** under **Player management → Wake list** to take the permission away and **Allow again** to restore it. Rejoining does not restore a revoked permission. Releasing a given-up server clears the wake list and resets the autostart policy to **Owner only**; assigning it to another account keeps both; account migration clears the wake list and preserves the policy.

A player without permission to wake the server is told in game that they cannot start it. When the platform is at its running server limit, the player is told to try again later.

## Console {#console}

The server's console page shows the live log and offers:

- The stream state (Live, Reconnecting, Stream ended) with **Reconnect**, **Clear** and **Jump to latest**. RCON connection lifecycle logs are hidden by default; show them with **Show RCON connection logs**. The saved log shown after the server stops works the same way. The platform keeps one RCON connection per server and reuses it, so connection entries appear only after the server starts or a connection drops.
- While the server starts or runs, its owner and Admins can use **Server command** to send console commands, for example `list` or `op <player>`. Collaborators with the Operator role can send commands too, but a line containing a permission command such as `op`, `deop` or `lp` is refused, including one passed to `execute`, `sudo` or a similar command; commands that send text, such as `say` and `tell`, are exempt.
- Links to player management, LuckPerms permissions, backups and restore, server files and scheduled tasks.

### Sending commands {#console-commands}

Enter a single-line command and press Enter or select **Send command**. The command is written to the server's standard input, as if typed on the server's own terminal: the log first shows the command echoed with a leading `>`, and its output follows in the same log stream without any RCON session entries. When standard input is unavailable and the command has not been delivered, the platform runs it over RCON instead, and the reply also appears in the log. Before the log starts, the panel shows **Command sent. Check the console log for the result.** above the input.

If the connection fails after sending begins, the panel reports an uncertain outcome and retains the input. Check the log before deciding whether to send it again; commands are never retried automatically. Input is unavailable before startup or during shutdown; send requests are refused during maintenance such as backups, restores and migrations. Entering `stop` runs the platform stop sequence; see [Stopping](#stop).

Servers already running before an upgrade enable standard input at their next start or restart. The upgrade does not restart the game process for this change. Older instances can continue to use RCON when it is available.

### Stopped server logs {#stopped-logs}

Once the server has fully stopped, its owner and Admins can view the last 200 lines of `logs/latest.log` on the world volume and load earlier content. Each page displays at most 256 KiB; longer individual lines appear in segments. History is read-only. The live log stream connects automatically when the server starts.

An absent world volume or log file displays no history. If the file is replaced or modified, refresh to read it again and avoid mixing different versions. Existing file access restrictions apply during backups, restores and migrations.

### Resource usage {#resource-usage}

Server owners and Admins can view current CPU, memory and disk usage and the last hour of history on the server's **Monitoring** tab. The wide server list also displays current usage. CPU percentages use the server's CPU limit: 500 millicores against a limit of two cores is 25%. Without a CPU limit, usage is shown in millicores. Memory shows the working set against the container memory limit, including memory outside the JVM heap.

The platform samples every 15 seconds and retains at most 240 points per server. Stopped servers and unavailable metrics show no current value; existing history remains for up to one hour. Missing metrics are never shown as zero usage. History is held in the API instance's memory and starts accumulating again after an instance restart or change. Sampling does not include disk usage or network traffic.

## Player management {#players}

The **Player management** page is available to the server owner, collaborators (Operator and Manager) and Admins.

- **Online players**: see who is online and select **Kick** to disconnect a player. This requires a running server. When the panel cannot parse the server's reply, **View raw server reply** shows the raw output.
- **Whitelist** and **Bans**: can be managed while the server is running or fully stopped. See [Whitelist and bans](#access-lists). While the server is hibernated, starting or stopping, wait until it is running or fully stopped before making changes; a hibernated server can be woken first.
- **Wake list**: see [Autostart policy](#autostart).

### Whitelist and bans {#access-lists}

The game checks the whitelist and the ban list by the UUID a player joins with. The same name may belong to different people in different authentication sources, so to add a player, first select the account source the player signs in with, then enter the player name (1–16 letters, digits or underscores):

| Account source | Description |
| --- | --- |
| Minecraft official | Looks up the Mojang profile and records the official UUID. |
| Third-party authentication source | Looks up the character through the source's profile lookup API and records the UUID the platform assigns to that source's players. See [Identities, disabling and deleting](/en/guide/players#auth-identities). The option is unavailable when the source cannot look up characters by name. |
| Players who joined this server | Matches the name against the server's player cache (`usercache.json`) of players who have joined, from any authentication source. |

The lists show each player's in-game name. A third-party player whose name matches an official player's carries the source's name-conflict prefix, for example `WT_Kitty`; see [Adding a source](/en/guide/players#add-auth-source). To remove or pardon a player, select the entry in the list. Entries and fields in the list files that the panel does not recognize are kept unchanged.

- **Whitelist**: applies only when `server.properties` sets `white-list=true`; only listed players can then join. The console command `whitelist on` also turns it on. On a running server, additions and removals take effect immediately; on a stopped server, changes take effect at the next start.
- **Bans**: banned players cannot join the server. On a stopped server, any player can be banned or pardoned, and the change takes effect at the next start. On a running server, a ban removes the player immediately; only players who joined recently, and whose name does not match another player in the player cache, can be banned or pardoned while it runs. For other players, stop the server first; the panel explains this when it applies.

### LuckPerms permissions {#luckperms}

When the server runs the LuckPerms plugin, the **LuckPerms Permissions** page manages a player's groups and permission nodes:

1. Select an online player on the left, or look up a player by name at the top.
2. Select **Add Parent Group** or **Remove Parent Group** to manage parent groups.
3. Enter a permission node, a value (grant or deny) and an optional world context, then select **Add Permission** or **Remove Permission**. Removal deletes the node in that world context whatever its value.

The page offers presets and keeps a **Recent Actions History**, from which **Revert** undoes a change. Changes by player name are reliable only for players who have joined since LuckPerms was installed.

## Installed plugins and mods {#extensions}

Server owners and Admins can open the server's **Plugins and mods** tab to inspect `.jar` and `.jar.disabled` files in `plugins/` and `mods/`. The page is available while running or fully stopped; wait for startup, shutdown or maintenance to finish before making changes.

The list shows the filename, size, enabled state, and the name, version, authors and loaders declared in readable manifests. It supports Bukkit, Paper, Fabric, Quilt, Forge, NeoForge and Velocity manifests, retaining multiple mod or loader declarations in one JAR. Files with unreadable metadata remain listed and can be disabled or deleted. Consult the server console for actual loading status.

- **Enable and disable** rename between `.jar` and `.jar.disabled`. An existing destination is never replaced; resolve conflicting names through the file manager first.
- **Delete** permanently removes the selected JAR after confirmation and keeps configuration files.
- **Open configuration** opens an existing configuration directory in the file manager. The action is absent when no matching directory was found.
- **Upload JAR** sends files to the plugin or mod directory through the existing upload queue and multipart transfer. The list refreshes after the batch finishes.

Restart the server to apply uploads, enables, disables and deletions made while running. Changes to world directories still require the additional acknowledgement, including when `level-name` is set to `plugins` or `mods`. Missing directories produce an empty list. Scans inspect at most 2000 entries per directory, return at most 500 files, and bound manifest and response sizes; a truncated list directs you to the file manager for remaining files.

## Server files {#files}

The **Server Files** page browses and repairs files in the world volume, for the server owner and Admins. It is available while the server is running or fully stopped; wait for startup or shutdown to finish during a transition. A new server that has not started yet can use it as well, for example to put a modpack, a world or a custom jar in place before its first start.

During live access, the page warns that world changes may be overwritten by the server and that plugin and configuration changes usually take effect after a restart. Select the additional risk acknowledgement before modifying `world`, `world_nether`, `world_the_end` or the world directory named by `level-name` in `server.properties`. Extracting an archive while running also requires this acknowledgement. Once acknowledged, this browser no longer asks again for that server; clear the acknowledgement in an action dialog to restore the question.

You can:

- Browse folders, create files and folders, rename and delete. Select several entries to delete or download them together. Deletion is permanent; back up anything you need first. Each row's **More** menu also supports right-click and a long press on mobile.
- Copy or cut files and folders within the same server, then open the destination folder and paste. Review the conflict list before confirming replacement of existing files. Rename entries first when a file conflicts with a folder.
- Search file names in the current folder and its descendants. Search returns at most 500 results, descends at most 16 levels, and skips the `region`, `entities` and `poi` chunk-data folders. Narrow the folder or query when results are truncated.
- Edit text files up to 5 MiB online, preserving CRLF line endings. Download binary or oversized files, edit them elsewhere and upload them again. If a file changed after you opened it, the editor offers **Load latest** or **Overwrite anyway**.
- Upload files or folders using the upload buttons or by dragging them into the list. Folder uploads preserve relative paths, create directories and upload each file in turn. Files up to 64 MiB go up in one request; larger files are sent automatically in 32 MiB parts and resume after an interruption. For a file that already exists, choose **Replace** or **Skip**. An account can have at most 4 large uploads in progress, and an upload session idle for 6 hours is dropped. A single file, and the total staged by all of an account's uploads in progress, are each capped at half of the platform's staging volume, at least 2 GiB; once the total reaches the cap, wait for earlier uploads to finish before continuing.
- Download a public URL to a chosen server path. Only HTTP and HTTPS without a username or password are accepted. Private, loopback and link-local destinations, including redirects to them, are refused. The file is first fetched onto the platform's staging disk, then written to the server; its size is bounded by available staging space.
- Pack selected entries into a `.zip` on the server, or extract `.zip`, `.tar`, `.tar.gz` and `.tgz` archives into the current folder. Before extracting, Felis checks containment, links, file/folder conflicts and free space. When existing files would be replaced, the panel lists them for confirmation. Zip archives with file names in GBK encoding extract correctly.
- Download a file, a folder as a `.zip`, or selected entries together as a `.zip`. Each account may run 4 downloads at a time and 120 per hour; the platform runs at most 8 at a time. PNG, JPG, GIF and WebP images up to 5 MiB can be previewed directly, and previews do not count toward these limits.

Upload landing, copies, moves, packing and extraction run in the background and continue after you close the page; **Background operations** shows their progress, and each may run for up to 2 hours. URL downloads wait for remote content to reach staging before starting the background landing operation. Backups, restores and migrations block file operations. Writes and downloads on a stopped server hold a maintenance lock that prevents startup until they finish. Live file operations take no admission lock and do not prevent shutdown.

A running server may recreate source or destination files during an operation. If rollback cannot finish, **Background operations** lists the retained directories. Review the contents of `move-recovery-*` or `file-recovery-*` before moving or deleting them. Concurrently created content is not overwritten automatically; protected backups require recovery by the host administrator.

Some files are protected:

- `config/paper-global.yml` holds the proxy forwarding secret that every server shares. Its source and downloads remain protected, and it is left out of folder downloads. Common settings can be edited through the restricted form below.
- Downloading, packing or copying `server.properties` redacts its credentials.
- `server.properties`, `config` and `config/paper-global.yml` are managed by Felis and cannot be renamed or moved.

### Configuration forms {#server-properties}

Open `server.properties` in the root folder through file management to switch between **Form** and **Text**. The form groups common settings under game rules, players, world, network and performance, with boolean, integer, choice and text controls, field descriptions and validation errors. Use text mode for other settings.

Both modes share one draft, so switching preserves unsaved changes. The form updates only properties you change, retaining comments, order, unknown keys and line endings; opening the form does not add missing properties. Legacy properties such as PVP, Nether access and mob spawning appear only when their keys exist in the file, with descriptions of applicable versions. Platform-managed ports, authentication and RCON fields are read-only in the form. Forwarding and player limits for the login space are also managed by the platform.

The editor hides `rcon.password` and `forwarding-secrets`. Saving retains the current on-disk values for unchanged placeholders; these credentials do not need to be entered.

`bukkit.yml`, `spigot.yml`, `config/paper-world-defaults.yml` and `purpur.yml` also offer form and text modes. Each form lists existing common settings with compatible types, without inserting defaults or creating world overrides. Edits preserve comments, order and unknown data, although formatting may be normalized; unchanged files retain their source. Use text mode for complex structures such as anchors, aliases or multiple documents.

`config/paper-global.yml` uses a restricted form for existing common fields with compatible types, without inserting defaults; proxy forwarding and authentication remain managed by the platform. The form receives only editable fields and saves only those you change, retaining other settings and comments. After a conflict, **Overwrite anyway** reads the latest version before applying those changes. The form cannot open a file that is not valid YAML; at the server's next start the platform moves it to `config/paper-global.yml.invalid` (with the forwarding secret removed) and writes a fresh file, and treats `paper.yml` on older server software the same way. Deleting the file also makes the next start write a fresh one.

If another process changed the file before saving, choose **Load latest** or **Overwrite anyway**. Configuration saved while running usually requires a restart to take effect; the existing file access and world-directory acknowledgement rules apply.

### Importing a world {#import-world}

1. Back up and stop the server.
2. Compress the world folder into a `.zip`, `.tar`, `.tar.gz` or `.tgz` and upload it to the root folder under **Server Files**.
3. Extract the archive and confirm that the world folder directly contains `level.dat`.
4. In `server.properties`, set `level-name` to the name of the world folder.
5. Start the server.

Extracting into an existing folder of the same name overwrites files the archive contains and keeps existing files the archive lacks. To replace a world entirely, delete or rename the old world folder before extracting, so that old and new chunks and player data do not mix.

For refused file operations, see [File manager errors](/en/operations/troubleshooting#file-manager-errors).

## Scheduled tasks {#schedules}

The **Scheduled tasks** page runs a sequence of server operations on a schedule, for the server owner and Admins, with up to 20 tasks per server. It offers templates such as **Restart every night at 04:00**, **Back up every night at 05:00** and **Announce in chat every 30 minutes**; select **New task** for a custom one.

A task consists of one to ten steps that run in order. Steps can be added, removed and reordered. The editor also offers three templates that fill in steps at once: **Warn, then restart** (console command → delay of 60 seconds → restart), **Stop, back up, start** (stop → backup → start) and **Save, then back up** (`save-all` → backup).

| Step | Server running | Server stopped |
| --- | --- | --- |
| Console command | Runs the command over RCON; the leading `/` is optional. The command is one line of up to 1024 bytes. | The whole run is recorded as **Skipped** |
| Delay | Waits 1 to 3600 seconds | Waits 1 to 3600 seconds |
| Start | Goal already holds | Starts the server, subject to the running server limit |
| Stop | Stops the server; players are disconnected | Goal already holds |
| Restart | Stops and starts the server; players are disconnected | Goal already holds |
| Force stop | Ends the server process at once, without saving; players are disconnected | Goal already holds |
| Backup | Takes a live backup where possible; otherwise stops the server, backs it up and starts it again | Backs it up; the server stays stopped |

A task must contain at least one step that is not a delay, and at most one backup step.

Task settings:

- **Execution mode**: **Once a day** runs at a set time. **Repeat** runs at an interval counted from 00:00 each day: 1, 5, 10, 15 or 30 minutes, or 1, 2, 3, 4, 6, 8 or 12 hours. A task with a start, stop, restart, force stop or backup step repeats at most once an hour. **One time only** runs once at the chosen date and time, interpreted in the task's time zone. When the task is enabled, that time must be in the future, and the task switches itself off after it runs.
- **Execution days**: the weekdays to run on, with shortcuts for every day, weekdays and weekends. A one-time task does not use this setting.
- **Time zone**: an IANA time zone name (for example `Asia/Shanghai`); defaults to the browser's.
- **Disable after N runs**: from 1 to 10000. Leave it empty or enter `0` for no limit. A run started by hand counts toward the limit; a missed run does not. When the limit is reached, the task switches itself off. When a task that is off is enabled again, its run count returns to zero. While the task is enabled, the limit must be greater than the number of runs already made.
- **Warn players**: when a task has a stop, restart, force stop or backup step, it can post a Chinese and English warning in game chat 1, 5, 10, 15 or 30 minutes before the task starts, while the server runs. The warning goes out before the first step, and its wording follows the first stop, restart, force stop or backup step.
- **Enabled**: switch it off to keep the task without running it.

Each row in the task list shows the task's steps (for example **Console command → Delay 60 seconds → Restart**), the run time of a one-time task, and, for a task with a run limit, the runs made so far (for example **Executed 3 of 10 times**). While a task runs, its row shows the current progress, for example **Step 2 of 3: Waiting for the server to stop…**

How tasks run:

- felis-api checks every 15 seconds, so a task starts within about 15 seconds of its time. A run more than 10 minutes late (for example because felis-api was not running) is recorded as **Missed**, and the next one runs as usual.
- Steps run in order. When a step fails, the run is recorded as **Failed** and the remaining steps do not run. If the run stopped a server that was running, the server is started again after the failure. A command whose outcome is unknown is not sent again.
- After a start or restart that has steps behind it, the run waits up to 15 minutes for the server to be ready. After a stop or force stop that has steps behind it, the run waits for the server to stop completely.
- A start, stop, restart or force stop whose goal already holds (for example, a stop or restart on a server that is already stopped) is recorded as **Skipped** when the task consists of that step alone, and is passed over in a longer task. A command step on a server that is not running records the whole run as **Skipped**.
- The result shows as **Succeeded**, **Skipped**, **Failed** or **Missed**, with details.
- **Run now** also works on a task that is off. It skips the players' warning, disconnects online players right away, and keeps the next scheduled run. While a run is in progress, the task cannot be edited, deleted or run again.
- When the server changes owner, any run in progress ends at once as **Skipped** and its tasks are switched off; the new owner reviews and saves them to turn them back on.
- A task runs with the access of the account that last saved it. When that account can no longer manage the server (for example, it is removed as a collaborator, changed to Operator, or disabled), the task is switched off until an account with access saves it again.
- A time the clock skips at a daylight-saving change runs an hour early; a time it repeats runs once. A time zone the host does not know runs in UTC.
- Deleting a server deletes its tasks.

For skipped or failed runs, see [Scheduled task errors](/en/operations/troubleshooting#schedule-errors).

## Backups and restore {#server-backups}

The **Backups & restore** page lists the server's world backups, for the server owner and Admins. A backup holds the server's entire data volume: worlds, configuration, plugins and mods.

Felis creates these backups automatically:

- **Scheduled backups**: every server played that day gets a daily restore point, taken live while it runs. By default 7 are kept per server, for 90 days.
- **Reclamation archives**: before a server is given up, deleted or reclaimed for inactivity, its world is archived.

Manual actions:

- **Back up now**: a stopped server is archived as it is. A running server is backed up live: saving pauses for a few seconds while the world is copied, and players stay connected; a live backup needs the server's RCON. While the server is starting or stopping, wait until it runs or has stopped. By default each server keeps its 5 latest manual backups for 30 days, and two manual backups must be at least 10 minutes apart; Admins are exempt from the interval.
- **Restore this backup**: stops the server (with a 30-second notice to online players) and overwrites the current world with the chosen backup. Tick **Take a safety snapshot of the current world first (recommended)**: the restore starts only once the snapshot succeeds, and nothing is restored if it fails. To undo a restore, restore the **Pre-restore snapshot**; the last 3 pre-restore snapshots are kept.
- **Server software consistency**: the restore dialog shows the server software the world ran on when it was backed up. After a restore, the server installs its currently configured software at its next start: a newer Minecraft version upgrades the world irreversibly, an older version may be unable to load it, and a different server type leaves the existing mods or plugins unloaded. When the two differ, the dialog shows a notice; to keep them consistent, change the software under **Settings** first. A server that runs a server image records no software, and its backups are not compared.
- **Download backup**: downloads a `.tar.gz`, checked during transfer against the sha256 recorded at backup time.
- **Export world**: creates a new manual backup of the current world and downloads that backup (`.tar.gz`) once it completes. Running servers can be exported in the same way as **Back up now**, and the server can keep running or start during the download. The new backup counts toward the manual backup retention and is subject to the manual backup interval; while the interval has not elapsed, download the newest backup in the list instead.
- **Delete backup**: the backup leaves the list at once and can no longer be restored. Its archive is removed at the next reclaim run.

A backup that fails read-back verification is marked **Corrupt** and cannot be restored intact. **Recent operations** lists backup, restore and export tasks with the reason for any failure. When the backup store is full, manual backups by server owners are refused.

::: warning
Without a safety snapshot, a restore overwrites the current world directly; existing data that has no other backup cannot be recovered.
:::

For retention, live backups and restore points in detail, see [World backups](/en/operations/backup#world-backups), [Live backups](/en/operations/backup#live-backups) and [Daily restore points](/en/operations/backup#restore-points). For failed backups, see [Backup failures](/en/operations/troubleshooting#backup-failures).

## Forwarding mode {#forwarding-mode}

The forwarding mode decides how the game proxy passes the player's identity to a server. The login space and the lobby always use modern forwarding.

| Mode | Use |
| --- | --- |
| Modern forwarding | The default. Servers on 1.13 or newer use modern forwarding, signed with the proxy's secret. |
| Legacy forwarding (BungeeCord) | Older backends behind ViaVersion. |

On the server's **Settings** page, the Owner selects **Change forwarding** in the **Forwarding mode** row, turns **Use legacy forwarding** on or off, and selects **Save**. The setting is the label `felis.lolicon.best/forwarding=legacy` on the server's MinecraftServer resource, and is recorded in the audit log as `platform.host.server-forwarding`.

The game proxy applies the new forwarding mode at its next server-list refresh, within about 15 seconds.

::: warning
A legacy-forwarded server trusts any identity that reaches its port. Felis lets only the proxy reach game servers; do not expose the server's port in any other way.
:::

## Giving up and deleting servers {#retire}

A server owner can give up a server; Admins can also delete it:

| Action | Result |
| --- | --- |
| Give up | The world is archived and its storage deleted; the server is released for other accounts to claim. |
| Delete | The world is archived, and its storage and the server record are deleted; the name and subdomain can be reused. |

1. On the server's **Settings** tab, select **Give up** or **Delete** in the **Danger zone**.
2. Type the server's name and confirm.

While the [player entry policy](/en/guide/players#entry-policy) uses a server as its main server, default target or fallback server, that server cannot be deleted; choose another server under **Platform settings → Player entry** first. A server pending deletion cannot be chosen as one of these targets either.

The server then stops and is processed at the next reclaim run; until then it stays stopped and cannot be started. Archives are kept for 90 days by default and are listed on the panel's **Archives** page, where they can be restored into another server or deleted permanently; see [Archives of removed servers](/en/operations/backup#archives). Before the run, select **Cancel request** on the console or the **Settings** page to withdraw it; a deletion requested by an Admin can be cancelled only by an Admin. A server that was given up counts toward the account's quota until it has been processed.

With world cleanup enabled, worlds nobody has played for more than 15 days are backed up and then deleted, except in team mode. See [World cleanup](/en/operations/backup#world-cleanup).

## Quotas {#quotas}

The Owner can set a quota for each account, limiting how many servers it owns and their total CPU, memory and storage; with [Self-service servers](/en/guide/administration#self-service) on, accounts without their own quota use the default quota. Quotas are checked:

- When a server is self-created, at the selected size.
- When a server is claimed, at the server's actual size.
- When the CPU or memory of an owned server is raised.
- When an account receives servers through an account migration.

An action that would exceed the quota is refused. Lowering a quota restricts later actions only and leaves existing servers alone. To set quotas, see [Quotas](/en/guide/administration#quotas).
