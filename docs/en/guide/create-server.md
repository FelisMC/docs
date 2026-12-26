---
title: Creating a server
description: Create a Minecraft server and start it for the first time, with a description of every option and the conditions for self-service creation and claiming.
---

# Creating a server {#create-or-claim}

Admins and the platform Owner can create servers at any time. In Community hosting, regular accounts can [create their own servers](#self-service) or [claim](#claim) a server that has no owner.

## Create a server {#create-server}

1. Open **Servers** and select **New server** in the upper right corner.
2. Enter a **Server name**. The ID and address are generated from its Latin letters and digits. If that is not possible, for example because the name is entirely in Chinese, the **ID** and **Subdomain** fields open automatically; enter lowercase letters there, for example `survival`. To choose them freely, select **Edit ID & address**.
3. Choose the **Server software**: **Paper** for plugins; Fabric, Forge, NeoForge or Quilt for mods. The differences are described in [Server software](/en/guide/software#types).
4. Choose the **Game version**. The newest release, the recommended build and the matching Java version are filled in automatically.
5. Enter **Memory** and **Storage**. For a small Paper or vanilla server, use the default of 4 GiB, or 2 GiB when memory is short. For a modpack, follow its author's instructions. Storage defaults to 10 GiB and can be changed later.
6. Choose an **Autostart policy**. With **Public — any player join wakes it**, a connection from any player starts the server; see [Autostart policy](/en/guide/server-power#autostart).
7. Accept the Minecraft End User License Agreement (EULA) and select **Create**.

The new server is in the **Stopped** state.

## First start {#first-start}

1. Open the new server and select **Wake**. The first start downloads the server software and generates the world; progress is shown on the **Console** tab.
2. Wait until the status changes to **Running**. If it changes to **Failed to start**, see [Server does not start](/en/guide/server-problems).
3. Copy the server address shown at the top of the page, add it in Minecraft Java Edition and join.

If no address is shown at the top of the page, the platform has no root domain. In that case, connect with the public IP address of the host. If the platform has several servers, this address leads to the [default server](/en/guide/player-entry#single-server).

By default, a server hibernates after 10 minutes with nobody online; see [Idle handling](/en/guide/server-power#idle).

::: warning Community hosting removes servers nobody joins
In Community hosting, a server that no player has joined for 15 days in a row is archived and released, even if it is kept running. Team operations mode (the default) has no such limit; see [Servers nobody joins](/en/guide/delete-server#idle-removal).
:::

## Options {#options}

| Option | Description |
| --- | --- |
| ID, Subdomain | 3–32 lowercase letters, digits or hyphens, without a hyphen at either end. They cannot be changed after creation. The address is `<subdomain>.<root domain>`. The platform reserves `login`, `lobby`, `admin`, `panel`, `console`, `op-console`, `api`, `felis`, `velocity`, `registry`, `internal`, `www`, names starting with `felis-` and names ending in `-hl`. |
| Runs on | Shown to admins only when the platform allows custom images: **Server software** or **Whitelisted image**; see [Using images](#images-versions). |
| Server owner | Shown to admins only in Community hosting, and defaults to the current account. With **Unassigned; available to claim**, the server waits to be claimed. The platform Owner can also choose **Another account**. |
| Execution node | Shown to admins only in a [multi-node deployment](/en/guide/distributed#overview). |
| Memory | In GiB, at least 1; decimals are allowed. The default is 4 or the memory still available, whichever is smaller. The Java heap is sized from it. |
| CPU limit (cores) | Decimals are allowed. Admins and the platform Owner can leave the field empty for no limit. For other accounts, the field is shown only if the quota includes a CPU total. It is then required, and defaults to 1 or what is left of the quota, whichever is smaller. |
| Storage | In whole GiB, 10 by default; see [Disk quota](/en/guide/server-resources#disk-quota). |
| Autostart policy | The default depends on who creates the server: **Public** for admins in Team operations mode, **Wake list** for admins in Community hosting, and **Owner only** for self-service creation. |

Below the memory field, admins see how much memory the node can still allocate, and other accounts see how much is left in their quota. A server with more memory than the node can allocate can be created, but it may not start until other servers stop, and backups and file operations may not run.

If a world volume left by a deleted server has the same ID, creation is refused. An admin must clean up that volume, or another ID must be chosen.

## Self-service creation {#self-service}

A regular account can create servers if all of these conditions are met. Otherwise, the **Servers** page does not show **New server** and gives the reason instead:

- The platform is in Community hosting. In this mode, the subtitle of the panel's sign-in page is **Player console**; in Team operations mode it is **Team operations console**.
- The account has [linked a Minecraft account](/en/guide/account#account-linking).
- The account has a server quota, either the [default quota](/en/guide/administration#self-service) set by the platform Owner or an [individual quota](/en/guide/administration#quotas).

The dialog shows how much of the quota is used. **New server** is unavailable once the number of servers has reached the limit. If the quota includes a CPU total, **CPU limit (cores)** must be filled in.

Servers created this way can only use server software. Their **Autostart policy** defaults to **Owner only — wake from the panel**, so a player connection does not start the server.

## Claiming a server {#claim}

Admins can create servers without an owner for other accounts to claim. The account that claims the server becomes its owner. Claiming is available only in Community hosting, under these conditions:

- The account has [linked a Minecraft account](/en/guide/account#account-linking).
- The total resources after claiming stay within the account's [quota](/en/guide/server-resources#quotas). If the quota includes a CPU total, an admin must have set a CPU limit for the server.
- The server is not waiting to be reclaimed or deleted, and [**Protected server**](/en/guide/servers#permissions) is off.

A server can be claimed in any of these ways:

- On the **Servers** page of the panel, select **Claim** for an available server and confirm.
- Enter the server in the game and run `/felis claim`.
- In the lobby menu, select **Claim & Start**.

If claiming fails, see [Linking or claiming fails](/en/operations/troubleshooting#account-link-errors).

## Using images {#images-versions}

A server that runs from an image can use only enabled images on the [image whitelist](/en/guide/images#images).

- For a whitelist entry that ends in `:*`, enter the **Image tag**, for example `1.21`.
- The server is pinned to the build that the image tag pointed to at creation. Later updates of the tag do not affect existing servers. If the registry of an external image requires a login or cannot be reached, the build cannot be pinned, and the image is pulled by tag.
- After the image is changed on the **Settings** tab, or the same tag is selected again, the server uses the build the tag currently points to. Back up the world first, then select **The world is backed up. Change the image**.
- For images based on Paper, Felis writes the identity forwarding configuration before each start. Paper 1.13 to 1.18 creates its configuration file only during the first start, so players can enter such a server through the proxy after it has been restarted once. Other images must read the environment variable `FELIS_FORWARDING_SECRET` and enable Velocity modern forwarding themselves, or use [legacy forwarding](/en/guide/server-settings#forwarding-mode).
