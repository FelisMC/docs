---
title: Collaborators
description: Allow other panel accounts to manage a server, the permissions of the Operator and Manager levels, and the steps for adding and removing collaborators.
searchWords:
  collaborators: share access permissions team
---

# Collaborators {#collaborators}

A collaborator is a panel account that may manage one particular server. Each server has one owner and can have several collaborators. Collaborators are added by an admin or the platform Owner. On a [protected server](/en/guide/servers#permissions), only the platform Owner can add and remove them.

The permissions of a collaborator are independent of [operator status](/en/guide/server-players#op) inside the game. For running commands in the game only, operator status is enough.

## Levels {#levels}

| Level | Permissions |
| --- | --- |
| Operator | Start, stop, restart and resume the server, view logs and monitoring, send ordinary console commands, manage players and lists, back up now |
| Manager | Everything an operator can do, plus `op` and other permission commands, files, plugins and mods, schedules, LuckPerms, settings, and restoring and downloading backups |

Neither level includes giving up or deleting the server or managing collaborators. The full comparison is in [Permissions](/en/guide/servers#permissions). A **Manager** can read and change all files of the server, as well as the startup arguments and environment variables under **Advanced startup settings**, which may contain secrets. This level should be given only to trusted people.

## Adding a collaborator {#add-collaborator}

1. Make sure that the person has a panel account. If not, the platform Owner [creates a user](/en/guide/administration#create-user). In Community hosting, the person can also run `/link` in the game and sign in to the panel with the binding code, which creates the account.
2. As an admin, open the **Settings** tab of the server and find **Server collaborators** under **Access control and protection**.
3. Search for the account by username, player name or complete e-mail address and choose it under **Select an account**. A person who can already sign in to the panel can view and copy their username under **Account details** on the **Account** page. Otherwise, the platform Owner finds it under **Platform → Users**.
4. Choose **Operator** or **Manager** as the **Collaborator role** and select **Add collaborator**.

After signing in to the panel, the collaborator finds the server under **Servers**.

If the person has no way to sign in yet, the platform Owner opens the details of that user, selects **Create link** under **Sign-in link**, and sends the link to the person. The link is valid for 24 hours, can be used once, and signs in whoever opens it. In Team operations mode (the default), only admins and the owners and collaborators of servers can sign in to the panel, so add the collaborator first and create the link afterwards.

## Changing and removing collaborators {#change-collaborator}

- **Changing the level**: choose the new level from the drop-down list in the row of the collaborator.
- **Removing**: select **Remove**. It takes effect immediately.

If another admin has already changed or removed the collaborator, changing the level is refused and the list is refreshed. Check the list and try again.

When a collaborator is removed or changed to **Operator**, scheduled tasks last saved by this collaborator are turned off until an account with permission saves them again, and the collaborator's unfinished file uploads are cancelled.

When a server is assigned to another account, or is claimed after being given up, all its collaborators are removed.
