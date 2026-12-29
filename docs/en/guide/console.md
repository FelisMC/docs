---
title: Console and logs
description: Read server logs, send commands, find logs and crash reports after a stop, and the information to include when asking for help.
---

# Console and logs {#console}

The **Console** tab shows the live log of a server and runs game commands.

## Sending commands {#console-commands}

1. Make sure the server is **Running**.
2. Enter the command under **Server command**, for example `list`. The leading `/` is optional.
3. Press Enter or select **Send command**. The result appears in the log.

Common commands:

| Command | Effect |
| --- | --- |
| `list` | Lists online players |
| `say <message>` | Posts a message to all players |
| `op <player>` | [Makes a player an operator](/en/guide/server-players#op) |
| `whitelist on` | [Turns on the whitelist](/en/guide/server-players#whitelist) |
| `time set day` | Sets the time to day |
| `save-all` | Saves the world immediately |

For more commands, see [Game commands](/en/guide/game-settings#commands). Collaborators at the **Operator** level cannot run `op`, `deop`, `lp` and other permission commands, including indirectly through `execute`, clickable text or command blocks. Commands that can hide one also require the **Manager** level: `data modify` and `data merge` on blocks or storage, copied entity data, and backslashes in item, block or text data.

`stop` and `restart` have the same effect as the **Stop** and **Restart** buttons; see [Starting, stopping and hibernation](/en/guide/server-power#stop). While a backup is copying the world, `restart`, `save-all`, `save-on` and `save-off` are refused; send them again once the copy is complete.

If the connection is lost after a command is sent, the panel keeps the text and reports that the result is unknown. Check the log to see whether the command ran before sending it again.

## Reading logs {#logs}

| Content | Location |
| --- | --- |
| Log of a running server | **Console** tab |
| Log of the last run, after the server has stopped | **Saved log** on the **Console** tab; select **Load earlier lines** to go back |
| Older logs | The `logs` directory on the **Files** tab. The files are compressed as `.log.gz`; download and extract them to read them, for example with 7-Zip on Windows |
| Crash reports | The `crash-reports` directory on the **Files** tab |
| Output before the last crash | The notice at the top of the **Console** tab |
| Times and causes of starts, stops and crashes | **Activity** on the **Monitoring** tab |

The log reconnects by itself after an interruption. If the platform refuses to read the log, the console shows the reason; resolve it, then select **Reconnect**. The platform's own RCON connections are hidden from the log by default; use **Show RCON connection logs** to show them.

### Saved log {#stopped-logs}

Once a server has fully stopped, the **Console** tab shows the end of `logs/latest.log`. Minecraft creates this file anew at each start, so it covers only the last run.

## What to include when asking for help {#ask-for-help}

When asking an admin or a plugin author for help, include the following so that the problem can be located:

1. The name of the server and the time of the problem.
2. The status and the exact message shown by the panel, and the content of **Technical details**.
3. **Last output before the process exited**, or the newest file in `crash-reports`.
4. What changed before the problem, for example a new plugin, another version or a different amount of memory.
5. The **Request ID**, if the panel showed an error.

Logs may contain player names, IP addresses and chat messages. Remove them before publishing a log.
