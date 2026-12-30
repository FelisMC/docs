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
| Cloudflare Tunnel | `https://console.<root domain>` | Provided by Cloudflare; trusted. For the hostnames it covers, see [Cloudflare certificates](#cloudflare-certificate) | 25565 | The domain is managed by Cloudflare, or ports 80 and 443 are not available |

::: info Hosts in mainland China
With a cloud server in mainland China, the domain needs an ICP filing first, whichever port is used. Cloud providers may block a domain without one: Caddy cannot obtain a certificate, pages do not open, or connections are reset. Until the filing is complete, leave the root domain unset, open the panel at `https://<public IP>:30443`, and let players join by IP address.

If the internet provider blocks ports 80 and 443, use direct access or Cloudflare Tunnel.
:::

None of these methods affects how players join. Game connections always go directly to port 25565 of the host.

When the panel is opened with a self-signed certificate or by IP address, browsers do not allow a passkey to be registered. Other sign-in methods are not affected.

### The two addresses of the panel {#panel-hostnames}

| Name | Default hostname | Used by |
| --- | --- | --- |
| Panel | `console.<root domain>` | Owners and collaborators of servers; all users in Community hosting. The sign-in page shows **Team operations console** (default) or **Player console** (Community hosting). |
| Admin console | `op.console.<root domain>`, or `op-console.<root domain>` when connected through Cloudflare Tunnel | The Owner and admins. The sign-in page shows **Operator console**. |

The hostname in use is shown as **Admin console hostname** under **Platform settings → Access and security** and can be changed there; see [Rules for custom hostnames](#hostname-rules). Wherever this documentation says `op.console.<root domain>`, it means this hostname.

Management features work only in the admin console. At the panel address, they are refused for lack of permission. Until a root domain is set, both use `https://<host address>:30443`.

## Setting or changing the root domain {#change-domain}

::: warning All users must sign in again after a change
Changing the root domain restarts the panel and the game proxy, disconnects all online players, and makes existing passkeys unusable. Server addresses change to `<subdomain>.<new root domain>`, and the old addresses stop working.

If the platform has several servers and the lobby is not enabled, players who join by IP address or by the root domain need a default server once a root domain is set; without one, they are refused. If no default server has been chosen yet, the confirmation dialog offers **Default destination (optional)**, with the server these players enter at present already selected; see [Default server](/en/guide/player-entry#single-server).
:::

### Before the change {#before-change-domain}

1. **Add the DNS records.** Point `<root domain>`, `*.<root domain>`, `console.<root domain>` and `op.console.<root domain>` to the public IP address of the host; see [Domain](/en/guide/requirements#dns). With the DNS of Cloudflare, set the records to **DNS only**. If the panel is connected through Cloudflare Tunnel, add only the records for `<root domain>` and `*.<root domain>`. The hostnames of the panel and the admin console are added in the tunnel as published applications; delete existing DNS records with the same names first. See [Connecting the tunnel](#cloudflare-panel).
2. **Prepare a sign-in method that does not depend on passkeys.** The Owner and every admin select **Set up authenticator app** under **Account → Authenticator and password** and enable it. The Owner should also set a password.
3. **Try this sign-in method.** In a private window of the browser, sign in once with **Sign in with authenticator (TOTP)** or **Sign in with the owner password**.

::: warning When an e-mail code can replace step 2
After the change, the Owner and admins can also sign in with an e-mail code, provided that the e-mail address of the account is verified and the [mail service](/en/guide/platform-settings#mail-relay) is set up. An account that has only a passkey is locked out after the change.

The panel refuses the change if the account that makes it would have no way to sign in afterwards. The sign-in methods of other admins are not checked.
:::

### The change {#set-domain}

1. Open **Platform settings → Access and security** and find the root domain under **Access and domain**.
2. Enter the new root domain and select **Set domain** or **Change domain**.
3. If the dialog shows **Default destination (optional)**, choose the server for players who join by IP address or by the root domain, or choose to set no default, then confirm.
4. Wait until the task has finished, then sign in again at the new address.

The same change can be made on the host:

```bash
sudo felis domain set -yes example.com
```

To choose the default server at the same time, add `-default-server <server>` before the domain. Without `-yes`, the command only shows the effects, the new addresses of the panel and the admin console, and the command that restores the old domain. The command line checks neither whether the names resolve nor whether the current account can sign in at the new address.

Once set, the root domain can be changed but not removed.

### After the change {#after-change-domain}

1. Sign in to the new admin console with TOTP, a password or an e-mail code. Its address is `https://op.console.<root domain>:30443` by default, without the port when a reverse proxy or Cloudflare Tunnel is used. Under **Account → Passkeys**, register a new passkey and delete those marked "Registered under another domain".
2. Select **Check current domain** and deal with the items marked `warn` in the log. The DNS line lists the addresses that the names resolve to; `<root domain>` and `*.<root domain>` must point to the public IP address of the host.
3. Update the other places that contain the domain:
   - **Own reverse proxy**: change the site names to the new hostnames of the panel and the admin console and get a new certificate.
   - **Cloudflare**: update the two published applications and the Access application, then apply the access method in the panel again.
   - **Own certificate**: replace it with a certificate for the new domain; see [Using a custom certificate](#own-certificate).
4. Announce the new server addresses to the players.

### Locked out after changing the domain {#locked-out-after-change}

| Account that cannot sign in | What to do |
| --- | --- |
| Any account with a verified e-mail address | If the mail service is set up, sign in with an e-mail code |
| Owner | Run `sudo felis break-glass` on the host to reset the sign-in methods; see [Recovering Owner access](/en/operations/owner-recovery) |
| Admin | The Owner opens the account under **Users** and selects **Create link** or **Unbind passkeys** |
| Regular user | Run `/link` in the game to get a binding code |

The old domain can also be restored with `sudo felis domain set -yes <old root domain>`. The old passkeys then work again.

If there was no root domain before and the panel uses direct access, run the following command, where `<IP>` is the IP address used to open the panel. The management features then work again at `https://<IP>:30443`:

```bash
sudo felis domain set -yes <IP>.nip.io
```

## Addresses without a domain {#no-domain}

Without a domain, all players who join by IP address enter the same server. This is the only server or, with several servers, the one chosen in the **Player entry policy**, or the one created first if none has been chosen; see [Default server](/en/guide/player-entry#single-server). If the [lobby](/en/guide/player-entry#lobby) is enabled and no default server has been chosen, players enter the lobby. To give each server its own address, the public service nip.io can be used: `<any name>.203.0.113.10.nip.io` always resolves to `203.0.113.10`, without registration or DNS records.

1. Prepare the sign-in methods as described in [Before the change](#before-change-domain).
2. Set the root domain to `<public IP>.nip.io`, for example `203.0.113.10.nip.io`. The same change can be made on the host:

   ```bash
   sudo felis domain set -yes 203.0.113.10.nip.io
   ```

The address of a server is then `<subdomain>.203.0.113.10.nip.io`, and the address of the panel is `https://console.203.0.113.10.nip.io:30443`. The certificate is still self-signed.

nip.io is operated by a third party. If the service is interrupted, or the IP address of the host changes, these addresses stop working. For long-term use, registering a domain is recommended.

## Getting a certificate with a reverse proxy {#reverse-proxy}

The following steps use Caddy, which requests and renews the certificate automatically.

1. [Set the root domain](#change-domain) and make sure that the `console` and `op.console` hostnames resolve to the host.
2. Allow 80/tcp and 443/tcp in the security group of the cloud provider and in the host firewall. The commands for the host firewall are as follows; skip them if no firewall is enabled:

   ::: code-group

   ```bash [firewalld (Rocky, CentOS, Fedora and others)]
   sudo firewall-cmd --permanent --add-service=http --add-service=https
   sudo firewall-cmd --reload
   ```

   ```bash [ufw (Ubuntu, Debian)]
   sudo ufw allow 80,443/tcp
   ```

   :::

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

4. Start Caddy and load the configuration:

   ```bash
   sudo systemctl enable --now caddy
   sudo systemctl reload caddy
   ```

   Open `https://op.console.example.com` in a browser and make sure that there is no certificate warning.
5. Open **Platform settings → Access and security**, change **Access method** to **Own reverse proxy**, select **Apply access method** and confirm.
6. Close 30443/tcp in the security group of the cloud provider, so that the panel can be reached only through the reverse proxy. If the reverse proxy runs on another machine, keep the port open to the address of that machine only. For a host in a home or office network, remove the forwarding of this port in the router. k3s forwards the port itself, so the rules of firewalld and ufw on the host have no effect on it.

nginx or Traefik must meet these requirements:

- The upstream is `https://127.0.0.1:30443`, and the certificate of the upstream is not verified.
- The `Host` header is passed on unchanged.
- The client address is appended to `X-Forwarded-For`.
- Large request bodies are allowed. Files are uploaded in chunks of up to 32 MiB, so `client_max_body_size` must be raised accordingly in nginx.
- For nginx on a host with SELinux enabled (the default on Rocky Linux, CentOS, Fedora and others), `sudo setsebool -P httpd_can_network_connect 1` has been run, which allows nginx to connect to the upstream.

The host and all cluster nodes are always trusted, including the first two addresses of the pod range of each node. Nodes added later are trusted within about a minute. If the reverse proxy runs on another machine or behind a CDN, enter its outgoing addresses or CIDR ranges under **Additional trusted proxy addresses**. Otherwise all visitors appear with the same address, and the sign-in rate limit applies to all of them together.

## Using Cloudflare Tunnel {#cloudflare}

The tunnel connector runs in the cluster and connects to Cloudflare itself, so the panel needs no port open to the internet.

### Connecting the tunnel {#cloudflare-panel}

1. [Set the root domain](#change-domain). Point `<root domain>`, `*.<root domain>` and `op.console.<root domain>` directly to the host, with the proxy turned off in Cloudflare (DNS only). The admin console stays at `op.console.<root domain>` until step 6 is complete.
2. In the Cloudflare dashboard, create a tunnel under Networking → Tunnels and copy its token from the Tunnel token card on the Overview tab. The install command shown there is not needed.
3. If a DNS record for `console.<root domain>` exists, delete it first; otherwise Cloudflare refuses to save the hostname. On the Routes tab of the tunnel, select Add route → Published application (formerly Public Hostname) and add one for each of `console.<root domain>` and `op-console.<root domain>`. Set Service URL to `https://felis-api.felis.svc.cluster.local:443`, and under Additional application settings → TLS turn on Disable TLS certificate verification (formerly No TLS Verify).
4. Open `https://op-console.<root domain>` in a browser and make sure that there is no certificate error. An error page from Cloudflare is normal at this point, because the tunnel is not connected yet.
5. Set up a [sign-in method that does not depend on passkeys](#before-change-domain). When the admin console moves from `op.console.<root domain>` to `op-console.<root domain>`, passkeys that are already registered stop working and must be registered again.
6. Open **Platform settings → Access and security** and change **Access method** to **Cloudflare Tunnel**. **Admin console hostname** changes to `op-console.<root domain>`. Enter the **Cloudflare Tunnel token**, select **Apply access method** and confirm.

The connector must reach Cloudflare within 2 minutes. Otherwise the task fails and the access method stays as it was. In that case, check the token, and whether the host can reach port 7844 of Cloudflare. Once the connection is established, Felis closes port 30443, and the panel can be reached only through the tunnel.

The whole install command can be pasted into **Cloudflare Tunnel token**; the panel takes the token from it. The token must be entered again each time this access method is applied. After a failed change, the form keeps the other values, but not the token.

### Cloudflare certificates {#cloudflare-certificate}

The free certificate of Cloudflare (Universal SSL) covers only the domain itself and its first-level subdomains, such as `example.com`, `console.example.com` and `op-console.example.com`. The following hostnames are at a lower level. Without another certificate, browsers show `ERR_SSL_VERSION_OR_CIPHER_MISMATCH` for them:

- `op.console.example.com`
- `console.mc.example.com` and `op-console.mc.example.com`, if the root domain is itself a subdomain such as `mc.example.com`

Use one of these methods:

- Change **Panel hostname** and **Admin console hostname** to names that the free certificate covers, and add the published applications with these two names. They must follow the [rules for custom hostnames](#hostname-rules). One example is another domain that the game does not use, with `example.net` and `op.example.net`.
- Buy Advanced Certificate Manager in Cloudflare, and order a certificate for the two hostnames or turn on Total TLS.
- Use a [reverse proxy](#reverse-proxy). Caddy requests certificates for both hostnames free of charge.

### Protecting the admin console with Access {#cloudflare-access}

Adding Cloudflare Access to the admin console is recommended, so that visitors must pass an identity check before they see the sign-in page:

1. In Cloudflare, open Zero Trust → Access controls → Applications and select Create new application → Self-hosted and private. Under Add public hostname, enter the hostname of the admin console, which is `op-console.<root domain>` by default.
2. Add an Allow policy that admits only the e-mail addresses of the admins.
3. Copy the Application Audience (AUD) Tag from the Additional settings of the application and enter it under **Access application audience (AUD) tag**. Enter the team domain from Zero Trust → Settings, for example `your-team.cloudflareaccess.com`, under **Access team domain**. Enter the token again and apply the access method.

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

Upgrades of Felis keep the certificate. A `helm rollback` to a revision installed by v0.1.0 restores the certificate of that time, and the custom certificate must then be stored again.

## Switching the access method {#change-access-method}

Under **Platform settings → Access and security → Access and domain**, choose the new access method, fill in **Panel hostname** and **Admin console hostname**, select **Apply access method** and confirm. The panel restarts, and its address may change. If the admin console gets a new hostname, complete the steps in [Before the change](#before-change-domain) first.

When a hostname changes, or when switching between direct access and another method, the game proxy restarts with the panel. All online players are disconnected and can rejoin shortly afterwards.

After a switch from Cloudflare Tunnel to another method, Felis removes the tunnel connector and opens the panel on port 30443 again. Before switching to direct access, allow 30443/tcp in the security group and the firewall. If another service in the cluster already uses this port, the task fails. After the switch, change the DNS records of the panel and admin console hostnames in Cloudflare from the tunnel to the public IP address of the host, with the proxy turned off (DNS only). Otherwise the panel cannot be opened at these two hostnames.

Browsers that have opened the panel with a trusted certificate may refuse the self-signed one without an option to continue. Before switching to direct access, [install your own certificate](#own-certificate) or use another browser.

If the reverse proxy or Cloudflare Tunnel no longer works and the panel cannot be opened, switch to direct access on the host:

```bash
sudo felis access local -yes
```

The command prints the new address of the admin console. If the DNS records of the domain do not point to the host yet, add the line from the output to the hosts file of the device running the browser, then open the address; see [`felis access`](/en/reference/cli#access).

If a change fails, Felis restores the previous access method and tunnel token. If a change is interrupted by a restart of the panel or a power failure, Felis settles it within about a minute after it is running again: if the new settings had not been saved yet, the previous access method is restored; otherwise the change is completed and the previous way in is closed.

## Reference {#access-reference}

### Rules for custom hostnames {#hostname-rules}

The hostname of the admin console must meet one of these conditions. The panel refuses other combinations:

- It is the same as the hostname of the panel or below it, for example `op.play.example.com` for `play.example.com`.
- It is under the root domain together with the hostname of the panel, for example `admin.example.com` and `play.example.com` with the root domain `example.com`.

Enter internationalized domain names in their `xn--` form, including the top-level domain.

Passkeys work only on the domain they are registered for and the names below it. In the first case, this is the hostname of the panel; in the second case, it is the root domain. When the hostnames change, passkeys stay on their previous domain as long as it covers both new hostnames. For example, after the admin console has returned from `op-console.<root domain>` to `op.console.<root domain>`, passkeys remain registered for the root domain. If a change moves passkeys to another domain, existing passkeys stop working.

If the two hostnames have their default values, they change together with the root domain. Values that were set manually are kept. With direct access, clearing one restores the default; with a reverse proxy or Cloudflare Tunnel, **Admin console hostname** must not be empty. Once a root domain is set, the IP address opens only the panel, without the management features, unless the root domain contains this IP address, as in `<IP>.nip.io`.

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

The self-signed certificate is created during the first installation, is valid for 10 years, and is stored in the Secret `felis-api-tls`. It covers the panel and admin console hostnames, the public IP address and the IP addresses of the controllers. It is kept during upgrades and reinstallation. After a change of the domain, or when the panel starts and one of these addresses has changed, Felis issues a new certificate, which browsers ask to accept again. A custom certificate is never changed; if it does not cover the new domain, the task log asks you to replace it.

The certificates of k3s itself are separate from the certificate of the panel; see [k3s certificates are about to expire](/en/operations/troubleshooting#k3s-certificates).
