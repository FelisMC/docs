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
   | Warn, then restart | Sends a warning command, waits 60 seconds, then restarts |
   | Stop, back up, start | Stops the server, backs it up, then starts it |
   | Save, then back up | Runs `save-all`, then backs up |

3. Choose the **Execution mode**:
   - **Once a day**: set the time and the days of the week;
   - **Repeat**: choose an interval, counted from 00:00 each day;
   - **One time only**: set the date and time.
4. Check the **Time zone**. It defaults to the time zone of the browser.
5. If the task contains a stop, restart, force stop or backup, choose under **Warn players** how long before the run online players are notified. The default is 5 minutes.
6. Select **Create**.

**Run now** runs a task immediately to check that it works as intended. The warning set under **Warn players** is not sent in this case. Stop and restart steps still give a 30-second notice in the game; a force stop disconnects players immediately. During the countdown of a stop or restart step, [Cancel stop](/en/guide/server-power#stop) is available on the server page.

To pause a task, turn off **Enabled**.

## Steps {#steps}

| Step | While the server is running | While the server is stopped |
| --- | --- | --- |
| Console command | Runs one single-line command of up to 1,024 bytes | The whole task is skipped |
| Delay | Waits 1 to 3600 seconds | Waits 1 to 3600 seconds |
| Start | Continues with the next step | Starts the server |
| Stop | Stops the server | Continues with the next step |
| Restart | Restarts the server | Continues with the next step |
| Force stop | Ends the process immediately without saving the world | Continues with the next step |
| Backup | Backs up while players stay online; if that is not possible, stops the server, backs up and starts it again | Backs up directly |

On a hibernated server, console commands and restarts are passed over and the task continues with the next step; a stop or force stop stops the server, a start resumes it, and a backup runs directly.

A task has 1 to 10 steps, with at most one backup step, and cannot consist of delays only.

## Limits {#limits}

- Each server can have up to 20 tasks.
- The interval can be 1, 5, 10, 15 or 30 minutes, or 1, 2, 3, 4, 6, 8 or 12 hours. A task with a start, stop, restart, force stop or backup step cannot repeat more often than once an hour.
- **Disable after N runs (optional)** accepts 1 to 10000; leave it empty for no limit. **Run now** counts as a run. Enabling the task again resets the count.

## Results {#results}

| Result | Meaning |
| --- | --- |
| Succeeded | All steps were completed. |
| Skipped | The server was not running, so the command could not be run; or the server was already in the target state; or, while the task was waiting for the server to stop, the stop was cancelled or the server was started. The remaining steps are not run. |
| Failed | A step failed and the remaining steps were not run. A server that the task had stopped is started again. |
| Missed | The platform could not run the task within 10 minutes of its time, for example because the host was off. The task runs at its next scheduled time. |

For solutions, see [A schedule did not run](/en/operations/troubleshooting#schedule-errors).

## Rules {#rules}

- A task starts within about 15 seconds of its scheduled time. While it runs, it cannot be edited, deleted or run again.
- If other steps follow a start or restart, the task waits up to 15 minutes for the server to be ready, or up to the [Start time limit](/en/guide/server-settings#change-settings) if that is longer. If other steps follow a stop, it waits until the server has fully stopped.
- A task runs with the permissions of the account that last saved it. If that account loses its access or is disabled, or the server changes owner, the task is turned off until an account with access saves it again.
- A time that does not exist because of a daylight saving change runs one hour earlier. A time that occurs twice runs once.
- Deleting a server deletes its tasks.
