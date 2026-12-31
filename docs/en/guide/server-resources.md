---
title: Performance and resources
description: View the CPU, memory and disk usage of a server, investigate lag, change memory and the disk quota, and the rules for account quotas.
searchWords:
  lag: slow latency TPS
  disk-full: hard drive full
---

# Performance and resources {#server-resources}

Each server has its own memory limit, CPU limit and disk quota, which are changed under **Settings → Resources**. Current usage is shown on the **Monitoring** tab.

## Resource usage {#resource-usage}

The **Monitoring** tab shows the current CPU, memory and disk usage, and charts of CPU and memory for the last hour with their peak values. It updates every 15 seconds. Usage is also shown while the server is starting. After the server stops, the page shows the charts of the hour before the stop.

| Item | Meaning |
| --- | --- |
| CPU | Percentage of **CPU Limit**, or the number of cores in use if no limit is set. |
| Memory | Usage and limit of the whole server process, including memory outside the Java heap. It is therefore higher than the value shown by plugins. |
| Disk usage | Space used, the quota, and the time of the last measurement. |

After **Memory** or **CPU Limit** is changed, usage is shown against the limits currently in force until the server is restarted.

**Activity** lists recent starts, stops and crashes with their causes. The charts start over after the platform restarts.

## Memory {#memory}

To change the memory (RAM) of a server:

1. Open the **Settings** tab and change **Memory** under **Resources**.
2. Select **Save Config**, then **Restart**.

The Java heap is sized from this value, so `-Xmx` is not needed. Memory cannot exceed the [quota](#quotas) of the account and is also limited by the memory available on the host. The highest value that the account quota allows is shown below **Memory**. Administrators see the highest value that the free memory of the host allows; a higher value can still be saved, but the server may then fail to start after a restart for lack of memory.

If the console shows "The server process exceeded its memory limit", add memory, remove some plugins or mods, or reduce the view distance.

## Lag {#lag}

Check in this order:

1. **Resource usage**: look at the CPU and memory charts for the last hour on the **Monitoring** tab.
2. **CPU close to the limit**: if **CPU Limit** is set and usage is close to 100%, raise or clear it in **Settings**. The change takes effect after a restart. The game mainly uses one CPU core. If usage stays around one core or above, more cores help little; lower the view distance or remove plugins, and check the result with `mspt`.
3. **Out of memory**: if **Activity** or the log reports running out of memory (`OutOfMemoryError`), [add memory](#memory). Java gradually uses the memory it is given, so usage that stays close to the limit is normal.
4. **View distance**: lower **View distance (chunks)** and **Simulation distance (chunks)** in `server.properties`, for example to 8 and 6. The change takes effect after a restart.
5. **Plugins and mods**: on the **Plugins and mods** tab, disable recently installed items one at a time, restart, and see whether the lag improves.
6. **Profiling**: run `mspt` or `tps` in the console (Paper and Purpur). For a detailed analysis, install [spark](https://spark.lucko.me/) and run `spark profiler`. The panel does not show TPS.

If all servers on the platform lag, the host is usually overloaded. If only some players have high latency, the cause is usually their network.

## Disk quota {#disk-quota}

**Storage** is the disk quota of a server. It is entered at creation and can be changed in **Settings**. The new value must be larger than the space already used.

- Usage covers the worlds, plugins, configuration, logs and temporary files in the root directory of the server, and is still measured after the server stops. Backups do not count towards this quota. Every file and folder counts as at least 4 KiB, so with many small files the usage is higher than the sum of the file sizes.
- Files that a server writes outside its root directory, for example to `/tmp`, do not count towards the quota and are limited to 5 GiB per server. Above this limit, the process is ended immediately, which counts as a [crash](/en/guide/server-power#crash-restart), and these files are deleted.
- The platform measures about once a minute, and again soon after files were deleted or uploaded or a background file operation ended. With many servers or large files, updates may be delayed by several minutes, so usage may exceed the quota for a short time.
- One measurement covers up to 5 minutes and 10 million files and folders. A measurement that reaches a limit is incomplete, and the usage shown is a lower bound.
- After 3 failed or incomplete measurements in a row, a running server is not affected while the known usage is below the quota. If the known usage is at least 90% of the quota, or no usage has been determined yet, starting and restarting are blocked until a measurement succeeds.
- Before uploading, extracting or copying files, the platform checks the remaining space and refuses the operation if there is not enough. If the space runs out during packing, the operation is cancelled and an existing archive of the same name is kept.
- A file operation interrupted by a power loss or similar leaves temporary files behind. The platform removes them after a few hours.
- If the disk of the host is full, writes may fail even when the quota has space left.
- If the cluster uses a storage class that enforces volume sizes, the quota should not exceed the size of the world volume at creation.

### Disk full {#disk-full}

At 90% of the disk quota, the panel shows a warning. At 100%, the server stops and cannot start until usage goes down; the message that refuses a start names the last measured usage and the quota. To solve this:

1. Increase **Storage** under **Settings → Resources** and save; or open the **Files** tab and delete files that are not needed, for example old logs in `logs`, old worlds left after renaming, and archives that have been extracted. The file manager works while the server is stopped.
2. Wait a few minutes until **Disk usage** on the **Monitoring** tab shows a new sample time and the usage is below the quota.
3. Select **Wake**. The server does not start again by itself.

While the **Monitoring** tab shows "Measuring the disk usage failed 3 times in a row", the server cannot be started or restarted; a running server is not affected. The usual cause is too many files: on the **Files** tab, pack folders that contain many small files, then delete the original folders. The restriction ends after a successful measurement below the quota.

If the panel keeps showing "Current disk usage is unavailable", [check the state of the platform](/en/operations/troubleshooting#check-status) on the host.

## Account quotas {#quotas}

The platform Owner can limit how many servers each account owns and their total CPU, memory and storage; see [Quotas](/en/guide/administration#quotas). The following actions are refused if they exceed the quota:

- creating or claiming a server;
- increasing the CPU, memory or storage of a server;
- receiving servers through an account transfer.

All servers count towards the quota, including stopped ones, and so do [programs](/en/guide/programs) under the same rules. Lowering a quota does not affect existing servers and programs.

If the account has a CPU quota, every server must have a **CPU Limit** before its memory or storage can be increased.

If a server has no owner, or its owner has no quota, the owner and managers can only reduce the memory, storage and CPU limit; only a platform administrator can raise them.
