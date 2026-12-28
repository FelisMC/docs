---
title: Login space image
description: The Felis login space image — readiness, the in-game sign-in flow, configuration, customization in the panel and building the image.
---

# Login space image {#login-image}

This page describes the image the Felis login space (the system server `login`) runs: the readiness check, the in-game sign-in flow, the messages players see, the configuration, how to customize it in the panel, and how to build the image yourself. It is for Admins and for operators who customize the login space.

## Overview {#overview}

The login space is the always-on authentication gate. Its image combines LOOHP/Limbo and the Felis login plugin (`felis-limbo`). felis-api creates the login space as a system server when it starts: it always stays running (`DesiredState=Running`) and is exempt from idle stop and world cleanup. The Helm value `velocity.loginImage` names the image; when it is empty, the official image matching the Felis version is used.

When the [player entry policy](/en/guide/player-entry#entry-policy) requires a panel account link, every new connection reaches the login space first. The login space can also serve as the waiting place while a server starts; see [When the destination is offline](/en/guide/player-entry#entry-offline). The login plugin does two jobs: the readiness check and the in-game sign-in.

## Readiness {#readiness}

Limbo has no RCON, so Felis cannot use its usual RCON readiness probe, and a plain TCP check would report ready as soon as the socket binds. The login plugin therefore serves an HTTP readiness endpoint that succeeds only after the server's first tick. Both the Pod readiness probe of the `login` system server and the operator's readiness decision use this endpoint.

- Endpoint: `GET /healthz` on port `8080`; `FELIS_HEALTH_PORT` changes the port.
- It returns `503 starting` before the first tick and `200 ok` after it.
- If the endpoint cannot bind, readiness never turns green, and the operator keeps the login space in the starting state, so a gate that has not started is never advertised as available.

## Sign-in flow {#login-flow}

A player who reaches the login space has had their UUID verified by the game proxy in online mode but has not linked a panel account yet. When the player joins, the plugin runs this flow off the tick thread:

1. Checks the [global blacklist](/en/guide/player-entry#blacklist) and disconnects a barred UUID.
2. Mints a one-time binding code for the verified UUID through the felis-api internal face.
3. Sends the login notice in chat: the binding code (click to copy), a clickable link to the panel's binding page (`https://<panel address>/login?tab=bind`) and the instructions. The notice tells the player to press T to open the chat before clicking the link, and, when the link has a port, what to do about a certificate warning in the browser. In-app browsers such as those of WeChat and QQ do not support passkeys, so the instructions ask for the system browser. The line above the hotbar keeps showing the code with `Press T and click the link`, or `Enter it in the panel` when no panel address is known. The code is replaced before it expires, and the new one is sent in the same way. When felis-api refuses to replace it, the code already shown stays valid until it expires; the player is then disconnected with the sign-in timeout message and gets a new code by reconnecting.
4. Checks the link status every second. Once the player has entered the code in the panel, the plugin asks for the player's release over the `felis:control` channel and repeats the request with backoff until the player has left; the game proxy confirms the link again and sends the player to the lobby or to the target server it remembered.
5. Disconnects the player on a blacklist match, a refused code, an expired sign-in window, or when the player has not reached the lobby within 120 seconds of the release. Without a lobby, the game proxy controls the wait after the release, and the 120 seconds do not apply. Authentication failures never let a player through.

If felis-api is unavailable when a player joins (a connection failure or a `5xx`), the plugin retries with backoff for up to 60 seconds before turning the player away. While it retries, the plugin also asks for the release: the game proxy keeps the link confirmations of the last 10 minutes, so a player who signed in a few minutes earlier still gets through a felis-api restart, and anyone else is refused.

When the player entry policy uses the login space as the waiting place while a server starts, waiting players receive no binding code and no sign-in timer starts; the game proxy's waiting queue controls the start-up progress.

### Messages players see {#player-messages}

| Situation | Message |
| --- | --- |
| Link complete | `登录成功，正在进入大厅… / Signed in — sending you to the lobby…` |
| Link complete, without a lobby | `登录成功，正在进入服务器… / Signed in — sending you to your server…` |
| felis-api busy, retrying | `登录服务繁忙，正在重试… / The login service is busy — retrying…` |
| felis-api still unavailable | `登录服务暂不可用，请稍后重连 / Login service unavailable, please reconnect shortly.` |
| Sign-in window expired | `登录超时，请重连 / Login timed out. Please reconnect.` |
| Could not reach the lobby after the release | `进入大厅失败，请重连 / Could not reach the lobby. Please reconnect.` |
| Global blacklist match | `此游戏身份已被禁止登录，请联系平台所有者 / This game identity is barred. Contact the platform owner.` |

## Configuration {#configuration}

The configuration is a deployment input and is never compiled into the plugin. On first run the plugin writes a `felis-link.properties` template in its data directory; environment variables take precedence over the file:

| Environment variable | Meaning | Default |
| --- | --- | --- |
| `FELIS_API_BASE_URL` | Base URL of the felis-api internal face | Required for sign-in |
| `FELIS_SERVICE_TOKEN` | Internal service token (secret) | Required for sign-in |
| `FELIS_PANEL_HOSTNAME` | The player console hostname used in the login link | `console.<FELIS_ROOT_DOMAIN>` |
| `FELIS_ROOT_DOMAIN` | The deployment's root domain, used for the console hostname when `FELIS_PANEL_HOSTNAME` is unset | — |
| `FELIS_LOBBY_SERVER` | The Velocity server name players are released to | `lobby` |
| `FELIS_LOGIN_TIMEOUT_SECONDS` | The sign-in window, limited to 30–3600 seconds | `600` |
| `FELIS_HEALTH_PORT` | The readiness endpoint port | `8080` |
| `FELIS_API_CONNECT_TIMEOUT_SECONDS` | Timeout for connecting to felis-api, 1–120 seconds | `10` |
| `FELIS_API_REQUEST_TIMEOUT_SECONDS` | Timeout for a felis-api request, 1–120 seconds | `10` |

When `FELIS_API_BASE_URL` or `FELIS_SERVICE_TOKEN` is missing, the sign-in flow stays off and the plugin serves only the readiness check. An unconfigured image therefore still starts, but does not authenticate players. When neither `FELIS_PANEL_HOSTNAME` nor `FELIS_ROOT_DOMAIN` is set, login links use the panel address returned by felis-api.

### Automatic wiring {#wiring}

In a Felis installation this configuration is wired in automatically; you do not set it by hand:

- **Non-secret variables**: felis-api writes `FELIS_API_BASE_URL`, `FELIS_ROOT_DOMAIN`, `FELIS_PANEL_HOSTNAME` and `FELIS_LOBBY_SERVER` into the environment of the `login` system server. The internal API URL is derived from the namespace felis-api runs in.
- **Service token**: the login space has its own `limbo` token (Secret `felis-limbo-token`), which can only mint binding codes, read link status, check the blacklist and read the player entry policy. The chart creates this Secret in both the `felis` and `minecraft` namespaces with the same value and keeps it on upgrade. The operator injects `FELIS_SERVICE_TOKEN` only into the login space's Pod, selected by the reserved name `login` together with the label `felis.lolicon.best/system-role=login`, so a user server cannot obtain the token by choosing a name. Without the token, the plugin serves only the readiness check.
- **Service address**: `FELIS_API_BASE_URL` points at the ClusterIP Service `felis-api-internal` (port `8081`) in the control-plane namespace. It is separate from the external Service `felis-api` (port `443`), so the internal face is never published on a node's external address.
- **Network policy**: `felis-server-egress` limits outbound traffic in the `minecraft` namespace to DNS, the download cache and the internet, so game servers cannot reach the internal face by default. `felis-login-to-internal-api` opens only the path from the login space's Pod to felis-api port `8081`, with the same selection as the token injection.

## Customize in the panel {#customize}

Admins open **Admin → Login & lobby** and select **Login space**; if the lobby is not enabled, they open **Admin → Login space** directly. Settings can be saved while it runs and take effect on the next start or restart; choose **Restart & apply** after saving to apply them at once.

::: warning
While the login space restarts or is stopped, new players cannot join; **Restart & apply** disconnects every player in the login space.
:::

The **Login guidance & waiting** part configures:

- the login notice heading, login link text and login instructions;
- the login timeout (30–3600 seconds). An explicitly set `FELIS_LOGIN_TIMEOUT_SECONDS` environment variable takes precedence over this setting.

The binding code, the login link and the chat prompts are generated by the system and stay enabled; the authentication flow and the release target are maintained by the system and are not customizable. The settings are stored in `/data/felis-experience.json`. When that file has changed since the page was opened, saving reports **File content changed**: **Load latest** discards the current edits, and **Overwrite anyway** writes only the settings changed in the form and keeps the latest values of all others.

To change the scene and other content:

1. Stop the login space.
2. In the file manager, upload your scene as `spawn.schem` at the root; adjust the spawn position and other settings in Limbo's `server.properties`.
3. Add Limbo-compatible plugins if needed. Paper world ZIPs and Paper plugins do not work in Limbo.
4. Start the login space.

The page also provides runtime logs, backups and restore, and image and resource settings; the image settings appear only when **Custom container images** is on. Stop the login space before you back it up. An image selected here stays in place when felis-api restarts and when Felis is upgraded; it no longer follows new versions, and the log of felis-api names it. Once the Helm value `velocity.loginImage` names the same image, the login space follows that value again; see [Build the image](#build). Limbo does not support RCON commands, so the console shows logs only; change the configuration through the file manager. A custom image must keep the Felis login plugin and support the forwarding protocol the game proxy uses.

## Build the image {#build}

The login space image is published with Felis on `ghcr.io`; build it yourself only to customize it. LOOHP/Limbo has no official image and no release archive; its CI (`ci.loohpjames.com/job/Limbo`) publishes two files per build: the server jar `target/Limbo-<ver>.jar` and the default spawn schematic `spawn.schem`. The image is assembled from these two files, and Limbo writes a default `server.properties` on first run.

Build from the repository root with the versions in `deploy/game-stack.lock`:

```bash
. <(grep '^LIMBO_' deploy/game-stack.lock)
docker build -f deploy/limbo/Dockerfile \
  --build-arg LIMBO_JAR_URL="$LIMBO_JAR_URL" --build-arg LIMBO_JAR_SHA256="$LIMBO_JAR_SHA256" \
  --build-arg LIMBO_SCHEM_URL="$LIMBO_SCHEM_URL" --build-arg LIMBO_SCHEM_SHA256="$LIMBO_SCHEM_SHA256" \
  --build-arg LIMBO_VERSION="$LIMBO_VERSION" \
  -t felis-limbo:demo .
```

| Build argument | Description |
| --- | --- |
| `LIMBO_JAR_URL`, `LIMBO_JAR_SHA256` | The server jar and its SHA-256; saved as `Limbo.jar` |
| `LIMBO_SCHEM_URL`, `LIMBO_SCHEM_SHA256` | The default spawn schematic and its SHA-256; saved as `spawn.schem` and loaded as the spawn world |
| `LIMBO_VERSION` | The Limbo Maven API version the plugin compiles against. It differs from the jar's CI-qualified file name: for example, `Limbo-2026.0.3-ALPHA-26.3.jar` corresponds to the Maven version `2026.0.3-ALPHA` |

Push the image to a registry every node of the cluster can pull from, then reference it with the Helm value `velocity.loginImage`, as described in [Helm values](/en/reference/configuration#helm-values):

```bash
docker tag  felis-limbo:demo registry.example.com/felis/limbo:demo
docker push registry.example.com/felis/limbo:demo
```

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  --version <current chart version> -n felis --reset-then-reuse-values \
  --set velocity.loginImage=registry.example.com/felis/limbo:demo
```

After felis-api restarts, it moves the login space to the new image. A login space that runs another image selected in the panel keeps it; select the new image in the panel in that case. Keep the image in a registry: kubelet has to pull it again after an image garbage collection, and an image only imported into containerd is lost once it is collected. The value stays in effect when the install command runs again and after upgrades.

## Runtime requirements {#runtime-requirements}

The image's entrypoint, `deploy/limbo/entrypoint.sh`, rewrites these settings in `server.properties` on every start and leaves the rest unchanged:

| Setting | Value | Reason |
| --- | --- | --- |
| `server-port` | `FELIS_GAME_PORT`, default `25565` | Limbo defaults to `30000`, while the Service, the readiness probe and the network policy all use `25565`. Do not change `FELIS_GAME_PORT` on its own |
| `max-players` | `-1` (no limit) | Players who have not linked wait here for up to ten minutes, and the players of a server that stops all return here at once; a cap would turn players away |
| `velocity-modern`, `forwarding-secrets` | `true`, the forwarding secret | The login space trusts only player identities signed by the proxy; `bungeecord` and `bungee-guard` are fixed at `false` |

The operator injects the forwarding secret as `FELIS_FORWARDING_SECRET`. Without it, the image refuses to start: an unverified UUID would let anyone claim any Minecraft identity. The game proxy turns the BungeeCord plugin-message channel off (`bungee-plugin-message-channel = false`); the login space asks for a player's release over the `felis:control` channel, and the game proxy accepts release requests only from the login space.
