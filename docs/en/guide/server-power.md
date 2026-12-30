---
title: Starting, stopping and hibernation
description: Start, stop and restart a server, idle hibernation and the autostart policy, and recovery after crashes and host restarts.
searchWords:
  idle: always on keep running never sleep turns off
---

# Starting, stopping and hibernation {#power}

A server can be started and stopped in the panel, and can also start automatically when a player connects. By default, a server hibernates after 10 minutes with nobody online, which frees its memory for other servers.

## Starting {#start}

Select **Wake** at the top of the server page. For a hibernated server, the button is **Resume**. While the server starts, the **Console** tab shows the current stage; once it is ready, the status changes to **Running**.

By default, one start may take up to 5 minutes; the limit is changed with [Start time limit](/en/guide/server-settings#change-settings) in the settings. After a timeout, the platform retries 3 times. If the server is still not ready, the status changes to **Failed to start**; see [Server does not start](/en/guide/server-problems).

## Stopping {#stop}

Select **Stop**. If players are online, the server first sends an in-game notice, then disconnects them after 30 seconds, saves the world and shuts down. During the countdown, **Cancel stop** keeps the server running. After the countdown, wait until the status is **Stopped** before starting the server again.

Entering `stop` in the console has the same effect. When `/stop` is run in the game or a plugin shuts the server down, the server saves and stops at once, without this notice.

## Restarting {#restart}

Select **Restart** and confirm. The server disconnects online players, saves the world and starts again. Changes to plugins, mods and most settings take effect after a restart.

If players are online, the confirmation offers **Send an in-game notice and restart after 30 seconds**. During the countdown, **Cancel restart** keeps the server running, and players are told in the game that the restart was called off. When the option is not selected, the server restarts at once.

Entering `restart` in the console restarts the server at once, without a notice.

On Spigot, Paper and software derived from them, a restart issued by a plugin or by `/restart` in the game also starts the server again. It does not apply changes made in the panel to memory, CPU or version; these take effect the next time the server is restarted or started from the panel. When a plugin or mod only shuts the process down, the server stops and does not start again.

Regular restarts are set up as [scheduled tasks](/en/guide/schedules).

## Idle handling {#idle}

Idle handling determines what a server does while nobody is online. The settings are under **Settings → Start and run**:

| Setting | Values | Default |
| --- | --- | --- |
| Idle handling | On, off | On |
| Time without players | 5, 10, 15 or 30 minutes; 1 or 2 hours | 10 minutes |
| Idle action | **Hibernate**, **Stop** | **Hibernate** |

With **Idle handling** turned off and **Save Config** selected, the server keeps running and keeps using memory. The switch and the waiting time take effect as soon as they are saved. Changing the action from stopping to hibernation takes effect after a restart of the server.

The two actions differ as follows:

| Action | On the next connection | Resources used |
| --- | --- | --- |
| Hibernate | Resumes quickly and continues from the state before hibernation | A little memory (128 MiB) and swap; no CPU |
| Stop | Starts again and loads the world, which takes longer | No memory or CPU |

Hibernation requires enough [swap space](/en/guide/requirements#swap) on the host and a kernel of Linux 5.19 or later (the kernel of the RHEL 9 family also supports it). Otherwise, the server stops instead. Servers that run from an image always stop.

Changing files, installing plugins or mods, sending console commands and managing the whitelist or bans in the panel restarts the waiting time. Merely opening a page does not, and neither do schedules or operations carried out with an API key or by an AI tool.

If the number of players online cannot be read, idle handling pauses and the server keeps running.

::: tip Community hosting
In Community hosting, keeping a server running does not prevent its removal when [nobody joins for a long time](/en/guide/delete-server#idle-removal).
:::

### What is available during hibernation {#hibernate}

| Available | Requires resuming or stopping first |
| --- | --- |
| Resume, stop, change settings, edit the wake list, back up now | Files, plugins and mods, whitelist and bans, console commands |

The world is saved in full before hibernation, so stopping a hibernated server loses nothing that was saved. After a host restart, a hibernated server becomes **Stopped**, and its world is as saved before hibernation. If the host is short of memory or CPU, resuming shows **Resume is waiting for memory** or **Resume is waiting for CPU** and continues once the resource is free.

For servers that hibernate, the game's own lag watchdog is turned off (`max-tick-time` is set to `-1`) and the platform checks instead: a server that does not respond for 90 seconds in a row, or whose process still runs 5 minutes after its game port closed, is treated as [crashed](#crash-restart). Before starting it again, the platform waits up to 1 minute for the process to save the world and then ends it by force; changes since the last save may be lost.

## Autostart policy {#autostart}

The autostart policy determines whether a stopped or hibernated server starts when a player connects. It is changed under **Autostart policy** on the **Settings** tab:

| Policy | Effect |
| --- | --- |
| **Public — any player join wakes it** | A connection from any player starts the server. A [whitelist](/en/guide/server-players#whitelist) is recommended with this policy. |
| **Wake list — previous players with wake permission can start the server** | Players who have joined while the server was running can start it. First-time players cannot. |
| **Owner only — other players joining does not start it** | The server starts only when its owner, a collaborator or an admin connects. |

The policy does not apply to the server owner, collaborators and admins: they can start the server in the panel, or by connecting with their linked Minecraft account. The account of an admin must be [confirmed in the game](/en/guide/account#link-existing). The policy does not restrict who can join a running server; that is the purpose of the [whitelist](/en/guide/server-players#whitelist).

### Wake list {#wake-list}

With the wake list policy, players are added to the list when they first join. Under **Wake list** on the **Players** tab, **Revoke** takes the permission away from a player and **Allow again** restores it. A revoked player does not regain the permission by joining again. The list shows the in-game name each player had at the latest join; a player without a recorded name is shown as **Unknown player** until the next join.

When a server is given up, the list is cleared and the policy returns to **Owner only**. Both stay unchanged when the server is assigned to another account or moves with an account transfer.

## Crashes and host restarts {#recovery}

### Restart after a crash {#crash-restart}

By default, the platform restarts a server after a crash, including when it was killed for lack of memory or when its process exited before the start was complete. After more than 3 crashes in a row, the server stops and the **Console** tab shows the reason. Fix the problem, then select **Wake**. A server that stopped because of crashes does not start when a player connects.

The settings are under **Settings → Start and run**:

| Setting | Default | Description |
| --- | --- | --- |
| Restart after a crash | On | When off, the server stops after a crash. |
| Restart at most | 3 times in a row | 1 to 20. The count starts over after an hour without a crash. |

When the Java heap is exhausted (`OutOfMemoryError`), the server process exits at once and is treated as crashed. Adding `-XX:-ExitOnOutOfMemoryError` to the [JVM options](/en/guide/server-settings#startup-settings) turns this off. For servers that run from an image, the startup options of the image decide.

**Activity** on the **Monitoring** tab lists recent starts, stops and crashes with their causes.

### Resume after a host restart {#resume-after-host-restart}

After a power loss or restart of the host, servers that were running start again by default. With **Resume after a host restart** turned off under **Settings → Start and run**, the server stays stopped after the host restarts.

After a sudden power loss, starts, stops and changes to server settings made in the last 30 seconds or so before it may be lost, and the world returns to its last automatic save. Check these changes once the power is back, and repeat them if necessary.

Whether the host itself powers on after an outage depends on the hardware or the virtualisation platform, for example the "Restore on AC Power Loss" setting in the BIOS.

## Force stop and emergency stop {#not-responding}

### Force stop {#force-stop}

If a normal stop does not finish, select **Force stop** under **Settings → Danger zone**, read the notice and confirm.

::: warning
Force stop ends the process immediately without saving the world. Changes made since the last save may be lost.
:::

Until the process has exited, the panel shows **Stopping**, and the server cannot be started, restored from a backup or have its files changed.

### Emergency stop {#emergency-stop}

If force stop has no effect either, the platform Owner can select **Emergency stop** under **Settings → Danger zone** and confirm. Emergency stop shuts down the running instance of the server directly, without the 30-second notice. World data is kept; unsaved changes may be lost. The panel shows **Stopping** until the process has exited.

If the control API is offline and the panel cannot be used, the platform Owner expands **Technical details** below the error on the server page and runs the commands under **Host emergency shutdown procedure** on the host in order. Do not try to solve the problem by force-deleting the Pod or the world volume.

## Server statuses {#states}

| Status | Meaning |
| --- | --- |
| **Running** | The server is ready and players can join. |
| **Starting** | Resources are being prepared, the server software is being downloaded, or the world is loading. |
| **Stopping** | The world is being saved and the server is shutting down. |
| **Stopped** | The process has ended and uses no memory or CPU. |
| **Hibernating** | The world has been saved and the process is being frozen. |
| **Hibernated** | The process is frozen. Resuming continues from the frozen state. |
| **Timed out · retrying** | The start timed out and the platform is retrying. |
| **Failed to start** | The automatic retries are used up; see [Server does not start](/en/guide/server-problems). |

If the panel cannot read the status of a server for 12 seconds, it shows the time of the last successful read and keeps retrying.
