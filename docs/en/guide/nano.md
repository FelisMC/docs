---
title: Felis-nano
description: Login control for a self-managed Velocity network, with multiple authentication sources, accounts, a panel and in-game commands.
---

# Felis-nano {#nano}

Felis-nano is the minimal form of Felis and handles login control only. The operator keeps managing the servers, the routing and the proxy configuration; Felis-nano provides login through multiple authentication sources, the account system and the management panel. It suits an existing Velocity network that adopts Felis's authentication sources and account management without moving its servers. Felis-nano is deployed with Docker Compose and needs no k3s.

## Scope {#scope}

| Area | Contents |
| --- | --- |
| Login | Mojang accounts and third-party Yggdrasil authentication sources side by side. Player UUIDs are derived as on the full platform; see [Authentication sources](/en/guide/player-entry#auth-sources). |
| Accounts | Panel sign-in (passkey, authenticator app, Owner password, e-mail code, in-game approval), game account linking, session management, API keys and connections for [AI tools (MCP)](/en/guide/mcp). |
| Administration | User management, authentication sources, the audit log, mail delivery, the default interface language and the panel's appearance. |
| In-game commands | `/link`, `/felis web` and `/felis web op approve <code>`. |

Felis-nano does not include server management, the lobby and login space, backups, image builds, account migration or k3s. In Felis-nano mode the proxy plugin does not take over routing and registers neither the server commands nor `/invite`.

## Components {#components}

The deployment file is [`deploy/nano/docker-compose.yml`](https://github.com/FelisMC/Felis/blob/main/deploy/nano/docker-compose.yml) in the repository, with three services:

| Service | Description |
| --- | --- |
| `postgres` | PostgreSQL 18. The database and the role are both `felis`; the data is kept in the Docker volume `felis-nano-pg` and is reachable only inside the Compose network. |
| `migrate` | Runs the database migrations at every start, then exits. |
| `felis-nano` | Starts once the migrations succeed. The internal port 8081 (HTTP) serves the `hasJoined` endpoint and the proxy plugin's API and is bound to `127.0.0.1` on the host; the panel port 8443 (HTTPS) serves the panel. |

The container runs as UID 65532 and mounts `felis.toml` and the `certs/` directory from the deployment directory. The operator's Velocity also needs the proxy plugin `felis-velocity.jar`, running with `mode=nano`.

## Requirements {#requirements}

- A Linux host with Docker Engine and Compose v2, on x86_64 or aarch64. Felis-nano has no memory minimum.
- The Velocity proxy runs with `online-mode` enabled. Velocity 4 requires Java 25.
- The proxy's host can reach Felis-nano's internal port.
- A TLS certificate covering the panel hostnames `console.<root domain>` and `op.console.<root domain>`. Without a trusted certificate, a self-signed one can be used at first. Step 4 of [Installation](#install) shows how to create it, and [Owner setup](#owner) lists the sign-in methods it allows.

## Installation {#install}

1. Create the deployment directory and download the deployment file:

   ```bash
   sudo mkdir -p /opt/felis-nano/certs && cd /opt/felis-nano
   sudo curl -fsSLO https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/nano/docker-compose.yml
   ```

2. Create `.env` in the deployment directory with the following variables. Compose reads the file at start; its mode should be `0600`:

   ```ini
   FELIS_TAG=latest
   FELIS_DB_PASSWORD=<random string>
   FELIS_SERVICE_TOKEN=<random string>
   FELIS_FACTOR_KEY=<random string of at least 32 characters>
   ```

   Random strings can be generated with `openssl rand -hex 32`. If the `[smtp]` section of the [configuration file](#configuration) has a user name, also add `FELIS_SMTP_PASSWORD` with the password of the mail service. See [Deployment variables](#variables) for what each variable means.

3. Create `felis.toml`. The password in the database URL is the same as `FELIS_DB_PASSWORD`, and the hostname is `postgres`:

   ```toml
   [server]
   root_domain = "mc.example.com"

   [database]
   url = "postgres://felis:<FELIS_DB_PASSWORD>@postgres:5432/felis?sslmode=disable"
   ```

   See [Configuration file](#configuration) for the other optional sections.

4. Put the panel certificate and private key in `certs/tls.crt` and `certs/tls.key`. The certificate must cover `console.<root domain>` and `op.console.<root domain>`.

   Without a certificate, create a self-signed one in the deployment directory, replacing the domain with your own:

   ```bash
   sudo openssl req -x509 -newkey rsa:2048 -nodes -days 825 \
     -keyout certs/tls.key -out certs/tls.crt \
     -subj "/CN=console.mc.example.com" \
     -addext "subjectAltName=DNS:console.mc.example.com,DNS:op.console.mc.example.com"
   ```

5. Give the files holding secrets to the container user:

   ```bash
   sudo chown 65532:65532 felis.toml certs/tls.key
   sudo chmod 600 felis.toml certs/tls.key .env
   ```

6. Start the services:

   ```bash
   sudo docker compose up -d
   ```

   `felis-nano` starts once `migrate` has finished the migrations. Check the state with `sudo docker compose ps -a` and `sudo docker compose logs felis-nano`.

7. Get the Owner's setup link; see [Owner setup](#owner).

### Deployment variables {#variables}

| Variable | Description |
| --- | --- |
| `FELIS_TAG` | Tag of the image `ghcr.io/felismc/felis`. `latest` is the newest release and `dev` the development channel. Production deployments should pin a specific version tag, optionally written as `tag@sha256:<digest>`. |
| `FELIS_DB_PASSWORD` | Password of the `felis` role in PostgreSQL, also written into the database URL in `felis.toml`. |
| `FELIS_SERVICE_TOKEN` | Token the proxy plugin uses for the internal API; the same as `service-token` in the plugin settings. Required: when it is unset, `docker compose` reports an error and starts no service. |
| `FELIS_FACTOR_KEY` | Key that encrypts account verification factors, at least 32 characters. Do not change it once set. |
| `FELIS_SMTP_PASSWORD` | Password for the mail service in the `[smtp]` section of `felis.toml`. Needed only if the mail service requires a login. |

After editing `.env`, run `sudo docker compose up -d` to apply it; `restart` keeps the previous variables.

### Ports {#ports}

| Port | Default binding | Purpose |
| --- | --- | --- |
| 8081/tcp | `127.0.0.1` | The `hasJoined` endpoint and the proxy plugin's API (HTTP) |
| 8443/tcp | All addresses | The panel (HTTPS) |

::: warning
The `hasJoined` endpoint takes no token, so open the internal port to the proxy alone. When the proxy runs on another host, change `127.0.0.1:8081:8081` in `docker-compose.yml` to the host's private address, for example `10.0.0.5:8081:8081`, and allow only the proxy's address to reach that port.

Docker forwards the port itself, so the rules of firewalld and ufw on the host have no effect on it. Restrict the source in the security group of the cloud provider, or run this on the Felis-nano host:

```bash
sudo iptables -I DOCKER-USER -p tcp -m conntrack --ctdir ORIGINAL \
  --ctorigdstport 8081 ! -s <proxy address> -j DROP
```

The rule is lost when the host restarts and must be added again.
:::

## Connecting the proxy {#proxy}

1. Download `felis-velocity.jar` of the same version as the image from [GitHub Releases](https://github.com/FelisMC/Felis/releases) and copy it into Velocity's `plugins/` directory. When `FELIS_TAG` is `dev`, the file comes from the proxy image of the same channel. The following commands save it to the current directory:

   ```bash
   sudo docker pull ghcr.io/felismc/felis-velocity:dev
   id=$(sudo docker create ghcr.io/felismc/felis-velocity:dev)
   sudo docker cp "$id:/opt/velocity/plugins/felis-velocity.jar" .
   sudo docker rm "$id"
   ```

2. Create `plugins/felis-link/felis-link.properties` with mode `0600`, readable by the proxy's user only:

   ```properties
   mode=nano
   api-base-url=http://127.0.0.1:8081
   service-token=<FELIS_SERVICE_TOKEN>
   panel-hostname=console.mc.example.com
   admin-hostname=op.console.mc.example.com
   panel-port=8443
   ```

3. Add this JVM option to the proxy's start command, between `java` and `-jar`:

   ```text
   -Dmojang.sessionserver=http://127.0.0.1:8081/session/minecraft/hasJoined
   ```

   When the internal port is on another host, replace both addresses with the private address of the Felis-nano host.
4. Make sure `velocity.toml` has `online-mode = true`, then restart the proxy. The line `Felis-nano: sign-in only` in the proxy's log shows that the plugin runs in Felis-nano mode.

Plugin settings:

| Setting | Description |
| --- | --- |
| `mode` | Always `nano`. The plugin registers the login commands only; servers and routing follow the proxy's own configuration. |
| `api-base-url` | Address of Felis-nano's internal port. |
| `service-token` | The same as `FELIS_SERVICE_TOKEN`. |
| `panel-hostname`, `admin-hostname` | Panel hostnames shown in in-game messages. |
| `panel-port` | Public port of the panel. Set `443` when a reverse proxy serves the panel on port 443. |

Players of a third-party authentication source start their client through [authlib-injector](https://github.com/yushijinhun/authlib-injector), pointed at that source's site. Authentication sources are added on the panel's **Authentication sources** page; see [Authentication sources](/en/guide/player-entry#auth-sources).

## Owner setup {#owner}

Run the following command for the setup link, which is valid for 30 minutes. Append `-public-port <port>` when the panel's public port is not 8443:

```bash
sudo docker compose exec -u 0 felis-nano felis nano setup
```

Once the Owner has completed setup, the command prints only the sign-in address.

The **Instance initialization** page has two steps. The first step, **Sign-in method**, is required: set up any one method, then select **Open dashboard** to complete setup. The second step, **Mail delivery**, is optional.

With a self-signed certificate, choose **Authenticator app (TOTP)** or **Password sign-in**. When mail delivery is configured, **Email verification code** can be chosen as well. For the requirements of each method, see [Sign-in methods of the Owner](/en/guide/deployment#owner-credentials).

Browsers create passkeys only under a trusted certificate. To use a passkey, do one of the following, then add it on the **Account** page:

- Replace the certificate in `certs/` with a trusted one, then run `sudo docker compose restart felis-nano`.
- Serve the panel through a reverse proxy on port 443; see [Reverse proxy](#reverse-proxy).

## Reverse proxy {#reverse-proxy}

1. Configure the reverse proxy with the upstream `https://127.0.0.1:8443`. With a self-signed certificate, the reverse proxy skips upstream TLS verification; it also forwards the original `Host` header. A Caddy example:

   ```text
   op.console.mc.example.com, console.mc.example.com {
       reverse_proxy https://127.0.0.1:8443 {
           transport http {
               tls_insecure_skip_verify
           }
           header_up Host {host}
       }
   }
   ```

2. Add the following to `felis.toml`. Requests from the reverse proxy reach the container through the Docker bridge, so `trusted_proxies` must include the Docker bridge's range:

   ```toml
   [auth]
   client_ip_header = "X-Forwarded-For"
   trusted_proxies = ["172.16.0.0/12"]
   ```

3. In `docker-compose.yml`, append `"--public-port"` and `"443"` to the end of the `command` of `felis-nano`, and change the port mapping `8443:8443` to `127.0.0.1:8443:8443` so that only the reverse proxy on this host reaches the panel port.
4. Run `sudo docker compose up -d` to apply the changes.
5. Change `panel-port` in the proxy plugin's settings to `443`, then restart the proxy.

## Configuration file {#configuration}

`felis.toml` is mounted read-only into the container. After editing it, run `sudo docker compose restart felis-nano`.

| Section | Description |
| --- | --- |
| `[server]` | `root_domain`: the root domain. The player panel is `console.<root domain>` and the operator console `op.console.<root domain>`. |
| `[database]` | `url`: the PostgreSQL connection URL. |
| `[auth]` | Optional. `panel_hostname`, `admin_hostname`, `client_ip_header` and `trusted_proxies`, as on the full platform; see the [Configuration reference](/en/reference/configuration#auth). |
| `[smtp]` | Optional. The password goes into `FELIS_SMTP_PASSWORD` in `.env`. Mail delivery can also be configured in the panel under **Platform settings → Mail delivery**. |
| `[[auth_source]]` | Optional. The initial list of authentication sources; once the Owner saves a list in the panel, the panel's list applies. |

## Upgrading {#upgrade}

1. Back up the database from the deployment directory. The backup file is saved in the home directory of the current user:

   ```bash
   sudo docker compose exec -T postgres pg_dump -U felis -Fc felis > ~/felis-nano-$(date +%F).dump
   ```

2. Change `FELIS_TAG` in `.env` to the new version, then pull the images and start again:

   ```bash
   sudo docker compose pull
   sudo docker compose up -d
   ```

   `migrate` runs the database migrations before the new version starts.
3. Replace `felis-velocity.jar` on the proxy with the plugin of the same version, then restart the proxy. Step 1 of [Connecting the proxy](#proxy) shows how to get it.

### Restoring from a backup {#restore}

A restore replaces the whole database with the backup. Every change made after the backup is lost.

1. Check that the backup file is intact. The command reports an error for a damaged file; do not continue in that case:

   ```bash
   sudo docker compose exec -T postgres pg_restore --list < ~/felis-nano-<date>.dump > /dev/null
   ```

2. Stop Felis-nano, recreate an empty database, then load the backup:

   ```bash
   sudo docker compose stop felis-nano
   sudo docker compose exec -T postgres dropdb -U felis --force felis
   sudo docker compose exec -T postgres createdb -U felis felis
   sudo docker compose exec -T postgres pg_restore -U felis -d felis --exit-on-error < ~/felis-nano-<date>.dump
   ```

3. Start it again. `migrate` upgrades the restored database to the current version:

   ```bash
   sudo docker compose up -d
   ```

## Uninstalling {#uninstall}

Run the following command in the deployment directory to stop and remove the containers; the database volume is kept:

```bash
sudo docker compose down
```

With `-v`, the database volume `felis-nano-pg` is removed as well, together with every account and setting. Remove `.env`, `felis.toml` and the certificates in the deployment directory by hand.
