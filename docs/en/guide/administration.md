---
title: Users, roles and quotas
description: Creating users and admins, handling users who cannot sign in, self-service server creation, and resource quotas.
---

# Users, roles and quotas {#administration}

Panel accounts have one of three roles: Owner, admin or user. The **Owner** manages users and quotas under **Platform → Users**. Admins do not see that page.

A panel account is not always needed to connect to a game server; see [Web sign-in](/en/guide/player-entry#web-login). To authorise an account for one server only, [add it as a collaborator](/en/guide/collaborators).

## Roles {#roles}

| Role | Can do |
| --- | --- |
| Owner | Everything an admin can do, plus users, authentication sources, maintenance and backups, the audit log, and platform settings. Each platform has exactly one Owner. |
| Admin | Create and manage all servers and [programs](/en/guide/programs), configure the login space and the lobby, and manage images and submissions. |
| User | Manage the servers and programs they own or collaborate on. In Community hosting, also create or claim servers, create programs and submit modpacks. |

The Owner account is created during installation. Its role cannot be changed, and it cannot be disabled or deleted.

The Owner and admins must sign in to the admin console (`https://op.console.<root domain>`, followed by `:30443` with direct access; its sign-in page shows **Operator console**) to use the management features; see [The two addresses of the panel](/en/operations/access#panel-hostnames).

## <span id="users"></span>Creating a user {#create-user}

1. Open **Platform → Users** and select **Create User**.
2. Enter a username and choose the **Role**. The e-mail address is optional. A username has 1–32 characters: letters, digits, hyphens, underscores and periods. Usernames are unique regardless of upper and lower case, and case is also ignored at sign-in.
3. The panel opens the details of the new user. Under **Linked Minecraft Accounts**, select **Link Account**, choose the **Auth Source** and enter the **Profile name or UUID**. Skip this step if the user will not sign in with a binding code from the game.
4. Under **Sign-in link**, select **Create link** and send the link to the user. It is valid for 24 hours and can be used once. In Team operations mode (the default), a regular user needs a role on at least one server to sign in to the panel: choose the **Server** and the **Collaborator role** in the same place, then select **Add as collaborator and create link**. If the platform has no server yet, [create one](/en/guide/create-server#create-server) first.
5. Opening the link signs the user in. If the account has no sign-in method, a regular user lands on the **Account** page and an admin on the **Set up sign-in** page. There, the user adds a passkey or an authenticator app (TOTP), or verifies an e-mail address, for later sign-ins. The session ends after 12 hours without activity; if no sign-in method has been added by then, a new link is required.

In Community hosting, users do not have to be created one by one. An account is created automatically when a player runs `/link` in the game and signs in to the panel with the binding code; see [With a binding code from the game](/en/guide/account#sign-in-with-code). The user list shows such an account as "game name (username)", with the name the player had when last joining. Until the player has joined the game, only the username is shown.

The user list can be searched by username, e-mail address, player name or UUID.

### Adding an admin {#add-admin}

1. [Create a user](#create-user), or choose an existing one. For a new user, **Role** can be set to **Admin** in the dialog; skip step 2 in that case.
2. In the user details, under **Edit Profile**, change **Role** to **Admin** and select **Save Changes**.
3. Select **Sign-in link → Create link** and send the link to the new admin.
4. Opening the link signs the admin in to the admin console. If the account has no sign-in method, the admin must first add one on the **Set up sign-in** page. Admins cannot sign in with binding codes from the game.

## Handling user accounts {#user-details}

Select **Details** in the user list, then choose the action for the case:

| Case | Action |
| --- | --- |
| The user cannot sign in | **Sign-in link → Create link**. Opening the link signs the user in and unlocks sign-in methods that were paused after too many failed attempts. A new link makes the previous one invalid. |
| The user has lost the device with the passkey | **Danger Zone → Unbind passkeys**. Removes all passkeys. Other sign-in methods are not affected. |
| The user has lost the authenticator | If no other sign-in method is available, create a sign-in link; the user signs in with it and [replaces the authenticator](/en/guide/account#totp). If someone else may have the authenticator, also select **Danger Zone → Remove authenticator**, which invalidates its codes immediately. |
| A device is lost, or the account may be compromised | **Sessions → Revoke All**. Signs out all devices and revokes all API keys and unused sign-in links. It is also available when there is no active session. |
| Change the username, e-mail address or role | **Edit Profile → Save Changes**. An e-mail address entered by the Owner must be verified by the user on the **Account** page before it can be used to sign in and to receive notifications; if the user has no other sign-in method, create a sign-in link after saving. Changing the role signs the user out, revokes all API keys and unused sign-in links, and turns off schedules saved by the user that the new role may not manage. Changing it to **User** also removes Minecraft links that were not confirmed in the game. |
| Switch to another Minecraft account | Remove the old link under **Linked Minecraft Accounts**, then select **Link Account**. |
| Block the account for a while | **Danger Zone → Disable User**. Signs the user out immediately and blocks sign-in until **Enable** is selected. All API keys are revoked permanently and must be created again afterwards. Schedules last saved by the user are turned off until an account with permission saves them again. |
| Delete the account permanently | **Danger Zone → Delete User**. The account is disabled permanently at once. Its servers are then stopped and released after their worlds have been archived. A user who owns [protected servers](/en/guide/servers#permissions) cannot be deleted; transfer these servers or turn their protection off first. |

::: warning Deleting a user cannot be undone
The username cannot be used again. To keep the servers of the user, [assign them to another user](#assign-server) first (Community hosting only).
:::

An account created automatically at a player's first sign-in with a binding code has the UUID of the Minecraft account as its username. After an account that still has this username is deleted, the player can no longer sign in with a binding code or create a new account. If the platform [requires a linked panel account](/en/guide/player-entry#web-login), the player cannot enter the game either. Choose the action for the case:

- **Access is to be suspended only**: select **Disable User**. The same restrictions apply while the account is disabled and end when it is enabled again.
- **The player may create a new account later**: remove the link under **Linked Minecraft Accounts** first, then delete the user.
- **The account has already been deleted**: create a user with a different username and link the player's Minecraft account under **Linked Minecraft Accounts**. The player can then use binding codes again.

If the Owner cannot sign in, access must be restored on the host; see [Recovering Owner access](/en/operations/owner-recovery).

## Assigning a server {#assign-server}

In Community hosting, the Owner can give any server to a user:

1. Open the user details, select **Assign server** and choose the server. Alternatively, select **Change owner** under **Settings → General** of the server and choose the user.
2. Check the previous and the new owner. If the new owner would exceed their quota, select **Assign anyway, exceeding the quota**. If that quota includes a CPU total, a server without a CPU limit also counts as exceeding it; it is recommended to set a limit in the server settings first.
3. Select **Assign**.

The settings of the server stay the same. All previous collaborators are removed, and schedules are paused until the new owner saves them again.

Disabled accounts cannot receive servers. System servers, and servers that are being restored, backed up, migrated, given up or deleted, or whose files are being changed, cannot be assigned.

## Self-service servers {#self-service}

When self-service is on, regular users can create their own servers within a set amount of resources:

1. Under **Platform settings → General → Runtime mode and optional components**, change the runtime mode to **Community hosting**, select **Save mode & components** and confirm the switch; see [Runtime mode](/en/guide/platform-settings#runtime-mode).
2. Open **Platform → Users** and expand **Self-service servers and default quota**. This card is shown only in Community hosting.
3. Turn on **Enable self-service servers** and enter the quota for each user. The following example allows two servers per user, with 8 GiB of memory and 40 GiB of storage in total:

   | Field | Example |
   | --- | --- |
   | Servers | 2 |
   | Memory (GiB) | 8 |
   | CPU (cores) | Leave empty, or 4 |
   | Storage (GiB) | 40 |

4. Select **Save default quota**.

An empty field means no limit. `0` means that none of the resource is granted. With a CPU quota, users must fill in **CPU limit (cores)** when they create a server.

Users must first [link their Minecraft account](/en/guide/account#account-linking), and then select **New server** on the **Servers** page; see [Self-service creation](/en/guide/create-server#self-service). If the button is unavailable, the page shows the reason.

## Quotas {#quotas}

A quota limits how many servers and [programs](/en/guide/programs) a user can own together, and their total memory, CPU and storage. Stopped servers and programs count as well.

One of two quotas applies to each user:

- **Default quota**: set under **Self-service servers and default quota**. It applies to users without a quota of their own. When self-service is off, these users cannot create servers or raise the memory, storage or CPU limit of their servers, and claiming servers is not limited.
- **Own quota**: takes precedence over the default quota, and also applies when self-service is off.

### Setting a quota for one user {#user-quota}

1. Open **Quotas** in the user details. This card is shown only in Community hosting.
2. Change **Quota source** to **Own quota**, enter the limits, and select **Save quota**.

If all fields are empty, no quota applies to the user. Changing back to **Default quota** and saving deletes the user's own quota.

### When quotas are checked {#quota-scope}

Quotas are checked when a user creates a server or a program, claims a server, increases CPU, memory or storage, or receives servers and programs through an account migration. An account whose quota includes a CPU total can claim and receive only servers with a CPU limit. Lowering a quota does not stop or delete existing servers. It only limits later operations.

The number of servers running at the same time on the whole platform is limited by the [startup and wake policy](/en/guide/platform-settings#wake-policy). The disk usage of a single server is limited by its [disk quota](/en/guide/server-resources#disk-quota).

## Sign-in for the Owner and admins {#staff-sign-in}

The Owner and admins sign in to the admin console and cannot use binding codes from the game. The username of the Owner is `owner`; the username of an admin is chosen by the Owner when the user is created. For sign-in with a password or TOTP, enter the username or a verified e-mail address.

The following sign-in methods are available. All of them are set up on the **Account** page:

| Sign-in method | Owner | Admin | Notes |
| --- | --- | --- | --- |
| Passkey | ✓ | ✓ | Requires a domain and a trusted certificate. Stops working after the domain has been changed. |
| Authenticator app (TOTP) | ✓ | ✓ | Not affected by a domain change. Recommended for every account. |
| Password | ✓ | — | At least 12 characters. Not affected by a domain change. |
| E-mail code | Conditional | Conditional | Available only if the account has no passkey for the current domain. Requires a verified e-mail address and mail to be set up. |
| Operator sign-in request | ✓ | ✓ | Approved in the game by an admin or the Owner, or by the person signing in. Requires a verified e-mail address and mail to be set up; see below. |

At least two methods are recommended for each account, for example a passkey and TOTP.

### Session lifetime {#sign-in}

A session lasts 12 hours and is renewed while the panel is in use. After 12 hours without use, a new sign-in is required.

### Approving a sign-in in the game {#operator-approval}

If an admin or the Owner temporarily has no other way to sign in, the sign-in can be approved in the game. The approver can be another admin or the Owner, or the person signing in:

1. The person signing in selects **Operator sign-in** in the admin console, enters their verified e-mail address, and selects **Request operator sign-in**. A code is sent to this address, and the sign-in page shows the approval command. If someone else approves the sign-in, send this command to the approver.
2. The approver runs the command, `/felis web op approve <request ID>`, in the game and checks the account, the source address and the time.
3. The approver runs the command `/felis web op approve <request ID> <account name> <confirmation code>` shown in the result of the previous step. The confirmation code is valid for 5 minutes.
4. The person signing in enters the code from the e-mail to complete the sign-in.

A wrong e-mail code does not end an approved request; the code can be entered again while the request is valid. If the request has already been approved, the command says so, and no second approval is needed.

The Minecraft account of the approver must be confirmed in the game. If the **Account** page shows **Not confirmed in game**, run `/link` in the game with that character and enter the binding code on the **Account** page.

## Platform resources on the dashboard {#dashboard-overview}

For admins and the Owner, the totals and the server list on the **Dashboard** cover all user servers, without the login space and the lobby. For regular users, they cover only the servers they own or collaborate on, and the page shows how many more can be claimed.

For admins and the Owner, the **Dashboard** shows **Platform resources**: the total CPU and memory and the disk IO latency over the last hour, the number of running servers, and the number of refused sign-ins in the last 24 hours. In distributed deployments, it also lists the usage of each node. These totals and the number of running servers include the login space and the lobby.

The data is updated every 15 seconds. It is kept in the memory of the panel service and starts again after a restart of the panel. If there are many refused sign-ins, the Owner can select **View audit log** to check where they come from.
