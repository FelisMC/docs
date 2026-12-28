---
title: Server does not start
description: Look up the message shown by the panel to find why a server fails to start, keeps crashing, runs out of memory or stops by itself.
searchWords:
  server-problems: cannot start will not start failed to start
---

# Server does not start {#server-problems}

All solutions on this page are carried out in the panel. Problems that require signing in to the host are described in [Installation and platform problems](/en/operations/troubleshooting).

## Finding the cause {#find-the-cause}

1. Open the **Console** tab of the server, read the notice at the top, and expand **Technical details**.
2. Look for the last error in the log. If the server has stopped, the log is under **Saved log**.
3. Find the message shown by the panel in this table:

| Message in the panel | Cause and solution |
| --- | --- |
| Waiting for resources and scheduling; Insufficient schedulable memory | [Not enough memory on the host](#host-memory) |
| Resume is waiting for memory; Resume is waiting for CPU | [Not enough memory on the host](#host-memory) |
| The server process exceeded its memory limit; Java ran out of memory and the process exited | [Not enough memory for the server](#out-of-memory) |
| Timed out · retrying; Failed to start | [Startup timeout](#timeout) |
| The server kept crashing and is no longer restarted | [Repeated crashes](#crash) |
| The server software could not be installed | [Server software installation failed](#install-failed) |
| The disk usage reached the quota; Measuring the disk usage failed 3 times in a row | [Disk full](/en/guide/server-resources#disk-full) |
| The platform's limit on running servers has been reached; The startup cooldown has not elapsed | [Platform limits](#platform-limits) |
| This server's world is being backed up…; This server's files are being changed…; A world export or file download is running… | [The world is in use](#world-busy) |
| Server pending reclamation; Server pending deletion | [Giving up or deleting a server](/en/guide/delete-server#give-up-or-delete) |

## Not enough memory on the host {#host-memory}

The host does not have enough free memory to start this server or to resume it from hibernation.

- Stop other servers that are not in use. The platform then continues the start automatically.
- Or reduce the memory of this server under **Settings → Resources**, then select **Wake**.
- If that is not enough, the host needs more memory.

If the message mentions CPU, stop other servers or add CPU to the host.

A hibernated server keeps the memory setting it had before hibernation, so a changed memory setting does not affect a resume that is waiting. Select **Stop** and then **Wake** to request memory again with the current setting. The world was saved before hibernation.

## Not enough memory for the server {#out-of-memory}

The server used more memory than its limit and the process was killed (exit code 137). If **Activity** shows "Java ran out of memory and the process exited" (exit code 3), or the log contains `OutOfMemoryError`, the Java heap is exhausted; the solution is the same.

1. Increase the memory under **Settings → Resources**, save and start the server; see [Memory](/en/guide/server-resources#memory).
2. If the account quota is used up, the platform Owner can change the [quota](/en/guide/administration#quotas). Alternatively, remove some plugins or mods and reduce the view distance.

## Startup timeout {#timeout}

By default, a server must finish starting within 5 minutes. After a timeout, the platform retries 3 times with the status **Timed out · retrying**, and then changes the status to **Failed to start**.

1. Check where the log stops, and whether the server is still loading or has reported an error.
2. If the log shows an error, solve that error. The usual causes are incompatible mods and missing dependencies.
3. If the log is still advancing, or its last line contains `fetching` (the server software is being downloaded), raise the [Start time limit](/en/guide/server-settings#change-settings) in the settings, to at most 60 minutes. The new limit applies as soon as it is saved and the current start continues, so **Retry start** is not needed. More memory and CPU, or fewer mods, also shorten the start. The first start, the first world generation and large modpacks take longer.
4. If the status is **Failed to start** and the log shows an error, solve it, then select **Retry start**. This interrupts the current start and begins again.

## Repeated crashes {#crash}

After more than 3 crashes in a row, the platform stops restarting the server, and players joining do not start it either. The count starts over after an hour without a crash; the limit is set under [Restart after a crash](/en/guide/server-power#crash-restart).

1. Read **Last output before the process exited** at the top of the **Console** tab or under **Activity** on the **Monitoring** tab, and look for the names of plugins or mods.
2. Act on the most recent change:

   | Recent change | Solution |
   | --- | --- |
   | A plugin or mod was installed or updated | Select **Disable** on the **Plugins and mods** tab, then start the server |
   | The server software or game version was changed | Change back to the previous version and [restore the backup made before the change](/en/guide/server-backups#restore) |
   | A configuration file was edited | Undo the change, or delete the file so that it is created again at the next start |
   | A world was imported | Make sure the game version is not older than the version of the world; see [Importing a world](/en/guide/import-world) |
   | Nothing was changed | [Restore](/en/guide/server-backups#restore) the latest good backup |

3. Select **Wake**.

If the cause is "Files outside the server's root folder exceeded 5 GiB", a plugin or mod has written a large amount of data to a directory such as `/tmp`. Disable it, or set its data directory to a path inside the files of the server.

`UnsupportedClassVersionError` or `class file version` in the log means that the Java version is too old. Choose a newer Java version under **Settings → Server software**.

The `crash-reports` directory contains more detailed reports. Include them when asking a plugin author for help; see [What to include when asking for help](/en/guide/console#ask-for-help).

## Server software installation failed {#install-failed}

If the panel shows "The server software could not be installed", the server files could not be prepared. **Technical details** shows the last output of the installation. The **Console** tab shows more of it, starting with the last 2000 lines. The platform Owner can view the whole output on the host; see [The server software cannot be installed](/en/operations/troubleshooting#software-install).

- **Custom jar**: make sure that the path under **Settings → Server software** matches the location of the jar in **Files**. If the jar has not been uploaded yet, upload it before starting the server.
- **Other server software**: the download site is usually unavailable for a moment. Wait a few minutes and select **Retry start**, or choose another build.
- If several attempts fail, act on the error in the installation output.

If the message says "The required Java runtime is not ready yet", the platform is still downloading the runtime. The first download after installation usually takes a few minutes; try again later. If the message persists, see [The Java runtime is unavailable](/en/operations/troubleshooting#runtime-unavailable).

## Platform limits {#platform-limits}

| Message | Solution |
| --- | --- |
| The platform's limit on running servers has been reached | Stop another server, or wait until one stops. The platform Owner [sets the limit](/en/guide/platform-settings#wake-policy). |
| The startup cooldown has not elapsed | Wait for the time shown and try again. |
| This exceeds the quota | The message lists the amount in use, the amount after the change and the limit. Stop and give up servers that are not in use, or have the platform Owner change the [quota](/en/guide/administration#quotas). |
| Another platform task is running | Wait until the task has finished. Server starts are also held while a node is under maintenance. |

## The world is in use {#world-busy}

A backup, restore, export or file transfer has not finished. Check **Recent operations** on the **Backups** tab and **Background operations** on the **Files** tab, and start the server when they are done. If a backup or file is being downloaded, wait until the browser has finished the transfer.

## The server stops by itself {#stopped-by-itself}

**Activity** on the **Monitoring** tab shows why the server stopped:

| Activity | Explanation |
| --- | --- |
| Stopped automatically with no players online | [Idle handling](/en/guide/server-power#idle) stopped it. Turn it off to keep the server running. |
| The server process exited normally | Someone ran `/stop` in the game, or a plugin or mod shut the server down. For restarts issued by plugins, see [Restarting](/en/guide/server-power#restart). |
| Server stopped (by a person, a scheduled task or platform maintenance) | Someone stopped the server, a [scheduled task](/en/guide/schedules) contains a stop step, or the platform is under maintenance. Check the results on the **Schedules** tab, or ask the collaborators and admins of the server. |
| Stopped by the disk quota | See [Disk full](/en/guide/server-resources#disk-full). |
| The host ran out of memory and ended the server; the platform starts it again | Run fewer servers at the same time, or add memory to the host. |
| The host ran out of disk space and ended the server; it starts again once space is free | An admin [frees disk space on the host](/en/operations/storage#free-space). |
| The host restarted; the server stayed stopped as set | See [Resume after a host restart](/en/guide/server-power#resume-after-host-restart). |

## Problems that must be solved on the host {#contact-admin}

The following cannot be solved on the server page of the panel. With access to the host, see [Installation and platform problems](/en/operations/troubleshooting). Without access, send the [relevant information](/en/guide/console#ask-for-help) to an admin:

- messages about storage volumes, image pulls or nodes;
- a server that shows **Status unavailable** for a long time;
- disk usage that stays unavailable;
- a need for a higher quota or more host memory.
