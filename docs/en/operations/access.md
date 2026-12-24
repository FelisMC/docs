---
title: Domains and HTTPS
description: Set a domain for the panel and the game servers, get a certificate that browsers trust, and what to do before and after changing the domain.
---

# Domains and HTTPS {#access}

After installation, the panel is available at `https://<public IP>:30443` with a self-signed certificate. Once a **root domain** is set, the panel and each game server have a hostname of their own. With another **access method**, the panel uses a certificate that browsers trust. Both are set under **Platform settings → Access and security → Access and domain**.

## Access methods {#access-methods}

Felis itself provides only a self-signed certificate and does not request certificates from a certificate authority. For a trusted certificate, use a reverse proxy or Cloudflare Tunnel:

| Access method | Panel address | Certificate | Ports open to the internet | Suitable for |
| --- | --- | --- | --- | --- |
| Direct access (default) | `https://console.<root domain>:30443` | Self-signed; browsers show a warning | 25565, 30443 | Testing, or a panel used by only a few people |
| Own reverse proxy | `https://console.<root domain>` | Requested by the reverse proxy; trusted | 25565, 80, 443 | A domain is available; Caddy is recommended |
| Cloudflare Tunnel | `https://console.<root domain>` | Provided by Cloudflare; trusted. The admin console [needs a certificate of its own](#cloudflare-certificate) | 25565 | The domain is managed by Cloudflare, or ports 80 and 443 are not available |

None of these methods affects how players join. Game connections always go directly to port 25565 of the host.

When the panel is opened with a self-signed certificate or by IP address, browsers do not allow a passkey to be registered. Other sign-in methods are not affected.

### The two addresses of the panel {#panel-hostnames}

| Name | Default hostname | Used by |
| --- | --- | --- |
| Panel | `console.<root domain>` | Owners and collaborators of servers; all users in Community hosting. The sign-in page shows **Team operations console** (default) or **Player console** (Community hosting). |
| Admin console | `op.console.<root domain>` | The Owner and admins. The sign-in page shows **Operator console**. |

Management features work only in the admin console. At the panel address, they are refused for lack of permission. Until a root domain is set, both use `https://<host address>:30443`.

## Setting or changing the root domain {#change-domain}

::: warning All users must sign in again after a change
Changing the root domain restarts the panel and the game proxy, disconnects all online players, and makes existing passkeys unusable. Server addresses change to `<name>.<new root domain>`, and the old addresses stop working.
:::

### Before the change {#before-change-domain}

1. **Add the DNS records.** Point `<root domain>`, `*.<root domain>`, `console.<root domain>` and `op.console.<root domain>` to the public IP address of the host; see [Domain](/en/guide/requirements#dns).
2. **Prepare a sign-in method that does not depend on passkeys.** The Owner and every admin select **Configure TOTP** under **Account → Authenticator and password** and enable it. The Owner should also set a password.
3. **Try this sign-in method.** In a private window of the browser, sign in once with **Sign in with authenticator (TOTP)** or **Sign in with password**.

::: danger An e-mail code cannot replace step 2
As long as a passkey is stored in the account of the Owner or an admin, that account cannot sign in with an e-mail code, even if the passkey no longer works because it belongs to the old domain. An account that has only a passkey and an e-mail address is locked out after the change.
:::

### The change {#set-domain}

1. Open **Platform settings → Access and security** and find the root domain under **Access and domain**.
2. Select **Set domain** or **Change domain**, enter the new root domain and confirm.
3. Wait until the task has finished, then sign in again at the new address.

The same change can be made on the host:

```bash
sudo felis domain set -yes example.com
```

Without `-yes`, the command only shows what would be changed. The command line does not check whether the current accounts can sign in at the new address.

### After the change {#after-change-domain}

1. Sign in to the new admin console with TOTP or a password. Under **Account → Passkeys**, delete the old passkeys and register new ones.
2. Select **Check current domain** and make sure that everything uses the new domain.
3. Update the other places that contain the domain:
   - **Own reverse proxy**: change the site names to the new `console` and `op.console` hostnames and get a new certificate.
   - **Cloudflare**: update the two public hostnames and the Access application, then apply the access method in the panel again.
   - **Own certificate**: replace it with a certificate for the new domain; see [Using a custom certificate](#own-certificate).
4. Announce the new server addresses to the players.

### Locked out after changing the domain {#locked-out-after-change}

| Account that cannot sign in | What to do |
| --- | --- |
| Owner | Run `sudo felis break-glass` on the host to reset the sign-in methods; see [Recovering Owner access](/en/operations/owner-recovery) |
| Admin | The Owner opens the account under **Users** and selects **Create link** or **Unbind passkeys** |
| Regular user | Use an e-mail code, or run `/link` in the game to get a binding code |

The old domain can also be restored with `sudo felis domain set -yes <old root domain>`. The old passkeys then work again.

## Addresses without a domain {#no-domain}

Without a domain, players who join by IP address can only enter the one server chosen in the **Player entry policy**; see [Default server](/en/guide/player-entry#single-server). To give each server its own address, the public service nip.io can be used: `<any name>.203.0.113.10.nip.io` always resolves to `203.0.113.10`, without registration or DNS records.

1. Prepare the sign-in methods as described in [Before the change](#before-change-domain).
2. Set the root domain to `<public IP>.nip.io`, for example `203.0.113.10.nip.io`. The same change can be made on the host:

   ```bash
   sudo felis domain set -yes 203.0.113.10.nip.io
   ```

The address of a server is then `<server name>.203.0.113.10.nip.io`, and the address of the panel is `https://console.203.0.113.10.nip.io:30443`. The certificate is still self-signed.

nip.io is operated by a third party. If the service is interrupted, or the IP address of the host changes, these addresses stop working. For long-term use, registering a domain is recommended.

## Getting a certificate with a reverse proxy {#reverse-proxy}

The following steps use Caddy, which requests and renews the certificate automatically.

1. [Set the root domain](#change-domain) and make sure that the `console` and `op.console` hostnames resolve to the host.
2. Allow 80/tcp and 443/tcp in the security group and the firewall.
3. [Install Caddy](https://caddyserver.com/docs/install) on the host and set the content of `/etc/caddy/Caddyfile` to:

   ```text
   console.example.com, op.console.example.com {
       reverse_proxy https://127.0.0.1:30443 {
           transport http {
               tls_insecure_skip_verify
           }
           header_up Host {host}
       }
   }
   ```

4. Run `sudo systemctl reload caddy`, open `https://op.console.example.com` in a browser, and make sure that there is no certificate warning.
5. Open **Platform settings → Access and security**, change **Access method** to **Own reverse proxy**, select **Apply access method** and confirm.
6. Close 30443/tcp in the security group and the firewall, so that nobody can bypass the reverse proxy and forge a client address.

nginx or Traefik must meet these requirements:

- The upstream is `https://127.0.0.1:30443`, and the certificate of the upstream is not verified.
- The `Host` header is passed on unchanged.
- The client address is appended to `X-Forwarded-For`.
- Large request bodies are allowed. Files are uploaded in chunks of up to 32 MiB, so `client_max_body_size` must be raised accordingly in nginx.

If the reverse proxy runs on another machine or behind a CDN, enter its outgoing addresses or CIDR ranges under **Additional trusted proxy addresses**. Otherwise all visitors appear with the same address, and the sign-in rate limit applies to all of them together.

## Using Cloudflare Tunnel {#cloudflare}

The tunnel connector runs in the cluster and connects to Cloudflare itself, so the panel needs no port open to the internet.

### Connecting the tunnel {#cloudflare-panel}

1. [Set the root domain](#change-domain). The records `<root domain>` and `*.<root domain>`, which are used by the game, must still point directly to the host, with the proxy turned off in Cloudflare (DNS only).
2. In Cloudflare Zero Trust → Networks → Tunnels, create a remotely managed tunnel and copy its token.
3. Add a public hostname for each of `console.<root domain>` and `op.console.<root domain>`. Set the service to `https://felis-api.felis.svc.cluster.local:443` and turn on No TLS Verify in the TLS settings.
4. Prepare a certificate for `op.console.<root domain>`; see [Cloudflare certificates](#cloudflare-certificate). Open `https://op.console.<root domain>` in a browser and make sure that there is no certificate error. An error page from Cloudflare is normal at this point, because the tunnel is not connected yet.
5. Open **Platform settings → Access and security**, change **Access method** to **Cloudflare Tunnel**, enter the **Cloudflare Tunnel token**, select **Apply access method** and confirm.

The connector must reach Cloudflare within 2 minutes. Otherwise the task fails and the access method stays as it was. In that case, check the token, and whether the host can reach port 7844 of Cloudflare. Once the connection is established, Felis closes port 30443, and the panel can be reached only through the tunnel.

The token must be entered again each time this access method is applied.

### Cloudflare certificates {#cloudflare-certificate}

The free certificate of Cloudflare (Universal SSL) covers only the domain itself and its first-level subdomains, such as `example.com` and `console.example.com`. `op.console.example.com` is a second-level subdomain. Without another certificate, browsers show `ERR_SSL_VERSION_OR_CIPHER_MISMATCH`. Use one of these methods:

- Buy Advanced Certificate Manager in Cloudflare, and order a certificate for `op.console.<root domain>` or turn on Total TLS.
- Use another domain that is not used by the game. Enter that domain, for example `example.net`, under **Panel hostname** and `op.example.net` under **Admin console hostname**, and add the public hostnames with these two names.

If the root domain is itself a subdomain, such as `mc.example.com`, the free certificate does not cover `console.mc.example.com` either.

To avoid buying a certificate, a [reverse proxy](#reverse-proxy) can be used instead. Caddy requests certificates for both hostnames free of charge.

### Protecting the admin console with Access {#cloudflare-access}

Adding Cloudflare Access to the admin console is recommended, so that visitors must pass an identity check before they see the sign-in page:

1. In Cloudflare Zero Trust → Access → Applications, add a self-hosted application with the domain `op.console.<root domain>`.
2. Add an Allow policy that admits only the e-mail addresses of the admins.
3. Copy the AUD tag of the application. Enter it under **Access application audience (AUD) tag** and enter the team domain, for example `your-team.cloudflareaccess.com`, under **Access team domain**. Enter the token again and apply the access method.

Once both fields are set, Felis refuses requests that have not passed this Access application. Before applying the settings, make sure that the domain of the Access application is correct. Otherwise admins cannot reach the admin console.

The tunnel, the DNS records and the Access application are stored in the Cloudflare account. After Felis has been uninstalled, they must be removed manually; see [Cleaning up Cloudflare](/en/operations/uninstall#cloudflare-cleanup).

## Using a custom certificate {#own-certificate}

With direct access, the self-signed certificate can be replaced with a custom one. It must be in PEM format and cover both `console.<root domain>` and `op.console.<root domain>`.

1. Store the certificate and the private key:

   ```bash
   sudo k3s kubectl -n felis create secret tls felis-api-tls \
     --cert=panel.crt --key=panel.key --dry-run=client -o yaml \
     | sudo k3s kubectl apply -f -
   ```

2. Restart the panel to load the certificate. The panel is briefly unavailable, and players in the game are not affected:

   ```bash
   sudo k3s kubectl -n felis rollout restart deployment/felis-api
   ```

Repeat these steps before the certificate expires. For automatic renewal, use a [reverse proxy](#reverse-proxy).

## Switching the access method {#change-access-method}

Under **Platform settings → Access and security → Access and domain**, choose the new access method, fill in **Panel hostname** and **Admin console hostname**, select **Apply access method** and confirm. The panel restarts, and its address may change. If the admin console gets a new hostname, complete the steps in [Before the change](#before-change-domain) first.

After a switch from Cloudflare Tunnel to another method, Felis removes the tunnel connector and opens the port of the panel again. Look up the port number with the following command and allow it in the firewall:

```bash
sudo k3s kubectl -n felis get svc felis-api
```

The port may differ from the previous 30443. To return to 30443, run the install command again with the version that is installed.

## Reference {#access-reference}

### Rules for custom hostnames {#hostname-rules}

The hostname of the admin console must be below the hostname of the panel, for example `op.play.example.com` for `play.example.com`. Passkeys are registered for the panel hostname and work only on that hostname and the names below it. The panel therefore refuses combinations such as `play.example.com` and `admin.example.com`.

If the two hostnames have their default values, they change together with the root domain. Values that were set manually are kept. Once a root domain is set, the IP address opens only the panel, without the management features, unless the root domain contains this IP address, as in `<IP>.nip.io`.

### Panel links {#panel-links}

The panel links that Felis sends to players depend on the access method. With direct access they contain the port, for example `https://console.<root domain>:30443`. With a reverse proxy or Cloudflare Tunnel they have no port. This applies to the login space, `/link`, `/felis web`, `/felis migrate` and notification e-mails.

### Client addresses {#client-address}

The sign-in rate limit counts by client address. Where the address comes from depends on the access method:

| Access method | Source of the client address |
| --- | --- |
| Direct access | The peer address of the TCP connection |
| Own reverse proxy | The first address in `X-Forwarded-For`, from right to left, that is not a trusted proxy. The host and the cluster nodes are always trusted. |
| Cloudflare Tunnel | `CF-Connecting-IP` |

### Self-signed certificate {#tls}

The self-signed certificate is created during the first installation, is valid for 10 years, and is stored in the Secret `felis-api-tls`. It is kept during upgrades and reinstallation. After a change of the domain, Felis issues a new one for the new domain. A custom certificate is never changed; if it does not cover the new domain, the task log asks you to replace it.

The certificates of k3s itself are separate from the certificate of the panel; see [k3s certificates are about to expire](/en/operations/troubleshooting#k3s-certificates).
