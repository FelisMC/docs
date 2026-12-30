---
title: Whitelist, operators and bans
description: Turn on the whitelist and add players, grant operator status, kick and ban players, and manage LuckPerms permissions.
searchWords:
  op: administrator admin cheats
---

# Whitelist, operators and bans {#players}

The **Players** tab shows the players online and manages the whitelist, the ban list and the [wake list](/en/guide/server-power#wake-list). Operator status is granted with a console command.

The avatar next to a player's name shows the skin of that player's latest login to the platform, including players from third-party authentication sites. For an official account that has never logged in, the platform asks Mojang. A generic icon is shown for a player without a skin of their own, and while a skin cannot be read.

## Whitelist {#whitelist}

The whitelist limits which players can join the server. It is off by default.

### Adding players {#whitelist-add}

1. Open the **Players** tab and find the whitelist.
2. Choose the **Account source**:

   | Account source | Accounts |
   | --- | --- |
   | Minecraft official | Mojang and Microsoft accounts |
   | Players who joined this server | Any account that has joined this server before, including accounts from third-party authentication sites |
   | Name of a third-party authentication source | Accounts of that authentication site (skin site); not selectable if marked "(lookup unavailable)" |

3. Enter the player name and select **Add**.

For players with an account from a third-party authentication site, the recommended way is to let them join once while the whitelist is off, and then add them with **Players who joined this server**, using the name shown on the server.

To remove a player, select the remove button of the entry and confirm. While the whitelist is on, a removed player is refused at the next join. A player who is still online must be kicked under **Online players**.

### Turning on the whitelist {#whitelist-on}

1. Add yourself and the other players who need to join to the list. While the list is empty, only operators can join the server.
2. Turn on **Enable whitelist** in the whitelist section.

On a running server the switch takes effect immediately. On a stopped server the setting is written to `server.properties` and takes effect when the server next starts. Turning the switch off keeps the list, which then no longer restricts who can join.

While the server is running, `whitelist on` and `whitelist off` can also be run on the **Console** tab.

::: tip Whitelist and wake list
The whitelist determines who can join the server. The wake list determines who can start a stopped server by connecting to it; see [Autostart policy](/en/guide/server-power#autostart).
:::

## Operators {#op}

An operator (OP) is an administrator inside the game. Operator status is independent of the permissions in the panel. To grant it:

1. Make sure that the player has joined the server before and that the server is **Running**.
2. Run `op <player name>` on the **Console** tab.

To revoke it, run `deop <player name>`. The server owner, collaborators at the **Manager** level and admins can run both commands.

For permissions by group, use [LuckPerms](#luckperms). For permissions in the panel, add a [collaborator](/en/guide/collaborators).

## Kicking and banning {#ban}

While the server is running, the list of online players on the **Players** tab offers two actions:

- **Kick** disconnects the player, who can join again.
- **Ban** disconnects the player and prevents them from joining again.

To ban a player who is not online, choose the account source in the ban list, enter the player name and add it. While the server is running, only players who joined within the last month can be banned; to ban others, stop the server first.

The ban list shows when a temporary ban ends, and marks bans that have ended as no longer in effect. Banning a player whose listed ban has an end makes the ban permanent.

If the server does not answer a kick or ban in time, the panel reports that the command may have run. Check the console log before repeating it.

To lift a ban, select **Pardon** in the ban list. If a player has not joined for over a month, the running server may be unable to confirm the player. For a player with a Minecraft account, run `pardon <player name>` on the **Console** tab, or stop the server and then pardon the player. For any other player, stop the server first.

## Rules for the lists {#access-lists}

- The whitelist and bans are stored by player UUID. Players with the same name may come from different account sources. With the wrong source, the player is still treated as not listed. On servers with identity forwarding, each entry is marked **Official**, **Third-party** or **Offline**. An entry marked **Offline** has no effect on Minecraft accounts or third-party accounts; remove it and add the player again.
- On a server marked **Identity not forwarded**, entries are stored by the offline-mode UUID calculated from the player name; see [Player identity](/en/guide/software#identity). For a custom jar with identity forwarding set up by hand, a player must have joined once before entries are stored by the forwarded UUID.
- If a player from a third-party authentication source has the same name as a player with a Minecraft account or a profile of a third-party source listed earlier, the name has a prefix, for example `LS_Kitty`. If that name is taken as well, the first six characters of the UUID are added. For the rules, see [Adding a third-party authentication site](/en/guide/player-entry#add-auth-source).
- The lists can be changed while the server is running or fully stopped. While it is hibernated, starting or stopping, wait until it runs or has fully stopped.
- While the server is running, bans take effect immediately, and the server reads whitelist changes immediately and applies them while the whitelist is on. While it is stopped, changes take effect at the next start.

If the list of online players cannot be displayed, select **View raw server reply** to see what the server returned.

## LuckPerms permissions {#luckperms}

[LuckPerms](https://luckperms.net/) is a widely used permission plugin that assigns in-game permissions by group. Once LuckPerms is [installed](/en/guide/plugins#install) and running on the server, permissions can be edited on the **LuckPerms** tab. An uploaded file loads only after the server is restarted. If the page states that LuckPerms is not loaded, select **Open Plugins and mods** to check it.

1. Select an online player, or enter a player name and select **Look up**. Lookup by name works only for players who have joined the server since LuckPerms was installed. If there is no record, ask the player to join once, then look the name up again.
2. Select **Add Parent Group** or **Remove Parent Group** to change the groups of the player. When a group that does not exist is added, **Create group and add player** is offered.
3. To grant a single permission, enter the permission node (for example `essentials.fly`), its value (grant or deny) and an optional world, and select **Add Permission**.

- A new group has no permissions. Set them on the **Console** tab with `lp group <group> permission set <node> true`.
- When `default` is the player's only group, it cannot be removed, because LuckPerms adds it back.
- Permission nodes are defined by the plugin or mod they belong to; see its documentation. `essentials.*` nodes, for example, require EssentialsX. LuckPerms does not check whether a node exists, so a misspelled node is added as well.
- **Permissions set on this player** lists only permissions set on the player. Permissions that come from groups are not included.

Removing a group or permission also removes a temporary entry with the same name. Entries with conditions other than a world (for example `server=survival`) are marked **Console only** and must be changed with `lp` commands on the console.

LuckPerms may not return a complete reply. The panel then states that the lists may be incomplete; select **Query again** to read them once more. A change whose result was not received is marked **Result not confirmed**; query the player again to verify it.

**Recent Actions History** lists the changes made while the page is open; switching tabs or reloading clears it. **Revert** undoes a change. **Revert** is offered only when the panel read the player's earlier state completely before the change.

Fabric servers return the permissions without their values, which are then shown as **Unknown**. On these servers, **Revert** is not offered after a permission has been removed or an existing one has been changed.
