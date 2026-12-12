---
title: Access and domains
description: How the panel is reached, the panel TLS certificate, changing the root domain, rotating credentials and emergency access.
---

# Access and domains {#access}

This page is for operators. It explains how users reach the Felis panel, how to switch between direct access, your own reverse proxy and Cloudflare Tunnel, the TLS certificate the panel uses, how to change the root domain, how to rotate the credentials Felis generates, and how to restore access when no Owner can sign in.

## Access methods {#access-methods}

The panel is served on two hostnames, both derived from the root domain:

| Hostname | Default | Used by |
| --- | --- | --- |
| Panel hostname | `console.<root domain>` | The panel for players and regular users |
| Admin console hostname | `op.console.<root domain>` | The operator console for Owners and Admins |

The root domain defaults to `<host IP>.nip.io`, which resolves to the host without any DNS setup. Both hostnames are stored under `[auth]` in `/etc/felis/felis.host.toml` (`panel_hostname`, `admin_hostname`). The panel and the API are served on the host's HTTPS NodePort, port 30443 by default (`FELIS_PANEL_NODEPORT`).

The admin console hostname must be a name under the panel hostname: with the panel hostname `play.example.com`, the admin console hostname can be `op.play.example.com`. Passkeys are registered on the panel hostname, and browsers allow them only on that name and the names under it, so a pair that does not nest, such as `play.example.com` and `admin.example.com`, leaves the operator console unable to register passkeys. `felis setup`, the panel and the API refuse such a pair.

The operator console is recognized by the request's hostname. A bare IP address counts as the operator console only when the root domain embeds it (such as `<IP>.nip.io` or `<IP>.sslip.io`) or `admin_hostname` is set to that IP; any other address, including `127.0.0.1` through an SSH tunnel, is served as the player panel, and admin features answer 403. Passkeys are bound to the panel hostname, so they cannot be used when the panel is opened by IP address.

Felis supports three access methods:

| Access method | TLS | What Felis changes | Visitor address taken from |
| --- | --- | --- | --- |
| Direct access | The panel's self-signed certificate; browsers warn on the first visit | Records both hostnames and restarts felis-api | The TCP peer |
| Own reverse proxy | Terminated by your reverse proxy, such as Caddy, nginx or Traefik | Records both hostnames, sets `client_ip_header` to `X-Forwarded-For`, and restarts felis-api | The first `X-Forwarded-For` entry, read from the right, that is not a trusted proxy |
| Cloudflare Tunnel | Terminated at Cloudflare's edge | Set up in the panel, it deploys the tunnel connector `felis-cloudflared` in the cluster and closes the panel port once the connector is ready; set up through `felis setup`, it also creates the tunnel, the hostname routes and an Access application for the operator console, and runs the connector as the host service `cloudflared-felis.service`. See [Cloudflare Tunnel and Access](#cloudflare) | `CF-Connecting-IP` |

The visitor address keys the per-client rate limit on the sign-in endpoints. During installation, the access step of `felis setup` ("How should people reach the panel?") picks one of the methods; skipping it with Esc chooses direct access. You can change the method later in the panel or in `felis setup`.

::: info
Direct access and your own reverse proxy protect the operator console with the Owner's sign-in alone (a passkey or an email code). Cloudflare Access can add an identity check in front of it: `felis setup` creates an Access application for the operator console, while Cloudflare Tunnel set up in the panel only establishes the tunnel, and you add the Access application in Cloudflare yourself; see [Adding Access to the operator console](#cloudflare-access). Whichever method you use, felis-api requires its own sign-in session, and accounts and roles always come from the Felis database.
:::

### Panel links {#panel-links}

The panel links Felis gives players and server owners follow the access method:

- With direct access, the panel is served only on the NodePort, so links carry that port, for example `https://console.<root domain>:30443`.
- Your own reverse proxy and Cloudflare Tunnel serve the panel on port 443, so links carry no port, for example `https://console.<root domain>`.

This applies to the login space's login book and chat hints, the link `/link` gives in game, server notice emails, and the proxy's `/felis web` and `/felis migrate`. After an access method change, felis-api uses the new rule when it restarts. Each time the proxy runs `/felis web` or `/felis migrate`, it reads the console addresses from felis-api, so a proxy needs no restart and no extra setting, whether or not it runs on the Felis host. When felis-api cannot be reached, the proxy uses `panel-hostname`, `admin-hostname` and `panel-port` from `felis-link.properties`; the installer keeps `panel-port` up to date for the proxy on the host.

### Changing the access method in the panel {#change-access-method}

1. Open **Platform settings → Access and security** and find the **Access and domain** card.
2. Under **Access method**, select **Direct access**, **Own reverse proxy** or **Cloudflare Tunnel**.
3. Enter the **Panel hostname** and the **Admin console hostname**. When the admin console hostname is not under the panel hostname, the field explains why and **Apply access method** stays unavailable.
4. For Cloudflare Tunnel, first create the tunnel in Cloudflare as described in [Connecting the tunnel from the panel](#cloudflare-panel), then enter:
   - **Cloudflare Tunnel token**: the tunnel's connector token. Enter it again each time you apply the Cloudflare Tunnel method.
   - **Access application audience (AUD) tag** and **Access team domain**: optional; fill in both or leave both empty. See [Adding Access to the operator console](#cloudflare-access).
5. Select **Apply access method**, confirm the dialog, and confirm your identity.

::: warning
Changing the access method restarts the panel, and the panel may become reachable at a different address. Passkeys are bound to the panel hostname: after a hostname change, users sign in with an email code and register their passkeys again. Switching from Cloudflare Tunnel to direct access or your own reverse proxy deletes the in-cluster tunnel connector and its token, stops and removes the host connector `cloudflared-felis.service` that `felis setup` installs, and reopens the panel port.
:::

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

With Cloudflare Tunnel the connector connects out to Cloudflare, and the panel port does not need to be open to the public. Every request arrives through the connector, so felis-api trusts the visitor address in `CF-Connecting-IP`, and it still requires its own sign-in. The two ways of setting it up differ in scope:

| Set up through | Tunnel and hostname routes | Access application for the operator console | Connector |
| --- | --- | --- | --- |
| The panel (the **Access and domain** card, the first-run setup wizard) | You create them in Cloudflare | You create it in Cloudflare | `felis-cloudflared` in the cluster |
| `felis setup` | Felis creates them | Felis creates it, admitting only the email address or email domain given in **Admit** | The host service `cloudflared-felis.service` |

#### Connecting the tunnel from the panel {#cloudflare-panel}

1. In Cloudflare Zero Trust → Networks → Tunnels, create a remotely managed tunnel.
2. Add one Public Hostname for the panel hostname and one for the operator console hostname. Set the service to `https://felis-api.felis.svc.cluster.local:443` and turn on No TLS Verify in the TLS settings.
3. Copy the tunnel's token, enter it on the **Access and domain** card, and apply.

Felis stores the token in the cluster Secret `felis-cloudflared`, deploys the connector `felis-cloudflared` in the cluster, and waits up to 120 seconds for it to connect to Cloudflare. It then makes the felis-api Service reachable only inside the cluster, closing the panel port. When the connector does not become ready, the task fails with `felis-cloudflared did not become ready (NodePort kept open to prevent lockout)` and the panel port stays open.

If the tunnel fails and the panel cannot be opened through its hostname, run `sudo felis setup` on the host and choose **Local only** as the access method: Felis deletes the in-cluster connector and reopens the panel port.

#### Adding Access to the operator console {#cloudflare-access}

When Cloudflare Tunnel is set up in the panel, Felis only establishes the tunnel and creates no Access application. Anyone who can open the operator console hostname then sees the operator console sign-in page, and the **Access and domain** card shows **The admin console does not check Cloudflare Access**. Add an Access application for the operator console hostname in Cloudflare, so that requests pass an identity check before they reach Felis:

1. In Cloudflare Zero Trust → Access → Applications, add a Self-hosted application whose domain is the operator console hostname.
2. Give the application an Allow policy that admits only the Admins' email addresses or email domain.
3. Copy the AUD tag from the application overview. Enter it and the team domain (of the form `your-team.cloudflareaccess.com`) under **Access application audience (AUD) tag** and **Access team domain**, enter the tunnel token, and apply the access method again.

With both fields filled in, felis-api also verifies the Access token on operator console requests and rejects any request that the Access application did not admit. Before applying, confirm that the Access application covers the operator console hostname, or Admins cannot reach the operator console. With both fields empty, Access is enforced at Cloudflare's edge only.

#### Using `felis setup` {#cloudflare-setup}

- `felis setup` signs the host in to Cloudflare, creates a tunnel named `felis`, routes both hostnames, creates an Access application for the operator console, writes `/etc/felis/cloudflared.yml` and installs `cloudflared-felis.service`.
- Once the connector is confirmed serving, Felis restricts the panel port to loopback in the nftables table `felis_edge`. When the connector cannot be confirmed, the port is left open and the task reports `edge origin NOT fenced: ...`; apply the method again once the tunnel is healthy.
- Retrying after a failure is safe: a retry reuses the tunnel, DNS records and Access application created so far instead of making duplicates.

To check the port restriction, and to reopen the panel port from the host if the tunnel fails:

```bash
sudo nft list table inet felis_edge     # show the restriction
sudo nft delete table inet felis_edge   # reopen the panel port
```

The tunnel, its DNS records and the Access application live in your Cloudflare account and remain after Felis is uninstalled; see [Cleaning up Cloudflare](/en/operations/uninstall#cloudflare-cleanup).

## Panel TLS certificate {#tls}

On the first installation the installer generates a self-signed certificate `/etc/felis/panel-tls.crt` with the key `/etc/felis/panel-tls.key`: RSA 2048, valid for 825 days, naming the operator console hostname, the panel hostname, `localhost`, `127.0.0.1` and the host IP. Every installer run applies this pair as the Secret `felis-api-tls`, which felis-api loads when it starts. When the files already exist, the installer does not generate new ones.

- With your own reverse proxy or Cloudflare Tunnel, public TLS terminates at the proxy or at Cloudflare; the self-signed certificate only secures the hop to felis-api.
- `felis domain set` reissues the installer's self-signed certificate for the new names and keeps the old one; a certificate from another issuer is left as it is, see [Changing the root domain](#change-domain).
- k3s's own certificates are separate from the panel certificate; for their renewal, see [k3s certificates](/en/operations/troubleshooting#k3s-certificates).

To use your own certificate, or to regenerate the self-signed one before it expires:

1. Write the PEM certificate and key to `/etc/felis/panel-tls.crt` and `/etc/felis/panel-tls.key` (key mode 0600). To have the installer generate a new self-signed pair instead, delete both files.
2. Re-run the installer, which updates the Secret `felis-api-tls`.
3. Restart felis-api so that it loads the new certificate:

   ```bash
   sudo k3s kubectl -n felis rollout restart deployment/felis-api
   ```

::: warning
While felis-api restarts, the panel and sign-in are briefly unavailable; players in game are not affected.
:::

## Changing the root domain {#change-domain}

The root domain is written into several places: the host and pod configuration files, the panel certificate, the Secret `felis-config` in both namespaces, the Secret `felis-api-tls`, the game proxy's `felis-link.properties`, the login space MinecraftServer's environment (`FELIS_ROOT_DOMAIN`, `FELIS_PANEL_HOSTNAME`), and the Cloudflare tunnel and DNS. `felis domain set` updates each place on the host in turn and then restarts what reads them; `felis domain check` reports each place on its own line. The installer keeps the installed domain: a re-run with a different `FELIS_ROOT_DOMAIN` stops and names this command.

Prerequisites:

- DNS records for `<root domain>`, `console.<root domain>`, `op.console.<root domain>` and `*.<root domain>` point to this host. The wildcard does not cover the third-level name `op.console.<root domain>`; give it a record of its own.
- A mail relay is configured, so that users whose passkeys stop working can sign in with an email code; see [Mail relay](/en/operations/monitoring#mail-relay).

Steps:

1. Review the plan. The command lists every place, its new value and the impact, and changes nothing:

   ```bash
   sudo felis domain set new.example.net
   ```

2. Apply the change:

   ```bash
   sudo felis domain set -yes new.example.net
   ```

3. Check the result. The command exits 1 while any place is behind:

   ```bash
   sudo felis domain check
   ```

In the panel, the same operations are under **Platform settings → Access and security** → **Access and domain** → **Root domain**: **Check current domain** and **Change domain**.

::: warning
Changing the root domain restarts the game proxy, which disconnects every player online. Servers are reached as `<name>.<new root domain>`, and the old addresses stop routing. Session cookies belong to the old hostnames, so every user signs in again; when the panel hostname changes, passkeys registered for the old hostname stop working, and the plan counts the passkeys affected.
:::

`felis domain set` keeps the following:

- A panel or operator console hostname set by hand in `[auth]` (any value other than `console.<root domain>` or `op.console.<root domain>`). To move it too, edit `/etc/felis/felis.host.toml` first, then run `set`.
- The other `[auth]` keys (`access_jwt_aud`, `client_ip_header`) and every other line of both configuration files. When a file cannot be changed line for line (a multi-line value, a quoted or dotted key), the command refuses and names what to fix.
- An operator's own certificate. The installer's self-signed certificate is reissued for the new names, and the old pair is saved as `*.pre-domain-<time>`; a certificate from another issuer that does not cover the new names stops the command before anything changes. Replace it with one that does, then run the command again.

What needs handling separately:

- **Cloudflare**: the tunnel routes and the Access application still carry the old names. After the change, re-run the Cloudflare step of `sudo felis setup`, or apply the Cloudflare Tunnel access method again in the panel; `felis domain check` compares the tunnel's hostnames with the new ones.
- **A game proxy on another host**: a remote `felis-link.properties` is outside this host's reach; `set` prints the three keys to put there.
- **The game proxy fingerprint**: the first installer re-run after the change restarts the proxy once more.

`set` is safe to repeat: a second run changes only what is still behind, and the same holds after an interruption. When the game proxy started before `felis-link.properties` last changed, `check` reports the proxy as behind; `sudo systemctl restart felis-velocity` clears it.

## Rotating credentials {#rotate-credentials}

`felis rotate-token` replaces one credential the installer generated and restarts what uses it. Rotate after a suspected leak, or when staff with host access leave.

```bash
sudo felis rotate-token velocity        # print what would be written and what it interrupts
sudo felis rotate-token -yes velocity   # rotate
```

Every rotation writes the new value to `/etc/felis/secrets.env` first. If a later step fails, re-running the installer puts the new value everywhere. The old value stops working as felis-api (or the registry) restarts; a caller still presenting it is turned away until it has the new one.

| Kind | Panel name | Replaces | Interrupts |
| --- | --- | --- | --- |
| `ops` | Operations token | The token `felis backup-now` uses, Secret `felis-ops-token` | felis-api restarts |
| `velocity` | Proxy token | The game proxy's token: Secret `felis-service-token` and `service-token` in the host proxy's `felis-link.properties` | felis-api restarts, pausing the panel, sign-in and the proxy's calls for a few seconds; the proxy re-reads its file and keeps its players |
| `limbo` | Login space token | The login space's token `felis-limbo-token` and its copy in the `minecraft` namespace | felis-api restarts, then the login space, disconnecting the players in it |
| `build` | Build token | The build jobs' token `felis-build-token` and its copy in the build namespace | felis-api restarts; a build fetching its context at that moment fails and can be started again |
| `registry` | Registry credentials | The registry's platform, build and prune write tokens: Secret `felis-registry-auth` and the build jobs' `felis-registry-push` | The registry restarts (a push at that moment fails, a pull retries), then felis-api |
| `forwarding` | Forwarding secret | The Velocity forwarding secret: `/opt/felis/velocity/forwarding.secret` and the Secret `felis-forwarding-secret` in both namespaces | Every running server saves its world and restarts, and the game proxy restarts: every player online is disconnected |
| `db` | Database password | The database role's password: the role in felis-postgres, `[database] url` in `felis.host.toml` and `felis.pod.toml`, and the Secret `felis-config` in both namespaces | felis-api restarts; a backup, restore or file job that connects in those seconds fails and can be run again |

In the panel, the same operation is under **Platform settings → Access and security** → **Credential rotation**: select **Rotate** next to the credential, confirm the impact, and confirm your identity.

::: warning
Rotating `forwarding` restarts every running server and the game proxy, disconnecting every player online. Do it at a quiet hour.
:::

Notes on individual kinds:

- **velocity**: the rotation waits for the proxy's log line `Felis: service-token reloaded from … (fingerprint <12 hex digits>)`. A proxy that has not logged it within 60 seconds of felis-api's restart (a plugin from an earlier release) is restarted, which disconnects everyone online. The file keeps its modification time, so `felis domain check` does not report the proxy as behind. A proxy on another host is left alone: set `service-token` in its `felis-link.properties` to the value in the Secret `felis/felis-service-token`, and it takes it within a few seconds.
- **forwarding**: a server whose world a backup, restore or file change holds is left running and named in the plan and the output; players cannot join it until it restarts, so stop and start it from the panel once that work finishes. The next installer run restarts the proxy once more. A proxy on another host needs the value of the Secret `felis/felis-forwarding-secret` in its forwarding secret file, and a restart.
- **db**: the password reaches PostgreSQL as a SCRAM-SHA-256 verifier, never as text a failed statement could log. The configuration copies change only after a connection with the new password succeeds; when it fails, the command stops and says so, and an installer re-run sets the password from `secrets.env` in the role and every copy. An external database the installer does not run (`[database] deployment` unset) is refused: change its password where it runs, then in each copy's `[database] url`. `felis.pod.toml` must be a file of its own, since the pods reach the database at another address.

## Emergency access {#break-glass}

`sudo felis break-glass` opens a root-only, full-screen console that works directly on the database and depends on neither the panel nor web sign-in. It is for local recovery when no Owner can sign in; use it only in an emergency.

The console offers these operations:

- **Provision or reset the Owner account**: creates or resets the Owner account and turns local session sign-in on.
- **Add an Operator account**: adds another admin account.
- **Halt a running server**: stops one running server.
- **Back up a world now (Sync)**: backs up one world now.

When no staff account exists yet, the console goes straight to creating the first Owner. When one exists, the console first asks which Admin or Owner is breaking the glass and mails a six-digit code to that account's verified address through the same relay as sign-in codes (the relay saved in the panel when the database answers, otherwise `[smtp]` in `felis.toml`). The code is valid for 10 minutes and five wrong entries end it; it is sent even while k3s is down, and it does not count against the API's mail budget. The mail names the host and the OS user that asked.

Only the right code records the run as a `recovery` attributed to that account. Every other outcome (no such account, no verified address, no usable relay, a refused mail, an expired code or five wrong entries, or skipping at the code prompt) requires typing `OVERRIDE` to continue, and the audit record states why. Esc on either screen starts over with a new code.

After the Owner is created or reset, the console prints a one-time setup URL on exit; open it in a browser to verify the email address and register a passkey. The operator console address is printed after it.

The audit records are `break_glass.recovery`, `break_glass.root_override` or `break_glass.operator_create` (a new admin), with the source `break-glass`. Only a run a code proved has `verified` set to true, together with `verified_by: email_otp` and `code_sent_to`; an `OVERRIDE` record carries `otp_skipped` (`unknown_admin`, `no_verified_email`, `no_relay`, `send_failed`, `code_expired`, `code_rejected`, `operator_skipped`) and, where something failed, `otp_skip_detail`. Root can edit these records afterwards, so they record attribution without proving it. To list recent emergency runs:

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c "
  SELECT created_at, action, actor, payload->>'verified' AS verified,
         payload->>'otp_skipped' AS skipped, payload->>'otp_skip_detail' AS detail
  FROM audit_logs WHERE source = 'break-glass' ORDER BY created_at DESC LIMIT 20;"
```

For other sign-in problems, such as refused sign-ins and locked email codes, see [Sign-in problems](/en/operations/troubleshooting#sign-in-problems).
