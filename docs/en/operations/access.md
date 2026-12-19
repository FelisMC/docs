---
title: Access and domains
description: How the panel is reached, the panel TLS certificate, changing the root domain and emergency access.
---

# Access and domains {#access}

This page is for operators. It explains how users reach the Felis panel, how to switch between direct access, your own reverse proxy and Cloudflare Tunnel, the TLS certificate the panel uses, how to change the root domain, and how to restore access when no Owner can sign in.

## Access methods {#access-methods}

The panel is served on two hostnames, both derived from the root domain:

| Hostname | Default | Used by |
| --- | --- | --- |
| Panel hostname | `console.<root domain>` | The panel for players and regular users |
| Admin console hostname | `op.console.<root domain>` | The operator console for Owners and Admins |

Both hostnames are stored under `[auth]` in the Secret `felis-config` (`panel_hostname`, `admin_hostname`); see [felis.toml](/en/reference/configuration#felis-toml). The panel and the API are served on the host's HTTPS NodePort, port 30443 by default (Helm value `access.panelNodePort`).

Until a root domain is set, the panel and the operator console share the host address `https://<host address>:30443`: opening it by IP address or `localhost` reaches the operator console. The root domain is set in the **Access method** step of the setup wizard or in the panel; see [Changing the root domain](#change-domain).

The admin console hostname must be a name under the panel hostname: with the panel hostname `play.example.com`, the admin console hostname can be `op.play.example.com`. Passkeys are registered on the panel hostname, and browsers allow them only on that name and the names under it, so a pair that does not nest, such as `play.example.com` and `admin.example.com`, leaves the operator console unable to register passkeys. The panel and the API refuse such a pair.

Once a root domain is set, the operator console is recognized by the request's hostname. A bare IP address counts as the operator console only when the root domain embeds it (such as `<IP>.nip.io` or `<IP>.sslip.io`) or `admin_hostname` is set to that IP; any other address is served as the player panel, and admin features answer 403. Passkeys are bound to the panel hostname, so they cannot be used when the panel is opened by IP address.

Felis supports three access methods:

| Access method | TLS | What Felis changes | Visitor address taken from |
| --- | --- | --- | --- |
| Direct access | The panel's self-signed certificate; browsers warn on the first visit | Records both hostnames and restarts felis-api | The TCP peer |
| Own reverse proxy | Terminated by your reverse proxy, such as Caddy, nginx or Traefik | Records both hostnames, sets `client_ip_header` to `X-Forwarded-For`, and restarts felis-api | The first `X-Forwarded-For` entry, read from the right, that is not a trusted proxy |
| Cloudflare Tunnel | Terminated at Cloudflare's edge | Deploys the tunnel connector `felis-cloudflared` in the cluster, makes felis-api reachable only inside the cluster and closes the panel port; see [Cloudflare Tunnel and Access](#cloudflare) | `CF-Connecting-IP` |

The visitor address keys the per-client rate limit on the sign-in endpoints. The access method is chosen in the setup wizard and can be changed in the panel at any time.

::: info
Direct access and your own reverse proxy protect the operator console with the Owner's sign-in alone (a passkey or an email code). Cloudflare Access can add an identity check in front of it; you add the Access application in Cloudflare yourself, see [Adding Access to the operator console](#cloudflare-access). Whichever method you use, felis-api requires its own sign-in session, and accounts and roles always come from the Felis database.
:::

### Panel links {#panel-links}

The panel links Felis gives players and server owners follow the access method:

- With direct access, the panel is served only on the NodePort, so links carry that port, for example `https://console.<root domain>:30443`.
- Your own reverse proxy and Cloudflare Tunnel serve the panel on port 443, so links carry no port, for example `https://console.<root domain>`.

This applies to the login space's login book and chat hints, the link `/link` gives in game, server notice emails, and the proxy's `/felis web` and `/felis migrate`. After an access method change, felis-api uses the new rule when it restarts. Each time the proxy runs `/felis web` or `/felis migrate`, it reads the panel addresses from felis-api, so it needs no restart.

### Changing the access method in the panel {#change-access-method}

1. Open **Platform settings → Access and security** and find the **Access and domain** card.
2. Under **Access method**, select **Direct access**, **Own reverse proxy** or **Cloudflare Tunnel**.
3. Enter the **Panel hostname** and the **Admin console hostname**. When the admin console hostname is not under the panel hostname, the field explains why and **Apply access method** stays unavailable.
4. For Cloudflare Tunnel, first create the tunnel in Cloudflare as described in [Connecting the tunnel from the panel](#cloudflare-panel), then enter:
   - **Cloudflare Tunnel token**: the tunnel's connector token. Enter it again each time you apply the Cloudflare Tunnel method.
   - **Access application audience (AUD) tag** and **Access team domain**: optional; fill in both or leave both empty. See [Adding Access to the operator console](#cloudflare-access).
5. Select **Apply access method** and confirm the dialog.

::: warning
Changing the access method restarts the panel, and the panel may become reachable at a different address. Passkeys are bound to the panel hostname: after a hostname change, users sign in with an email code and register their passkeys again. Switching from Cloudflare Tunnel to direct access or your own reverse proxy deletes the in-cluster tunnel connector and reopens the panel port.
:::

The chosen access method is kept in the cluster. Running the install command again or upgrading keeps felis-api's current access method.

### Own reverse proxy {#reverse-proxy}

With your own reverse proxy, Felis only records the hostnames; you configure the proxy yourself:

- The upstream is `https://127.0.0.1:30443`. That port uses the self-signed certificate, so the proxy must skip upstream TLS verification.
- Forward the original `Host` header; Felis uses it to tell the panel from the operator console.
- The proxy must append the visitor's address to `X-Forwarded-For`; Caddy, nginx and Traefik do so by default.
- This host and the cluster nodes are always trusted as proxies. When the reverse proxy runs on another machine or sits behind a CDN, enter its egress addresses or CIDR ranges under **Additional trusted proxy addresses** on the **Access and domain** card, one per line or separated by commas. Without them, every visitor appears as the proxy's address, and the sign-in rate limit applies to all visitors at once.
- Firewall the panel port so that only the reverse proxy reaches it. Otherwise a client connecting to the port directly can write any address it likes into `X-Forwarded-For`.

A Caddy example, with one block for the operator console hostname and one for the panel hostname:

```text
op.console.example.com {
    reverse_proxy https://127.0.0.1:30443 {
        transport http { tls_insecure_skip_verify }
        header_up Host {host}
    }
}

console.example.com {
    reverse_proxy https://127.0.0.1:30443 {
        transport http { tls_insecure_skip_verify }
        header_up Host {host}
    }
}
```

### Cloudflare Tunnel and Access {#cloudflare}

With Cloudflare Tunnel, the in-cluster connector `felis-cloudflared` connects out to Cloudflare, and the panel port does not need to be open to the public. Every request arrives through the connector, so felis-api trusts the visitor address in `CF-Connecting-IP`, and it still requires its own sign-in. You create the tunnel, the hostname routes and the Access application for the operator console in Cloudflare yourself.

#### Connecting the tunnel from the panel {#cloudflare-panel}

1. In Cloudflare Zero Trust → Networks → Tunnels, create a remotely managed tunnel.
2. Add one Public Hostname for the panel hostname and one for the operator console hostname. Set the service to `https://felis-api.felis.svc.cluster.local:443` and turn on No TLS Verify in the TLS settings.
3. Copy the tunnel's token, enter it on the **Access and domain** card, and apply.

Felis stores the token in the Secret `felis-cloudflared`, deploys the connector `felis-cloudflared` in the cluster, and waits up to 2 minutes for the connector to connect to Cloudflare. Once the connector is ready, Felis makes the felis-api Service reachable only inside the cluster, closing the panel port. If the connector has not connected within 2 minutes, the task fails and the access method stays as it was; the log asks you to check the tunnel token and that the cluster reaches Cloudflare on port 7844. After a token change, the connector restarts with the new token.

::: warning
Once applied, the panel can be reached only through the tunnel. Before applying, confirm that both Public Hostnames exist with the right service address and TLS setting.
:::

#### Adding Access to the operator console {#cloudflare-access}

Felis only establishes the tunnel and creates no Access application. Anyone who can open the operator console hostname then sees the operator console sign-in page, and the **Access and domain** card shows **The admin console does not check Cloudflare Access**. Add an Access application for the operator console hostname in Cloudflare, so that requests pass an identity check before they reach Felis:

1. In Cloudflare Zero Trust → Access → Applications, add a Self-hosted application whose domain is the operator console hostname.
2. Give the application an Allow policy that admits only the Admins' email addresses or email domain.
3. Copy the AUD tag from the application overview. Enter it and the team domain (of the form `your-team.cloudflareaccess.com`) under **Access application audience (AUD) tag** and **Access team domain**, enter the tunnel token, and apply the access method again.

With both fields filled in, felis-api also verifies the Access token on operator console requests and rejects any request that the Access application did not admit. Before applying, confirm that the Access application covers the operator console hostname, or Admins cannot reach the operator console. With both fields empty, Access is enforced at Cloudflare's edge only.

The tunnel, its DNS records and the Access application live in your Cloudflare account and remain after Felis is uninstalled; see [Cleaning up Cloudflare](/en/operations/uninstall#cloudflare-cleanup).

## Panel TLS certificate {#tls}

On the first installation the chart generates a self-signed certificate, stored in the Secret `felis-api-tls`, which felis-api loads when it starts. The certificate is valid for 10 years and names felis-api's in-cluster hostnames and the panel and operator console hostnames known at installation. Upgrades and reruns of the install command keep the existing Secret and issue no new certificate.

- With your own reverse proxy or Cloudflare Tunnel, public TLS terminates at the proxy or at Cloudflare; the self-signed certificate only secures the hop to felis-api.
- When a new root domain, or a hostname set with the access method, is not covered by the certificate the chart generated, Felis issues a new self-signed certificate of the same kind for the new hostnames, and felis-api loads it when it restarts. A certificate you installed yourself stays in place, and the task log asks you to switch to one that covers the new hostnames.
- k3s's own certificates are separate from the panel certificate; for their renewal, see [k3s certificates](/en/operations/troubleshooting#k3s-certificates).

To use your own certificate:

1. Replace the Secret `felis-api-tls` with the PEM certificate and key:

   ```bash
   sudo k3s kubectl -n felis create secret tls felis-api-tls \
     --cert=panel.crt --key=panel.key --dry-run=client -o yaml \
     | sudo k3s kubectl apply -f -
   ```

2. Restart felis-api so that it loads the new certificate:

   ```bash
   sudo k3s kubectl -n felis rollout restart deployment/felis-api
   ```

After the Secret is deleted, running the install command again makes the chart generate a new self-signed certificate.

::: warning
While felis-api restarts, the panel and sign-in are briefly unavailable; players in game are not affected.
:::

## Changing the root domain {#change-domain}

The root domain is set and changed in the panel under **Platform settings → Access and security** → **Access and domain** → **Root domain**.

Prerequisites:

- DNS records for `<root domain>`, `console.<root domain>`, `op.console.<root domain>` and `*.<root domain>` point to this host. The wildcard does not cover the third-level name `op.console.<root domain>`; give it a record of its own.
- A mail relay is configured, so that users whose passkeys stop working can sign in with an email code; see [Mail relay](/en/operations/monitoring#mail-relay).

Steps:

1. Select **Change domain**, enter the new root domain and confirm the dialog.
2. Felis updates the Secret `felis-config` in both namespaces and restarts felis-api. Once felis-api is back, it passes the new domain to the game proxy and the login space and restarts the game proxy.
3. Select **Check current domain**. The check reports, item by item, whether the configuration Secret, the running felis-api, the login space, the game proxy and DNS use the new domain; while any item is behind, the task fails, and each `FAIL` line in its log says why.

::: warning
Changing the root domain restarts the game proxy, which disconnects every player online. Servers are reached as `<name>.<new root domain>`, and the old addresses stop routing. Session cookies belong to the old hostnames, so every user signs in again; when the panel hostname changes, passkeys registered for the old hostname stop working.
:::

Panel and operator console hostnames at their defaults (`console.<root domain>`, `op.console.<root domain>`) change with the root domain; other values set by hand are kept.

What needs handling separately:

- **Cloudflare**: the tunnel routes and the Access application still carry the old names. Update the Public Hostnames and the Access application in Cloudflare, then apply the Cloudflare Tunnel access method again in the panel.
- **The panel certificate**: the self-signed certificate the chart generated is reissued with the domain. With a certificate of your own, switch to one that covers the new hostnames as described in [Panel TLS certificate](#tls).

## Emergency access {#break-glass}

`sudo felis break-glass` opens a full-screen console in felis-api that works directly on the database and depends on neither the panel nor web sign-in. It is for local recovery when no Owner can sign in; use it only in an emergency. The console runs in the felis-api container, so felis-api and PostgreSQL must be running.

The console offers these operations:

- **Provision or reset the Owner account**: creates or resets the Owner account and turns local session sign-in on.
- **Add an Operator account**: adds another admin account.
- **Halt a running server**: stops one running server.
- **Back up a world now (Sync)**: backs up one world now.

When no staff account exists yet, the console goes straight to creating the first Owner. When one exists, the console first asks which Admin or Owner is breaking the glass and mails a six-digit code to that account's verified address through the same relay as sign-in codes (the relay saved in the panel when the database answers, otherwise `[smtp]` in `felis.toml`). The code is valid for 10 minutes and five wrong entries end it; it does not count against the API's mail budget. The mail names the host and the OS user that asked.

Only the right code records the run as a `recovery` attributed to that account. Every other outcome (no such account, no verified address, no usable relay, a refused mail, an expired code or five wrong entries, or skipping at the code prompt) requires typing `OVERRIDE` to continue, and the audit record states why. Esc on either screen starts over with a new code.

After the Owner is created or reset, the console prints a one-time sign-in link on exit (using the host's IP address when no domain is set), followed by the operator console address. Opening the link signs in as the Owner, after which a passkey, an authenticator app or an email can be added. A reset clears the Owner's password and removes its authenticator app while keeping registered passkeys; an email that differs from the previous one must be verified again. Signing in through the link also lifts the pause that too many wrong attempts placed on the Owner's sign-in in new browsers.

The audit records are `break_glass.recovery`, `break_glass.root_override` or `break_glass.operator_create` (a new admin), with the source `break-glass`. Only a run a code proved has `verified` set to true, together with `verified_by: email_otp` and `code_sent_to`; an `OVERRIDE` record carries `otp_skipped` (`unknown_admin`, `no_verified_email`, `no_relay`, `send_failed`, `code_expired`, `code_rejected`, `operator_skipped`) and, where something failed, `otp_skip_detail`. Root on the host can edit these records afterwards, so they record attribution without proving it. To list recent emergency runs:

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c "
  SELECT created_at, action, actor, payload->>'verified' AS verified,
         payload->>'otp_skipped' AS skipped, payload->>'otp_skip_detail' AS detail
  FROM audit_logs WHERE source = 'break-glass' ORDER BY created_at DESC LIMIT 20;"
```

For other sign-in problems, such as refused sign-ins and locked email codes, see [Sign-in problems](/en/operations/troubleshooting#sign-in-problems).
