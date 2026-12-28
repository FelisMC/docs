---
title: Connecting to a server
description: Connect to a server on Felis with Minecraft Java Edition, including server addresses, the first web sign-in, accounts from third-party authentication sites, the lobby menu and in-game commands.
searchWords:
  first-sign-in: verification code binding code link code
  no-premium-account: cracked offline account skin site external login
---

# Connecting to a server {#players}

All servers accept connections on the same port, 25565, and the game proxy forwards each connection to the server that matches the address. Felis supports Minecraft Java Edition only. Bedrock Edition on phones, tablets, consoles and Windows cannot connect.

## Server address {#address}

| Platform setup | Address |
| --- | --- |
| A root domain is set | `<subdomain>.<root domain>`, for example `survival.example.com`. The address is shown at the top of the server page and can be copied there. |
| No domain | The public IP address of the host, for example `203.0.113.10`. If the platform has only one server, the connection enters it; if there are several, it enters the [default server](/en/guide/player-entry#single-server). If the [lobby](/en/guide/player-entry#lobby) is enabled and no default server has been chosen, the connection enters the lobby. The top of the server page shows how to join that server; see [Server address](/en/guide/create-server#join-address). |

With the default port, no port number is needed after the address.

## Connecting {#joining}

1. In the launcher, start Minecraft Java Edition in the same version as the server. A modded server also requires the same loader and mods; see [Client version](#client-version).
2. Select **Multiplayer → Add Server**, enter the address as the server address, and select **Done**.
3. Select the server in the list, then select **Join Server**.

What happens next depends on the platform settings and the state of the server:

| Result | Explanation |
| --- | --- |
| The player appears in the world | The connection is complete. |
| The chat shows a binding code and a login link | The platform requires a web sign-in; see [First web sign-in](#first-sign-in). |
| "Waiting for « X » to start…" | The server was stopped or hibernated and is starting. Stay connected; the player is moved in when it is ready. |
| The player appears in a lobby | Run `/menu` and choose a server in the [server menu](#lobby-menu). |
| The client is disconnected with a message | Look up the message in [Cannot connect to a server](/en/guide/join-problems). |

The time a server needs to start depends on the host, the size of the world and the number of mods. Progress is shown every minute.

## First web sign-in {#first-sign-in}

If the platform [requires panel account linking](/en/guide/player-entry#web-login), the identity of a game account is confirmed in a browser on its first connection. No registration or password is needed:

1. Press `T` to open the chat, note the 8-character binding code (for example `ABCD2345`; click it to copy), then click **Open login page**. The code is also shown above the hotbar. It is valid for 10 minutes and can be used once.
2. Open the page in the system browser. The built-in browsers of WeChat and QQ cannot use passkeys. If the browser warns that the certificate is not trusted, check that the address is correct, then choose **Advanced** and continue.
3. Enter the code on the page that opens and select **Verify & Sign In**. If the browser is already signed in to the panel, the link opens **Minecraft link** on the **Account** page; enter the code there.
4. Return to the game. The player enters the server within a few seconds.

In Team operations mode (the default), accounts without access to the panel see **Minecraft account linked** after the check and are not signed in to the panel. Return to the game at this point.

If the sign-in is not complete after 9 minutes, the chat automatically shows a new code. By default, the login space waits for 600 seconds and then disconnects; reconnecting gives another code. Later connections with the same game account do not require a web sign-in; if the server is running, they enter it directly without passing through the login space.

## Accounts from third-party authentication sites {#no-premium-account}

Felis does not accept offline accounts (often called "cracked" accounts). Without a Mojang or Microsoft account, an account from a third-party authentication site (also called a skin site) can be used, provided that the platform has [added that site](/en/guide/player-entry#add-auth-source). The official Minecraft launcher does not support third-party authentication sites; a launcher with external login, such as HMCL, is required.

The steps for LittleSkin and HMCL are:

1. Register an account on [LittleSkin](https://littleskin.cn) and create a profile.
2. Open the account list in HMCL, select "LittleSkin", and enter the e-mail address and password of the LittleSkin account.
3. Choose the profile and start the game with this account.
4. Join the server as described in [Connecting](#joining).

For another site, add an authentication server in the launcher and enter the Yggdrasil API address provided by that site. The address of LittleSkin is `https://littleskin.cn/api/yggdrasil`.

To connect with Minecraft 1.19 to 1.19.2 and an account from a site such as LittleSkin, add this entry to the JVM arguments in the launcher and restart the game:

```text
-Dauthlibinjector.profileKey=disabled
```

If the profile name is the same as that of a player with a Minecraft account or of a profile on another site, the name in the game may have a prefix, for example `LS_Steve`. If that name is taken as well, the first six characters of the UUID are added. For the rules, see [Adding a third-party authentication site](/en/guide/player-entry#add-auth-source).

## Client version {#client-version}

| Server software | Client |
| --- | --- |
| Vanilla, Paper, Purpur | The same version as the server is recommended. The game proxy can translate other client versions, but the same version causes the fewest problems. |
| Fabric, Quilt, Forge, NeoForge | The Minecraft version, the loader and the mods must all match the server. |

Some clients are restricted:

- Forge clients with mods for Minecraft 1.20.1 and earlier cannot join servers through the game proxy; see [Server software](/en/guide/software#identity).
- NeoForge clients with mods usually cannot stay in the login space or the waiting space, and are disconnected when they connect to a hibernated or stopped server. Start the server in the panel first and connect once it is running. If the platform requires panel account linking, connect once with the same account from a client without mods and complete the [first web sign-in](#first-sign-in).

## Status in the server list {#server-list}

With the server's own address (`<subdomain>.<root domain>`), the server list shows its current state, such as online, starting, stopped or hibernated, and whether joining starts it. Refreshing the list does not start the server.

With an IP address, the list shows the state of the [default server](/en/guide/player-entry#single-server). Without a default server, or if players enter the lobby first, it shows only a general description.

## Lobby menu {#lobby-menu}

If the platform has the [lobby](/en/guide/player-entry#lobby) enabled, `/menu` opens the server menu in the lobby. The player's own servers come first and are marked with ★ and "Your server":

| Tile | Meaning |
| --- | --- |
| **Join** (green) | The server is running. Selecting it enters the server. |
| **Start** (red) | The server is stopped. Selecting it starts the server and moves the player in when it is ready. |
| **Resume** (red) | The server is hibernated. Selecting it resumes the server and moves the player in when it is ready. |
| **Claim & Start** (gold) | The server has no owner. Selecting it claims and starts the server. Shown only in Community hosting. |
| **Can't start** (grey) | The player may not start the server, or the server has failed to start several times, has stopped after repeated crashes, has been given up or is being deleted. The reason is shown on the tile and in the chat. |

## In-game commands {#commands}

These commands work on all servers, except `/menu`, which works only in the lobby. The `/felis` commands are unavailable in the login space until the sign-in is complete.

| Command | Effect |
| --- | --- |
| `/link` | Shows a binding code for signing in to the panel or linking a panel account. Click the code to copy it. |
| `/menu` | Opens the server menu in the lobby. On other servers, it points to `/felis lobby`. |
| `/invite <player>` | Invites an online player to the current server. The invited player runs `/invite accept` or `/invite deny`. With [controller high availability](/en/guide/distributed#controller-ha), only players who joined through the same controller can be invited. |
| `/felis go <server>` | Goes to the given server. If it is not running, it is started first and the player is moved in when it is ready. Accepts the ID or a unique display name, with Tab completion. Run for the current server during a wait, it cancels the wait. |
| `/felis server` | Lists the servers known to the proxy and their state. Clicking a line goes to that server. |
| `/felis lobby` | Returns to the lobby. |
| `/felis web` | Shows the address of the panel. |
| `/felis claim` | Claims the current server. Works in Community hosting for servers without an owner. Protected servers and servers waiting to be released or deleted cannot be claimed. |
| `/felis migrate` | Transfers the servers of this account to another account; see [Transfer to another account](/en/guide/account#account-migration). |
| `/felis web op approve <code>` | Shows a pending operator sign-in request and the confirmation code needed to approve it. Admins and the Owner only. |
| `/felis` | Shows the state of the proxy and routing. `/felis help` lists all commands. |
