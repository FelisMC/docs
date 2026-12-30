---
title: Panel accounts
description: Sign in to the panel, set up an e-mail address and passkeys, link a Minecraft account, create API keys, and transfer servers to another account.
searchWords:
  sign-in: log in login cannot sign in forgot password
  email: verification code
---

# Panel accounts {#account}

A panel account is used to manage servers in a browser. The account of the platform Owner is created during [installation](/en/guide/quick-start#owner), and admin accounts are created by the Owner. Regular accounts are created automatically at the first sign-in with a binding code from the game, with the UUID of the Minecraft account as the username; the administration pages show the game name next to it. The Owner can also [create](/en/guide/administration#create-user) them and choose the username. Regular accounts have no password.

Apart from signing in, everything on this page is done on the **Account** page of the panel. **Account details** on that page shows the username, role and account ID of the current account.

## Signing in {#sign-in}

### With a binding code from the game {#sign-in-with-code}

Binding codes work for all accounts except those of the Owner and admins. The steps are the same for the first and every later sign-in:

1. Enter any server on the platform and run `/link` in the game to get an 8-character binding code and the panel address. The code is valid for 10 minutes and can be used once.
2. Open the panel address in the system browser. If the browser warns that the certificate is not trusted, check that the address is correct, then choose **Advanced** and continue.
3. Enter the code in the form that opens and select **Verify & Sign In**. On the sign-in page, select **Sign in with a binding code** first.

If the browser is already signed in to the panel, the address opens the **Account** page; enter the code there under **Minecraft link**. To link another Minecraft account to an existing panel account, sign in to that account first and enter the code in the same place; see [Linking an existing panel account](#link-existing).

In Team operations mode (the default), only admins and the owners and collaborators of servers can sign in to the panel. Other accounts see "The platform is running in team operations mode. Only administrators and assigned server collaborators may access the panel." An admin must first [add the account as a collaborator](/en/guide/collaborators#add-collaborator) of a server. If the [player entry policy](/en/guide/player-entry#entry-policy) requires a linked panel account, these accounts can still enter a binding code to complete the link. The page then shows **Minecraft account linked**, and the player can return to the game and enter the server.

A binding code does not sign in directly in these cases:

- **The code comes from the [link mod](/en/reference/plugins)**: a code obtained on a server outside the cluster that has the link mod can link an account, or create one at the first sign-in, but it cannot sign in to an existing account. To sign in to an existing account, run `/link` on a server of the platform or use another sign-in method.
- **A staff member has linked the same character**: if an admin linked this character to their own account without confirming it in the game, the sign-in page refuses the code. A player who is not a staff member selects **I am not a staff member; continue**, which removes that link and completes the sign-in. The Owner or an admin goes back, signs in with another method, and enters the code on the **Account** page.

### Other sign-in methods {#sign-in-again}

A session renews itself while in use and ends after 12 hours without activity. The following methods can also be used to sign in again:

| Method | Needed beforehand | Steps |
| --- | --- | --- |
| E-mail code | A [verified e-mail address](#email) | On the sign-in page, enter the e-mail address, select **Send Code**, and enter the 6-digit code from the e-mail. |
| Passkey | A [registered passkey](#passkey) | On the sign-in page, select **Sign in with Passkey**. |
| Authenticator (TOTP) | An [enabled authenticator](#totp) | On the sign-in page, select **Sign in with authenticator (TOTP)**, then enter the username or verified e-mail address and the current code. |
| Sign-in link | [Created](/en/guide/administration#user-details) by the platform Owner | Open the link in a browser. It is valid for 24 hours and can be used once. |

Run `/felis web` in the game to see the panel address. For the Owner and admins, see [Sign-in for the Owner and admins](/en/guide/administration#staff-sign-in).

## Setting up sign-in methods {#account-settings}

At least one method that does not depend on the game is recommended, so that the panel remains accessible when the game is not.

### E-mail address {#email}

1. Under **Email Verification**, enter the e-mail address and select **Send Code**.
2. Enter the 6-digit code from the e-mail and select **Verify**. The code is valid for 10 minutes. If the e-mail does not arrive, select **Resend code** after 60 seconds; the earlier code then stops working.

To use another address, select **Change email** and repeat these steps; sessions on other devices are then signed out. If the page says that mail delivery is not configured on this deployment, the platform Owner must first [configure the mail service](/en/guide/platform-settings#mail-relay).

### Passkey {#passkey}

A passkey signs in with a fingerprint, face recognition or the PIN of the device:

1. Under **Passkeys**, select **Add Passkey**, enter a **Device Nickname** and select **Continue**.
2. Complete the verification in the browser.

Passkeys require the panel to be opened at a domain with a trusted certificate. They cannot be registered at an IP address or with a self-signed certificate. If an account has only one passkey for the current domain and no usable e-mail address, authenticator or Owner password, that passkey cannot be deleted. Verify an e-mail address, set up an authenticator or register another passkey first.

A passkey works only under the domain for which it was registered. After the platform has changed its domain, existing passkeys are marked "Registered under another domain". Register a new passkey, then delete the old one.

### Authenticator (TOTP) {#totp}

1. Under **Authenticator and password**, select **Set up authenticator app**, then **QR code**, and scan it with an app such as Google Authenticator or Microsoft Authenticator. When the panel is open on a phone or tablet, select **Open in authenticator app** instead.
2. Enter the 6-digit code shown in the app and select **Verify & enable**.

To move to another phone or authenticator app, select **Replace authenticator** in the same place and set up the new authenticator with the same steps. The current authenticator keeps working until the new one is verified. It then stops working, other devices are signed out, and all API keys are revoked.

If the authenticator is lost and no other sign-in method is available, ask the Owner for a [sign-in link](/en/guide/administration#user-details), sign in with it, and replace the authenticator.

To stop using an authenticator, select **Remove authenticator**. This requires another sign-in method that works for the account.

## Linking a Minecraft account {#account-linking}

An account must be linked to a Minecraft account before it can claim servers or [create its own](/en/guide/create-server#self-service). No link is needed to start, stop and manage servers in the panel that the account has access to, or to create servers as the Owner or an admin. Once linked, the platform also uses the permissions of the account to decide whether to start a stopped server when that Minecraft account connects to it. An account that first signed in with a binding code is already linked.

### Linking an existing panel account {#link-existing}

1. Run `/link` in the game to get a binding code.
2. Under **Minecraft link**, enter the code and select **Link**.

A Minecraft account can be linked to only one panel account. To switch to another one, link the new account first under **Link another Minecraft account**, then select **Unlink** for the old one. If the username is the UUID of the unlinked account, the username changes; the new one is shown under **Account details**. A regular user needs a verified e-mail address, a passkey for the current domain or an enabled authenticator before unlinking their only Minecraft account. An authenticator alone is insufficient while the username is the UUID of that Minecraft account. If linking fails, see [Linking or claiming fails](/en/operations/troubleshooting#account-link-errors).

The Owner and admins can also link by profile name: choose an **Authentication source**, enter the **Minecraft profile name or UUID**, select **Look up profile**, then **Confirm profile link**. A profile linked this way is marked **Not confirmed in game**. Until it is confirmed, the profile has no administrator permissions in the game and cannot claim servers, start an account migration or [approve operator sign-ins](/en/guide/administration#operator-approval). To confirm it, join the game with that profile, run `/link`, and enter the binding code under **Minecraft link**.

## Signed-in devices {#sessions}

**Signed-in devices** lists the browser sessions of the current account. If an unknown device appears, sign out its session or select **Sign out other devices**. Signing out other devices also revokes all API keys, authorized applications and unused sign-in links of the account.

The platform signs out other devices in this way automatically after a verified e-mail address is changed, an authenticator is replaced or removed, a passkey is deleted, a Minecraft account is unlinked, or the Owner password is changed or removed. Scripts that use an API key then need a new key, and applications must be authorized again.

## API keys {#api-keys}

An API key lets a script or an AI tool call the Felis API as this account. It is available after the platform Owner has [enabled API keys](/en/guide/platform-settings#api-keys):

1. Under **API keys**, select **Create key**, enter a name and choose a validity period and the [permissions](/en/guide/mcp#permissions).
2. Copy and store the key. It is shown once and cannot be viewed again after the dialog is closed.

The **API keys** list also shows the authorized applications; see [Connecting by authorization](/en/guide/mcp#authorize). An account can have up to 10 keys and 20 applications. After **Revoke** is selected, the script or application loses access immediately.

For the steps to connect an AI tool, see [AI tools (MCP)](/en/guide/mcp). For the request format of the API, see [API keys](/en/reference/api#api-keys).

## Theme {#panel-appearance}

Select **Theme** in the top bar and choose **Light**, **Dark** or **System**. The choice is stored in the current browser.

## Transfer to another account {#account-migration}

After a change of Minecraft account, all servers of the old panel account and their backups can be transferred to the new one:

1. Sign in to the new account and copy the **Account ID** shown on its **Account** page.
2. Run `/felis migrate` in the game with the old account.
3. Sign in to the old account in the panel, open **Account → Account migration**, and confirm the identity. If the account has a passkey for the current domain, select **Confirm with passkey**. Otherwise, enter the 6-digit code shown in the authenticator, or select **Send a code to my email**. If none of the three is set up, first add an authenticator on the **Account** page.
4. Within 10 minutes of the confirmation and in the same browser, enter the **Account ID** of the new account and select **Issue code**. The transfer code is shown once and is valid for 10 minutes. If the code was not saved, run `/felis migrate` in the game again and issue a new one; the previous code is then void.
5. Sign in to the new account, enter the transfer code under **Account migration → Redeem a transfer code**, and select **Redeem**.

::: warning
After the transfer, the old account is retired. Scheduled tasks of the transferred servers are turned off until the new account reviews them on the **Schedules** tab of each server and enables them again.
:::

If the quota of the new account is too small, the transfer is refused. Once the quota has been raised, the same code can be used again while it is valid; after that, issue a new one. If the quota of the new account includes a CPU total, every server to be transferred needs a CPU limit. Otherwise the transfer is refused and nothing is moved; the same code can be used again after an admin has set the limit in the server settings. The account of the platform Owner can only receive servers.
