---
title: Cannot connect to a server
description: Look up the message shown by the Minecraft client to find out why a connection to a server fails and how to solve it.
searchWords:
  join-problems: cannot join cannot connect connection failed
---

# Cannot connect to a server {#join-problems}

Find the message shown by the Minecraft client in the tables below. "X" stands for the display name and ID of the server, such as "Survival (survival)". Solutions that refer to settings in the panel must be carried out by someone who manages the server or by the platform Owner.

## Messages from the client itself {#no-felis-message}

These messages come from the Minecraft client. The connection did not reach Felis, or failed during authentication.

### Connection timed out or refused {#timed-out}

The message is "Connection timed out" or "Connection refused", or the server list never connects. A stopped or hibernated server does not cause these messages.

| Affected | Solution |
| --- | --- |
| Only some players cannot connect | Check the spelling of the address and port. Turn off any proxy software or try another network. |
| Nobody can connect, although it worked before | Confirm that the host is running and that its public IP has not changed, then run `sudo felis status` on the host; see [Players cannot join](/en/operations/troubleshooting#players-cannot-join). |
| No connection has ever succeeded | Allow 25565/tcp in the security group of the cloud provider and in the firewall of the host; see [Ports](/en/guide/requirements#ports). |

### Other messages {#client-messages}

| Message | Solution |
| --- | --- |
| "Unknown host" | Check the spelling of the address, and confirm that the DNS record of the domain points to the host; see [DNS](/en/guide/requirements#dns). |
| "Invalid session", or "This platform did not accept your account. …" | Sign in to the launcher again and retry. Offline accounts cannot connect. For an account from a third-party authentication site, the platform must have [added that site](/en/guide/player-entry#add-auth-source); see [Accounts from third-party authentication sites](/en/guide/players#no-premium-account). If the account and the site are in order, the platform Owner checks that the game identity is not on the [global blacklist](/en/guide/player-entry#blacklist). |
| "Missing profile public key" or "Chat disabled due to missing profile public key" | The server requires player profiles signed by Mojang, which accounts from third-party authentication sites and clients on 1.19.2 or earlier do not have. Turn off **Require signed player profiles** in [`server.properties`](/en/guide/game-settings#common-settings) and restart the server. |
| "Authentication servers are down" | Try again later. For a third-party authentication site, select **Test connection** under **Platform → Authentication sources** to check whether the site is available. |
| "Outdated client" or "Outdated server" | Use the game version of the server. |
| "You are logging in too fast, try again later." | Two sign-ins from the same public IP must be at least half a second apart. Connect again. |

## Refused while connecting {#join-refusals}

| Message | Cause | Solution |
| --- | --- | --- |
| This address leads to no server. Ask the server's owner for its own address. … | The connection used an IP address or an unknown domain, while the platform has a root domain and several servers but no default server; or the platform has no servers yet. | Use the server's own address, or [choose a default server](/en/guide/player-entry#single-server). |
| Signed in. This address leads to no server; reconnect using the server's own address. | Same as above, after the web sign-in was completed. | Same as above. |
| The destination is offline. Reconnect later. | The server is stopped, and the platform is set not to start it automatically. | Start the server in the panel, or change [When the destination is offline](/en/guide/player-entry#entry-offline) to **Start automatically and wait**. |
| The fallback server is unavailable. Reconnect later. | Neither the destination nor the fallback server is running. | Start the fallback server. |
| The waiting space is unavailable. Contact the administrator. | The login space or the lobby has been stopped. | Start it under **Admin → Login & lobby**, called **Login space** if the lobby is not enabled. |
| The waiting space is starting. Reconnect in about a minute. … | The login space or the lobby is starting. | Reconnect in about a minute. If it continues, see [Players cannot join](/en/operations/troubleshooting#players-cannot-join). |
| The Felis login gate is unavailable. Please reconnect shortly. | The login space or the game proxy is starting or has failed. | Wait and try again. If it continues, see [Players cannot join](/en/operations/troubleshooting#players-cannot-join). |
| Identity or routing service is unavailable. Reconnect later. | The Felis control plane does not respond. | Same as above. |
| This game identity is barred. | The game identity is on the platform's [global blacklist](/en/guide/player-entry#blacklist). | Contact the platform Owner, who can remove the identity from the blacklist. |
| « X » is no longer available. | The server has been deleted. | Check the server address. |

## The server cannot start automatically {#start-refused}

| Message | Cause | Solution |
| --- | --- | --- |
| « X » isn't running, and only its owner, collaborators and administrators can start it. … | The [autostart policy](/en/guide/server-power#autostart) of the server does not let other players start it. If the owner sees this message, the Minecraft account is not linked to the panel account yet. | The owner starts the server or changes the autostart policy. The owner runs `/link` to [link the account](/en/guide/account#account-linking). |
| « X » isn't running, and you're not on its wake list, so you can't start it. … | The autostart policy lets only the players on the list start the server. | The owner starts the server. Joining once while the server is running puts the player on the [wake list](/en/guide/server-power#wake-list) automatically; if the permission was revoked, the owner allows it again there. The owner runs `/link` to [link the account](/en/guide/account#account-linking). |
| « X » isn't running and has no owner yet. … | Nobody has claimed the server. | [Claim the server](/en/guide/create-server#claim) in the panel and start it, or have an admin start it. |
| « X » isn't running, and only administrators and its collaborators can start it. … | The server has no owner and is not open for claiming. | An admin or a collaborator starts the server. |
| « X » is under maintenance (restore or migration). Please try again shortly. | A backup is being restored, or the server is moving to another node. | Try again later. If it continues, see [The world is in use](/en/operations/troubleshooting#world-busy). |
| The limit on running servers has been reached, so « X » can't start right now. … | The number of running servers has reached its limit. | Stop other servers, or change the [running server limit](/en/guide/platform-settings#wake-policy). |
| « X » couldn't start: the host is short of memory or CPU. … | The host does not have enough free memory or CPU for this server. | Stop other servers or lower the memory of this server, then start it again in the panel; see [Not enough memory on the host](/en/guide/server-problems#host-memory). |
| « X » failed to start or stopped after crashing, and is no longer started automatically. The owner can check the reason in the panel and start it again. | The server failed to start several times, or stopped after repeated crashes. | See [Server does not start](/en/guide/server-problems). |
| « X » sat idle too long and its world is being archived, so it can't start. | Nobody joined the server for a long time, and its world is being moved to the archive. | Once the world has been archived, it can be [recovered](/en/guide/delete-server#recover). For the removal rules, see [Servers nobody joins](/en/guide/delete-server#idle-removal). |
| « X » has been given up or is being deleted, so it can't be started. | The owner gave the server up, or an admin is deleting it. | Until it is processed, this can be [undone](/en/guide/delete-server#give-up-or-delete) on the server page. |
| The node that runs « X » is unavailable, so it can't start right now. Please try again later. | In a distributed deployment, the node that runs the server has lost its connection to the platform or is not approved. | Bring the node back online. If it cannot be recovered, perform a [manual failover](/en/guide/distributed#manual-failover). |
| « X » can't start: its disk is full, or its disk usage can't be confirmed. The owner has to free space or increase its storage in the panel first. | The files of the server exceed its [disk quota](/en/guide/server-resources#disk-quota), or the disk of the host is nearly full. | Delete files that are not needed on the **Files** tab, or raise the storage under **Settings → Resources**. |
| The host is under maintenance, so « X » can't start right now. Please try again later. | The platform is carrying out a node operation such as a migration or failover. | Try again later. |
| This Minecraft account was linked from the Felis panel and hasn't been confirmed in game, so it can't start « X ». … | An admin linked this Minecraft account by its profile name and has not confirmed it with a binding code. | Start the server in the panel, or join any running server. Then run `/link` in the game and enter the code on the [**Account** page](/en/guide/account#link-existing). |
| Couldn't start « X » right now. Try again shortly. | The start failed for another reason. | Try again later. If it continues, check the status of the server in the panel, and have the platform Owner run `sudo felis logs velocity` on the host and read the reason in the line `wake … failed`. |

## Waiting for a start {#waiting}

These messages mean that the server is starting. Stay connected:

- "Starting « X » — you'll be moved in automatically."
- "Waiting for « X » to start. Connection proceeds automatically when ready."
- "« X » is still starting (N min so far); you'll be moved in when it's ready."
- "« X » timed out starting; retrying automatically (attempt N)…"
- "« X » was started not long ago. It starts again once the start cooldown ends, and you'll be moved in when it's ready."
- "« X » is still in its start cooldown. It starts once the cooldown ends, and you'll be moved in when it's ready."
- "« X » is shutting down. It starts again afterwards, and you'll be moved in when it's ready."
- "« X » is being backed up or having files saved. It starts afterwards, and you'll be moved in when it's ready."
- "Couldn't reach « X »; trying again shortly…"
- "Felis is temporarily unavailable. You're still waiting for « X » and will be moved in when it's ready."
- "« X » is waiting for the host to free memory or CPU (N min so far). …" Stopping other servers shortens the wait; see [Not enough memory on the host](/en/guide/server-problems#host-memory).

A player who waits on another server sees "« X » is ready. You'll be moved in 10 seconds." once the destination is ready. To stay on the current server, run the `/felis go <current server>` command from the message within the 10 seconds; this ends the wait.

The platform Owner sets the length of the start cooldown; see [Startup and wake policy](/en/guide/platform-settings#wake-policy).

"« X » was stopped, so you're no longer waiting for it." means that the server was stopped during the wait. Reconnecting requests a start again.

By default, one start may take up to 5 minutes; the [start time limit](/en/guide/server-settings#change-settings) can be changed on the **Settings** tab of the server. After a timeout, it is retried automatically, up to 3 times. After "Timed out waiting for « X »." or "« X » is taking longer than expected to start. …", check the status of the server in the panel; see [Server does not start](/en/guide/server-problems).

## Held in the login space {#login-space}

| Message | Solution |
| --- | --- |
| Login timed out. Please reconnect. | The web sign-in was not completed within 600 seconds (the default). Reconnect to get a new binding code. |
| The login service is busy — retrying… | Stay connected. |
| Login service unavailable, please reconnect shortly. | Reconnect later. If it continues, see [Players cannot join](/en/operations/troubleshooting#players-cannot-join). |
| Could not reach the lobby. Please reconnect. | Reconnect. If it continues, confirm under **Admin → Login & lobby** that the lobby is running. |
| Finish signing in before joining a server. | Complete the [first web sign-in](/en/guide/players#first-sign-in). |
| Login verification is temporarily unavailable. Please wait and try again. | The Felis control plane does not respond. Try again later. |
| The player entry settings have just changed. Please reconnect. | The [player entry policy](/en/guide/player-entry#entry-policy) was changed during the sign-in. Reconnect. |
| Felis has just finished starting. Please reconnect. | Reconnect. |
| Your account is no longer linked. Reconnect to sign in again. | The link between the game identity and the panel account was removed. Reconnect and sign in again. |

Messages during the web sign-in:

| Message | Solution |
| --- | --- |
| The binding code is invalid, already used or expired. Run /link in game to get a new one. | Before entering the game, reconnect to the server to get a new code. Inside the game, run `/link`. |
| The platform is running in team operations mode. Only administrators and assigned server collaborators may access the panel. | The account may not sign in to the panel. Playing is not affected. An account that needs to manage a server can be [added as a collaborator](/en/guide/collaborators). |
| This Minecraft account belongs to the platform Owner or an administrator and cannot sign in with a binding code. … | Select **Back to sign-in options** and sign in with a passkey, an authenticator or the owner password; see [Sign-in for the Owner and admins](/en/guide/administration#staff-sign-in). For an admin without a sign-in method, the Owner creates a sign-in link. |

If the sign-in page does not open and its address starts with `10.`, `172.16`–`172.31` or `192.168.`, the link contains the private address of the host. Replace it with the public IP address of the host to open the page. For later links to show the public address, the platform Owner runs the install command again with `--public-ip <public IP>`, see [Public address](/en/guide/requirements#public-address), or sets a domain, see [Addresses without a domain](/en/operations/access#no-domain).

## Disconnected after entering {#kicked}

| Message | Solution |
| --- | --- |
| Couldn't connect you to « X ». Reason: … | The text after "Reason" comes from the game server. Use the table below. |
| « X » disconnected you. Reason: … | Same as above. |
| « X » has stopped. | The server was stopped, or is no longer started automatically after repeated crashes or failed starts. If it was stopped, joining again requests a start; for the other two cases, see [Server does not start](/en/guide/server-problems). |
| Lost the connection to « X »; you'll be moved back in once it's up again. | Stay connected. |

| Reason given | Solution |
| --- | --- |
| Not on the whitelist | [Add the player to the whitelist](/en/guide/server-players#whitelist). |
| Banned | [Lift the ban](/en/guide/server-players#ban) on the **Players** tab. |
| The server is full | Try again later, or raise the [player limit](/en/guide/game-settings#common-settings). |
| Version mismatch | Use the game version of the server. |
| Missing or different mods | Install the same loader and mods as the server. |
| This server has mods that require Forge to be installed on the client | If the server runs Forge for Minecraft 1.20.1 or earlier, clients with mods cannot join through the game proxy; change the server software or version, see [Server software](/en/guide/software#identity). For other versions, install the same Forge and mods as the server. |
| You are trying to connect to a server that is not running NeoForge | A NeoForge client with mods cannot stay in the login space or the waiting space. Start the server in the panel and reconnect once it is running. If the panel account is not linked yet, connect once with the same account from a client without mods to link it. |
