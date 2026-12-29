---
title: Deleting and recovering
description: Giving up or deleting a server, recovering the world of a removed server, and the rules for servers nobody joins.
searchWords:
  give-up-or-delete: delete server remove server
---

# Deleting and recovering {#retire}

A server can be given up by its owner, deleted by an admin, or removed by the platform because nobody has joined it for a long time. In each case the world is archived first, and the archive is kept for 90 days by default:

| Way | Done by | Result |
| --- | --- | --- |
| Giving up a server | Server owner or admin (Community hosting only) | The server no longer belongs to its owner, and other users can claim it |
| Deleting a server | Admin | The server record is deleted, and its name and subdomain can be used again |
| [Nobody joins for a long time](#idle-removal) | The platform, automatically (Community hosting only) | Same as giving up the server |

To shut a server down for a while, **Stop** is enough. A stopped server uses no memory or CPU.

## Giving up or deleting a server {#give-up-or-delete}

1. It is recommended to download the world first, with **Export world** on the **Backups** tab.
2. Open the **Settings** tab and select **Give up** or **Delete** under **Danger zone**.
3. Enter the ID of the server, which is the lowercase name generated at creation, for example `survival`. Confirm with **Give up server** or **Delete server**.
4. The server begins to stop, with a 30-second notice if players are online, and is processed at the next reclaim run, within 15 minutes. With off-site copies enabled, the world is removed after its off-site copy is complete, usually within an hour.

Until the platform starts removing the world, the request can be undone with **Cancel request** on the server page. A deletion requested by an admin can only be cancelled by an admin. After cancelling, the server stays stopped and must be started manually. Once the removal has started, it cannot be cancelled; the world can be [recovered](#recover) from its archive after the removal has finished.

Giving up a server clears its display name, extra ports, advanced startup settings and notification settings, and resets its autostart policy, automatic stop, start time limit and handling of crashes and host restarts to the defaults; the next owner sets them again. A server whose creation was interrupted and that has no world yet can also be given up or deleted, which makes its name available again.

A [protected server](/en/guide/servers#permissions) cannot be given up, and only the platform Owner can delete it. Enabling protection withdraws a pending request to give up or delete the server.

A server used by the [player entry policy](/en/guide/player-entry#entry-policy) cannot be deleted. The platform Owner must first choose another server under **Platform settings → Player entry**.

In a [multi-node deployment](/en/guide/distributed), a world on a lost node cannot be archived, so a request to give up or delete its server waits for the node. When the node returns, the world is archived and removed as usual. If the node cannot return and the world has not been archived yet, the platform Owner can select **Confirm the world is lost and delete** on the page of the server pending deletion and enter the ID of the server. The server and its world storage are then deleted at the next reclaim run without an archive; existing backups stay until they expire.

## Recovering a removed world {#recover}

1. Prepare a server to receive the world: [claim](/en/guide/create-server#claim) the original server again, or [create a new one](/en/guide/create-server#create-server). Use the same server software and game version as the original server; the name may differ.
2. Open **Archives** in the sidebar of the panel and find the archive by the name of the original server. Users see the archives of servers they owned; admins also see those of other users. The archives of a server that was [protected](/en/guide/servers#permissions) when it was deleted are visible only to the platform Owner and its former owner.
3. Select **Restore**, choose the receiving server under **Restore into**, and select **Confirm restore**.

   All existing files of that server are replaced.
4. When the restore has finished, open the server and select **Wake**.

An archive contains worlds, plugins, mods and configuration. Panel settings such as memory, autostart policy and collaborators must be entered again. Archives are permanently deleted after the time shown under **Expires**.

To only save the world to a computer, select the download button of the archive under **Archives**; no server is needed. Everyone who can see an archive can download it, and the file has the same contents as a [downloaded backup](/en/guide/server-backups#download). Keep the page open while the download is prepared; it can be closed once the transfer has started.

## Servers nobody joins {#idle-removal}

In **Community hosting**, a server that no player has joined for 15 days in a row is archived and released automatically. Team operations mode (the default) has no such rule.

- **How time is counted**: from the last time a player joined. Starting the server, keeping it running, opening the panel and creating backups do not reset the count.
- **Which servers**: those of all users, including admins and the platform Owner. [Protected servers](/en/guide/servers#permissions) are exempt.
- **Removal date**: from at least 3 days before the removal, the server list and the **Console** and **Settings** tabs of the server show its date. If a player joins, the removal is called off and the count starts again.
- **Reminders**: an e-mail is sent to the verified address of the server owner 3 days and 1 day before removal. If the platform has no mail service or the owner has no verified address, no reminder is sent and the server is still removed.

A server is kept as long as at least one player joins it every 15 days. If it will not be used for a long time, [export the world](/en/guide/server-backups#download) first and keep it on a computer.

The platform Owner can protect a single server, which keeps it from being removed for inactivity. For platform-wide options, see [World cleanup](/en/operations/backup#world-cleanup).

If a server has already been removed, follow [Recovering a removed world](#recover).
