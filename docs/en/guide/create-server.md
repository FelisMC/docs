---
title: Creating a server
description: Create a Minecraft server and start it for the first time, with a description of every option and the conditions for self-service creation and claiming.
---

# Creating a server {#create-or-claim}

Admins and the platform Owner can create servers at any time. In Community hosting, regular accounts can [create their own servers](#self-service) or [claim](#claim) a server that has no owner.

## Create a server {#create-server}

1. Open **Servers** and select **New server** in the upper right corner.
2. Enter a **Server name**, in any language. The ID and address are generated from its Latin letters and digits. If that is not possible, for example because the name is entirely in Chinese, the platform assigns them, for example `server-1`. The ID and subdomain cannot be changed after creation; to choose them, select **Edit ID & address**.
3. Choose the **Server software**. The default is **Paper**, for plugins; choose Fabric, Forge, NeoForge or Quilt for mods. The differences are described in [Server software](/en/guide/software#types).
4. Choose the **Game version**. The newest release, the recommended build and the matching Java version are filled in automatically.
5. Enter **Memory** and **Storage**. For a small Paper or vanilla server, use the default of 4 GiB, or 2 GiB when memory is short. For a modpack, follow its author's instructions. Storage defaults to 10 GiB and can be changed later.
6. Choose an **Autostart policy**. With **Public — any player join wakes it**, a connection from any player starts the server; see [Autostart policy](/en/guide/server-power#autostart).
7. **Start after creation** is selected by default. Clear it if files must be uploaded before the first start, for example to [import a world](/en/guide/import-world#import).
8. Accept the Minecraft End User License Agreement (EULA) and select **Create**.

The panel then opens the page of the new server, and the server starts. If **Start after creation** was cleared, the server is in the **Stopped** state.

## First start {#first-start}

1. If the server is **Stopped**, select **Wake** on its page. The first start downloads the server software and generates the world; progress is shown on the **Console** tab. The download counts towards the [Start time limit](/en/guide/server-settings#change-settings), 5 minutes by default; raise it in **Settings** if the host reaches the download sites slowly.
2. Wait until the status changes to **Running**. If it changes to **Failed to start**, see [Server does not start](/en/guide/server-problems).
3. Copy the server address shown at the top of the page, add it in Minecraft Java Edition and join. If no address is shown there, see [Server address](#join-address).

By default, a server hibernates after 10 minutes with nobody online; see [Idle handling](/en/guide/server-power#idle).

::: warning Community hosting removes servers nobody joins
In Community hosting, a server that no player has joined for 15 days in a row is archived and released, even if it is kept running. Team operations mode (the default) has no such limit; see [Servers nobody joins](/en/guide/delete-server#idle-removal).
:::

## Server address {#join-address}

Once a root domain is set, the address of each server is `<subdomain>.<root domain>`. Without a root domain, players join with the IP address of the host, and the top of the server page shows one of the following:

| Top of the page | How to join |
| --- | --- |
| An IP address | The server is the [default server](/en/guide/player-entry#single-server). Enter the address in Minecraft to join. If the game port is not 25565, the address includes the port. |
| An IP address and "via the lobby" | Enter the lobby with this address, then select the server in the [lobby menu](/en/guide/players#lobby-menu). |
| "Join with the IP address of the machine that runs Felis, port 25565." | The panel cannot determine the IP address of the host. Join with the public IP address of the host and the port shown on the page. If this leads to the lobby, select the server in the lobby menu. |
| "Without a domain, only the default server can be joined by IP address." | The platform Owner selects **Choose the default server** or **Set domain**. Players can also enter the default server first and run `/felis go <server>`. |

If the panel was opened by IP address, the address shown is that same IP address. If it is a private address, only players in the same network can use it; other players must enter the public IP address of the host.

## Options {#options}

| Option | Description |
| --- | --- |
| ID, Subdomain | Optional; they cannot be changed after creation. If the ID is empty, the platform assigns one. If the subdomain is empty, it is the same as the ID. A typed value has 3–32 lowercase letters, digits or hyphens, without a hyphen at either end. The address is `<subdomain>.<root domain>`. The platform reserves `login`, `lobby`, `admin`, `panel`, `console`, `op-console`, `api`, `felis`, `velocity`, `registry`, `internal`, `www`, names starting with `felis-` and names ending in `-hl`. |
| Runs on | Shown to admins only when the platform allows custom images: **Server software** or **Whitelisted image**; see [Using images](#images-versions). |
| Server owner | Shown to admins only in Community hosting, and defaults to the current account. With **Unassigned; available to claim**, the server waits to be claimed. The platform Owner can also choose **Another account**. |
| Execution node | Shown to admins only in a [multi-node deployment](/en/guide/distributed#overview). If only one worker node is available, it is selected by default. |
| Memory | In GiB, at least 1; decimals are allowed. The default is 4; if the node or the quota has less than 4 GiB left, the default is lower, down to 1. The Java heap is sized from it. |
| CPU limit (cores) | Decimals are allowed. Admins and the platform Owner can leave the field empty for no limit. For other accounts, the field is shown only if the quota includes a CPU total. It is then required, and defaults to 1 or what is left of the quota, whichever is smaller. |
| Storage | In whole GiB, 10 by default; see [Disk quota](/en/guide/server-resources#disk-quota). |
| Autostart policy | The default depends on who creates the server: **Public** for admins in Team operations mode, **Wake list** for admins in Community hosting, and **Owner only** for self-service creation. |
| World seed | Optional, at most 64 characters; shown only for server software. The first start generates the world from it. If the field is empty, the game picks a random seed. To use another seed later, see [Changing the world seed](/en/guide/game-settings#seed). |
| Start after creation | Selected by default; the server starts as soon as it has been created. If it cannot be started, the panel shows the reason; resolve it, then select **Wake** on the server page. For a [custom jar](/en/guide/software#custom-jar), the option is unavailable until a file to upload is chosen. |

Below the memory field, admins see how much memory the node can still allocate, and other accounts see how much is left in their quota. A server with more memory than the node can allocate can be created, but it may not start until other servers stop, and backups and file operations may not run.

If the ID or subdomain is already in use, creation is refused and the reason is shown below the field. Creation is also refused if a world volume left by a deleted server has the same ID. An admin must clean up that volume, or another ID must be chosen.

## Self-service creation {#self-service}

A regular account can create servers if all of these conditions are met. Otherwise, the **Servers** page does not show **New server** and gives the reason instead:

- The platform is in Community hosting. In this mode, the subtitle of the panel's sign-in page is **Player console**; in Team operations mode it is **Team operations console**.
- The account has [linked a Minecraft account](/en/guide/account#account-linking).
- The account has a server quota, either the [default quota](/en/guide/administration#self-service) set by the platform Owner or an [individual quota](/en/guide/administration#quotas).

The dialog shows how much of the quota is used. **New server** is unavailable once the number of servers has reached the limit. If the quota includes a CPU total, **CPU limit (cores)** must be filled in.

Servers created this way can only use server software. Their **Autostart policy** defaults to **Owner only — other players joining does not start it**: the server starts only when its owner, a collaborator or an admin connects.

## Claiming a server {#claim}

Admins can create servers without an owner for other accounts to claim. The account that claims the server becomes its owner. Claiming is available only in Community hosting, under these conditions:

- The account has [linked a Minecraft account](/en/guide/account#account-linking).
- The total resources after claiming stay within the account's [quota](/en/guide/server-resources#quotas). If the quota includes a CPU total, an admin must have set a CPU limit for the server.
- The server is not waiting to be reclaimed or deleted, and [**Protected server**](/en/guide/servers#permissions) is off.

A server can be claimed in any of these ways:

- On the **Servers** page of the panel, select **Claim** for an available server and confirm.
- While the server is running, enter it in the game and run `/felis claim`.
- If the platform has the [lobby](/en/guide/player-entry#lobby) enabled, select **Claim & Start** in the [lobby menu](/en/guide/players#lobby-menu). This also works for a server that is not running.

If claiming fails, see [Linking or claiming fails](/en/operations/troubleshooting#account-link-errors).

## Using images {#images-versions}

A server that runs from an image can use only enabled images on the [image whitelist](/en/guide/images#images).

- For a whitelist entry that ends in `:*`, enter the **Image tag**, for example `1.21`.
- The server is pinned to the build that the image tag pointed to at creation. Later updates of the tag do not affect existing servers. If the registry of an external image requires a login or cannot be reached, the build cannot be pinned, and the image is pulled by tag.
- After the image is changed on the **Settings** tab, or the same tag is selected again, the server uses the build the tag currently points to. Back up the world first, then select **The world is backed up. Change the image**.
- For images based on Paper, Felis writes the identity forwarding configuration before each start. Paper 1.13 to 1.18 creates its configuration file only during the first start, so players can enter such a server through the proxy after it has been restarted once. Other images must read the environment variable `FELIS_FORWARDING_SECRET` and enable Velocity modern forwarding themselves, or use [legacy forwarding](/en/guide/server-settings#forwarding-mode).
