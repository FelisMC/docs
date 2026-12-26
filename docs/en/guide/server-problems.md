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
| The server process exceeded its memory limit | [Not enough memory for the server](#out-of-memory) |
| Timed out · retrying; Failed to start | [Startup timeout](#timeout) |
| The server kept crashing and is no longer restarted | [Repeated crashes](#crash) |
| The server software could not be installed | [Server software installation failed](#install-failed) |
| The disk usage reached the quota; Measuring the disk usage failed 3 times in a row | [Disk full](/en/guide/server-resources#disk-full) |
| The cluster's running-server limit has been reached; The startup cooldown has not elapsed | [Platform limits](#platform-limits) |
| The world is undergoing restoration, backup, export… | [The world is in use](#world-busy) |
| Server pending reclamation; Server pending deletion | [Giving up or deleting a server](/en/guide/delete-server#give-up-or-delete) |

## Not enough memory on the host {#host-memory}

The host does not have enough free memory to start this server or to resume it from hibernation.

- Stop other servers that are not in use. The platform then continues the start automatically.
- Or reduce the memory of this server under **Settings → Resources**, then select **Wake**.
- If that is not enough, the host needs more memory.

If the message mentions CPU, stop other servers or add CPU to the host.

A hibernated server keeps the memory setting it had before hibernation, so a changed memory setting does not affect a resume that is waiting. Select **Stop** and then **Wake** to request memory again with the current setting. The world was saved before hibernation.

## Not enough memory for the server {#out-of-memory}

The server used more memory than its limit and the process was killed (exit code 137). `OutOfMemoryError` in the log means that the Java heap is exhausted; the solution is the same.

1. Increase the memory under **Settings → Resources**, save and start the server; see [Memory](/en/guide/server-resources#memory).
2. If the account quota is used up, the platform Owner can change the [quota](/en/guide/administration#quotas). Alternatively, remove some plugins or mods and reduce the view distance.

## Startup timeout {#timeout}

By default, a server must finish starting within 5 minutes. After a timeout, the platform retries 3 times with the status **Timed out · retrying**, and then changes the status to **Failed to start**.

1. Check where the log stops, and whether the server is still loading or has reported an error.
2. If the log shows an error, solve that error. The usual causes are incompatible mods and missing dependencies.
3. If the server is still loading, raise the [Start time limit](/en/guide/server-settings#change-settings) in the settings, to at most 60 minutes. Alternatively, add memory and CPU, or remove some mods. The first start, the first world generation and large modpacks take longer.
4. If the status is **Failed to start**, select **Retry start**.

## Repeated crashes {#crash}

After more than 3 crashes in a row, the platform stops restarting the server, and players joining do not start it either. The count starts over after an hour without a crash; the limit is set under [Restart after a crash](/en/guide/server-power#crash-restart).

1. Read **Last output before the process exited** at the top of the **Console** tab and look for the names of plugins or mods.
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

If the panel shows "The server software could not be installed", the server files could not be prepared. **Technical details** shows the last output of the installation. The **Console** tab shows more of it, starting with the last 200 lines. The platform Owner can view the whole output on the host; see [The server software cannot be installed](/en/operations/troubleshooting#software-install).

- **Custom jar**: make sure that the path under **Settings → Server software** matches the location of the jar in **Files**. If the jar has not been uploaded yet, upload it before starting the server.
- **Other server software**: the download site is usually unavailable for a moment. Wait a few minutes and select **Retry start**, or choose another build.
- If several attempts fail, act on the error in the installation output.

If the message says that the required Java runtime has not been copied to the platform registry yet, the platform is still preparing the runtime. Try again later. If the message persists, see [The Java runtime is unavailable](/en/operations/troubleshooting#runtime-unavailable).

## Platform limits {#platform-limits}

| Message | Solution |
| --- | --- |
| The cluster's running-server limit has been reached | Stop another server, or wait until one stops. The platform Owner [sets the limit](/en/guide/platform-settings#wake-policy). |
| The startup cooldown has not elapsed | Wait and try again. |
| This exceeds the quota | Stop and give up servers that are not in use, or have the platform Owner change the [quota](/en/guide/administration#quotas). |
| Node maintenance is running | Wait until the maintenance has finished. |

## The world is in use {#world-busy}

A backup, restore, export or file transfer has not finished. Check **Recent operations** on the **Backups** tab and **Background operations** on the **Files** tab, and start the server when they are done. If a backup or file is being downloaded, wait until the browser has finished the transfer.

## The server stops by itself {#stopped-by-itself}

**Activity** on the **Monitoring** tab shows why the server stopped:

| Activity | Explanation |
| --- | --- |
| Stopped automatically with no players online | [Idle handling](/en/guide/server-power#idle) stopped it. Turn it off to keep the server running. |
| The server process exited normally | Someone ran `/stop` in the game, or a plugin or mod shut the server down. For restarts issued by plugins, see [Restarting](/en/guide/server-power#restart). |
| Stopped by the disk quota | See [Disk full](/en/guide/server-resources#disk-full). |
| The host restarted; the server stayed stopped as set | See [Resume after a host restart](/en/guide/server-power#resume-after-host-restart). |

## Problems that must be solved on the host {#contact-admin}

The following cannot be solved on the server page of the panel. With access to the host, see [Installation and platform problems](/en/operations/troubleshooting). Without access, send the [relevant information](/en/guide/console#ask-for-help) to an admin:

- messages about storage volumes, image pulls or nodes;
- a server that shows **Status unavailable** for a long time;
- disk usage that stays unavailable;
- a need for a higher quota or more host memory.
