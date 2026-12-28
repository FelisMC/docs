---
title: Recovering Owner access
description: Restore access on the host when the Owner has forgotten the password, lost a passkey or authenticator, or cannot sign in after a change of the domain.
---

# Recovering Owner access {#owner-recovery}

If the Owner has forgotten the password, has lost the passkey or the authenticator app, or cannot sign in after a change of the domain, access can be restored on the host. Servers, worlds, backups and other accounts are not affected.

If another account cannot sign in, the Owner creates a sign-in link for it under **Users**; see [Handling user accounts](/en/guide/administration#user-details).

## Choosing a method {#choose}

| Situation | Method |
| --- | --- |
| Another sign-in method still works (TOTP, password, passkey) | Sign in with it and replace the lost method on the **Account** page |
| First installation, the setup link has expired or has been used, and no sign-in method has been set | Run `sudo felis setup-link`; see [Opening the setup link](/en/guide/deployment#setup-link) |
| The passkey stopped working after a change of the domain | With a verified e-mail address and the mail service set up, sign in with an e-mail code. Otherwise, return to the old domain or use emergency access as described below; see [Locked out after changing the domain](/en/operations/access#locked-out-after-change) |
| The e-mail address is verified, the mail service is set up, and the Minecraft account of the Owner or of an admin is confirmed in the game | Select **Operator sign-in** on the sign-in page of the admin console and have the Owner or that admin approve the sign-in in the game; see [Approving a sign-in in the game](/en/guide/administration#operator-approval). Then replace the lost method on the **Account** page |
| Any other case | Use emergency access |

## Recovery with emergency access {#break-glass}

This requires root access to the host, and the panel service and the database must be running.

1. Sign in to the host over SSH and run:

   ```bash
   sudo felis break-glass
   ```

2. Choose the first item, **Provision or reset the Owner account**, and press Enter.
3. Under **Admin username**, enter the username of the Owner or of any admin. The platform sends a 6-digit code to the verified e-mail address of that account.
4. Enter the code, which is valid for 10 minutes. If the e-mail does not arrive, or the mail service has not been set up, enter `OVERRIDE` in capital letters to continue.
5. Under **Owner username**, enter the username of the existing Owner (`owner` by default). Leave **Owner email** empty to keep the current address. If that address can no longer be used, or someone else may control it, enter a new one.
6. Press Enter to leave the console, copy the sign-in link printed on one line in the terminal, and open it in a browser. It is valid for 30 minutes and can be used once. If it contains a private address on a cloud server, replace that address with the public IP address.

While the console asks for the code or for `OVERRIDE`, Esc returns to the username step; at any other step, Esc quits. The console closes after 30 minutes without a key press.

Quitting before the last form is submitted changes nothing. If the console is closed or the SSH connection is lost while the change is being written, the change may have been made completely or in part: run `sudo felis break-glass` again to finish the reset of the Owner. If the interruption occurred while [an admin was being added](#other-operations), check **Users** in the panel first. If the account is listed, the Owner creates a sign-in link for it there; otherwise, repeat the action.

### Settings after the recovery {#after-recovery}

The recovery removes the password and the TOTP authenticator of the Owner. Passkeys are kept. It also ends every session of the Owner and revokes the Owner's API keys and remembered devices.

The sign-in link opens the **Sign-in method** step of the **Instance initialization** page. Set up the authenticator app (TOTP) and the password again there, then select **Open dashboard**; the other steps need no change. Then complete these steps on the **Account** page:

1. Under **Passkeys**, delete the passkeys that no longer work. As long as the account has a passkey for the current domain, e-mail codes cannot be used.
2. If the e-mail address has changed, verify it again under **Email Verification**.
3. If automation uses an API key of the Owner, create a new key for it.

## Preventing another lockout {#prevention}

- Set up both TOTP and a password. Neither is affected by a change of the domain.
- Save the TOTP key in a password manager, so that it is not lost with a change of phones.
- [Add an admin](/en/guide/administration#add-admin) who can manage the servers while the Owner cannot sign in.

## Reference {#recovery-reference}

### Other emergency actions {#other-operations}

| Item | Effect |
| --- | --- |
| Add an Operator account | Creates an admin account and shows its sign-in link |
| Halt a running server | Stops a running server after a confirmation. With the autostart policy **Public** or **Allowlist**, the next player who joins starts it again. With **Owner only**, set in the panel, only the owner, collaborators and admins can start it |
| Back up a world now (Sync) | Backs up a world immediately. It counts as a manual backup; at the limit (5 by default), the oldest one is deleted |

### If the command does not run {#break-glass-unavailable}

If the command reports `the panel service (felis-api) is not running`, restore the service first: run `sudo felis status` to see which components are not ready, follow [A platform service is down](/en/operations/troubleshooting#services-down), and try again.

### Audit records {#recovery-audit}

Emergency actions are recorded in the audit log: a recovery with a code as `break_glass.recovery`, a recovery with `OVERRIDE` as `break_glass.root_override`, a new admin as `break_glass.operator_create`, and a stopped server as `break_glass.halt`. For `OVERRIDE`, the field `otp_skipped` in the record states why no code was used.
