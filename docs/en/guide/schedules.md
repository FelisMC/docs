---
title: Scheduled tasks
description: Restart, back up or post messages automatically at set times, with the steps, limits and rules of scheduled tasks.
searchWords:
  schedules: automatic restart daily restart automatic backup announcement cron
---

# Scheduled tasks {#schedules}

A scheduled task runs a series of steps automatically at set times, such as a restart, a backup or a console command. Tasks are managed on the **Schedules** tab of the server.

## Preset tasks {#ready-made}

While a server has no tasks, the page offers three presets:

- restart every day at 04:00;
- back up every day at 05:00;
- post a chat message every 30 minutes.

Select one, check the time and content, and select **Create**.

## Creating a task {#new-task}

1. Open the **Schedules** tab and select **New task**.
2. Under **Steps**, choose a template, or select **Add step** to add steps one by one:

   | Template | What it does |
   | --- | --- |
   | Warn, then restart | Sends a warning command, waits 30 seconds, then restarts after a further 30-second notice in the game |
   | Stop, back up, start | Stops the server, backs it up, then starts it |
   | Save, then back up | Runs `save-all`, then backs up |

3. Choose the **Execution mode**:
   - **Once a day**: set the time and the days of the week;
   - **Repeat**: choose an interval, counted from 00:00 each day;
   - **One time only**: set the date and time.
4. Check the **Time zone**. It defaults to the time zone of the browser.
5. If the task contains a stop, restart, force stop or backup, choose under **Warn players** how long before the run online players are notified. The default is 5 minutes.
6. Select **Create**.

**Run now** runs a task immediately to check that it works as intended. The warning set under **Warn players** is not sent in this case. Stop and restart steps still give a 30-second notice in the game; a force stop disconnects players immediately. During the countdown of a stop step, [Cancel stop](/en/guide/server-power#stop) is available on the server page. During the countdown of a restart step, the restart is called off by turning the task off, deleting it or stopping the server.

A task that runs one time only, or that reaches its number of runs, turns off after **Run now** and has no further scheduled run.

To pause a task, turn off **Enabled**.

If a task is turned off, deleted or moved to another time after players were warned, the players online are told in the game that it was called off.

## Steps {#steps}

| Step | While the server is running | While the server is stopped |
| --- | --- | --- |
| Console command | Runs one single-line command of up to 1,024 bytes. A command that consists only of `restart` is saved as a **Restart** step | The whole task is skipped |
| Delay | Waits 1 to 3600 seconds | Waits 1 to 3600 seconds |
| Start | Continues with the next step | Starts the server |
| Stop | Stops the server | Continues with the next step |
| Restart | Restarts the server | Continues with the next step |
| Force stop | Ends the process immediately without saving the world | Continues with the next step |
| Backup | Backs up while players stay online; for exceptions, see below | Backs up directly |

On a hibernated server, console commands and restarts are passed over and the task continues with the next step; a stop or force stop stops the server, a start resumes it, and a backup runs directly.

If a running server cannot be backed up immediately, the backup step proceeds as follows:

- While another operation uses the world, the node is under maintenance or offline, or the server is still starting, the task waits for up to 2 hours and the server keeps running.
- If the server failed to start or its console has not responded for about 3 minutes, the task stops the server, backs it up and starts it again, and the result says so.
- If the backup cannot start for any other reason, the task retries for about 3 minutes, then fails and shows the reason. The server keeps running.

While two backups are already running on the same node, or another task is backing up the same server, a scheduled backup waits for its turn without a time limit, and the server keeps running. A stop step that precedes a backup waits for the same turn before it stops the server.

Backups made by tasks have a limit of their own: 7 per server by default, after which the oldest is removed. [Daily automatic backups](/en/guide/server-backups#automatic) are not affected. By default, hourly backups reach back only about 7 hours. The platform Owner can raise the limit under [Backup and audit retention](/en/guide/platform-settings#retention).

A task has 1 to 10 steps, with at most one backup step, and cannot consist of delays only.

## Limits {#limits}

- Each server can have up to 20 tasks.
- The interval can be 1, 5, 10, 15 or 30 minutes, or 1, 2, 3, 4, 6, 8 or 12 hours. A task with a start, stop, restart, force stop or backup step cannot repeat more often than once an hour.
- **Disable after N runs (optional)** accepts 1 to 10000; leave it empty for no limit. **Run now** counts as a run. After the last allowed run, the task turns off; enabling it again resets the count.

## Results {#results}

| Result | Meaning |
| --- | --- |
| Completed | All steps were completed, and a server that was started or restarted is ready. |
| Partly run | The server was hibernated, so console commands or restarts were not run; the other steps were completed. |
| Skipped | The server was not running, so the command could not be run; or the server was already in the target state; or, during the task, the server was started or stopped manually, the stop was cancelled or the task was turned off. The remaining steps are not run. |
| Failed | A step failed, or the server could not be started, and the remaining steps were not run. A server that the task had stopped is started again; if it is stopped manually before that, it stays stopped and the result remains Failed. While the [disk quota](/en/guide/server-resources#disk-quota) blocks starting, a task that would start the server again after stopping it fails before the stop, and the server keeps running. If the server does not answer a console command in time, the result states that the command may have run; it is not sent again. |
| Missed | The platform could not run the task within 10 minutes of its time, for example because the host was off. The task runs at its next scheduled time. |

A red dot appears next to the **Schedules** tab when the last run of an enabled task failed or was missed.

While the clock of the host is not synchronised after a start, no task is recorded as missed for up to 15 minutes. A one-time task recorded as missed before its time because the clock was ahead is turned on again once the clock is correct.

For solutions, see [A schedule did not run](/en/operations/troubleshooting#schedule-errors).

### Failure notifications {#failure-mail}

When a task fails or is missed, the platform sends an e-mail to the server owner. The requirements are the same as for other [e-mail notifications](/en/guide/server-settings#notifications). No e-mail is sent while the **Problems** notification is off.

While a task keeps failing or being missed, only the first e-mail is sent until the task succeeds again. When a task fails only from time to time, at most one e-mail is sent for it within 24 hours. Saving the task resets these limits. If several tasks of one server are due for a notification, they are combined into one e-mail.

## Rules {#rules}

- A task starts within about 15 seconds of its scheduled time. While it runs, it cannot be edited or run again. While it is waiting for other operations, in a delay or in the countdown of a restart, it can be turned off, which cancels the run; a server that the task had stopped is started again. In these states it can also be deleted if it has not stopped the server.
- If a task is changed or disabled while it is being edited, saving shows **Task changed**. **Load latest** discards the current edits; **Overwrite anyway** replaces the task with the content shown. If the task is deleted while it is being edited, the content is kept; select **Create** to save it as a new task.
- After a start or restart, the task waits up to 15 minutes for the server to be ready, or up to the [Start time limit](/en/guide/server-settings#change-settings) if that is longer. If other steps follow a stop, it waits until the server has fully stopped.
- The start, stop, restart, force stop and backup steps of all tasks of one server run one after the other. Once the backup of another task has copied the world, start, stop, restart and force stop steps no longer wait for it to be compressed and stored, unless that task starts the server afterwards. While such a step of another task is still in progress, or while a console command or a backup has to wait for another operation, such as a manual backup, a task shows **Waiting for other operations on this server or other backups on its node…** and waits for up to 2 hours, after which it fails. A restart, or a stop followed by a start, also waits up to 2 hours while another operation uses the world, and the server keeps running. While the platform temporarily cannot read the state of the server, the task also waits for up to 2 hours.
- When a server is started or a stopped server is backed up while another operation uses its world, the task waits for up to 15 minutes. If a server that the task stopped cannot be started for this reason, the result is Failed, and the server is still started once the world is free.
- A task runs with the permissions of the account that last saved it. If that account loses its access or is disabled, or the server changes owner, the task is turned off until an account with access saves it again. If the task is running at that moment, the remaining steps are not run, and a server that the task had stopped is started again.
- For a task that runs once a day or one time only, a time that does not exist because of a daylight saving change runs one hour earlier, and a time that occurs twice runs once. Tasks that repeat at intervals of up to one hour also run during the repeated hour; those with longer intervals run once.
- Deleting a server deletes its tasks.
