---
title: Lobby image
description: What the Felis lobby image does, its default behaviour, how to customize it in the panel and how to build it.
---

# Lobby image {#lobby-image}

This page describes the image the Felis lobby (the system server `lobby`) runs: its place in the join flow, its default behaviour, how to customize it in the panel, and how to build the image yourself. It is for Admins and for operators who customize the lobby.

## Overview {#overview}

The lobby is the optional hub server. Its image combines Paper 26.3, the Felis lobby plugin (`felis-paper`) and LuckPerms. felis-api creates the lobby as a system server when it starts, exempt from idle stop and world cleanup: running (`DesiredState=Running`) when the Minecraft EULA was accepted at install time (the install command's `--accept-eula`), otherwise stopped (`DesiredState=Stopped`), after which it can be enabled or disabled at any time under **Platform → Platform settings → General**, in [Runtime mode and optional components](/en/guide/player-entry#lobby). The Helm value `velocity.lobbyImage` names the image; when it is empty, the official image matching the Felis version is used.

The lobby provides the `/menu` server menu; see [Lobby menu](/en/reference/plugins#lobby-menu) for its behaviour.

### Join topology {#topology}

```text
connect → login (login space, the authentication gate) → lobby (/menu) → target server
```

When web sign-in is required, a player reaches the lobby only after the login space has authenticated and released them. Felis keeps this rule at every layer:

- The login space has no fallback; when the gate is down, connections are refused.
- The fallback server of the lobby and of every user server is `login`.
- Felis refuses to create a system server whose fallback is `lobby`.
- The game proxy sends new connections to `login` by default.

Authenticated players wait in the lobby while their target server starts, and return to it when the server they are on stops; see [When the destination is offline](/en/guide/player-entry#entry-offline).

The [player entry policy](/en/guide/player-entry#entry-policy) can change where players go after authentication, for example straight to a main server; with such a policy the lobby can be stopped.

## Default behaviour {#default-behaviour}

The lobby plugin keeps the lobby a hub that cannot be damaged and where players cannot be hurt. These are the defaults; they can be changed in the panel (see [Customize in the panel](#customize)):

- Every world is on peaceful difficulty, with natural mob spawning, PvP, mob griefing and TNT explosions off; time is frozen at noon, the weather stays clear, inventories are kept on death, respawn is immediate, and advancement messages are hidden.
- Players take no damage and never get hungry; a fall into the void returns them to spawn.
- A player without the `felis.lobby.build` permission joins at spawn in adventure mode, and the blocks and entities of the lobby are read-only for them:
  - They cannot break or place blocks, use buckets, light fires, trample farmland or turtle eggs, move dragon eggs, or edit signs.
  - They cannot add, take or change the contents of flower pots, chiseled bookshelves, shelves, decorated pots or jukeboxes, or take the book from a lectern.
  - They cannot place paintings, item frames, armor stands, boats, minecarts or end crystals, use spawn eggs, or harm mobs, item frames, paintings, armor stands or vehicles.
  - Buttons, doors, pressure plates, containers, signs that run a command, and reading at a lectern keep working.
- While this protection is on, fire neither spreads nor burns blocks. Whether players can hurt each other is decided by the PvP and **Prevent player damage** settings.
- Every join receives a welcome message with a click that runs `/menu`.

`felis.lobby.build` is granted to operators (OP) by default. To let a specific player build in the lobby, grant it under **Lobby builder access** in the panel, or run `lp user <name> permission set felis.lobby.build true` on the lobby console.

When `server.properties` has no `max-players`, the image's entrypoint sets it to `200` (Paper's default is `20`); later changes made through the file manager survive restarts. Every authenticated player passes through the lobby, and the players of a server that stops arrive here all at once, so the cap should not be set low.

## Customize in the panel {#customize}

Admins open **Admin → Login & lobby** and select **Lobby**. Settings can be saved while the lobby runs and take effect on the next start or restart; choose **Restart & apply** after saving to apply them at once.

::: warning
**Restart & apply** disconnects every player in the lobby.
:::

The form has these parts:

| Part | Settings |
| --- | --- |
| Welcome & menu | Chinese and English welcome text, Chinese and English menu titles, send the welcome message on join, open the server menu on join |
| Player behavior & protection | Default game mode, return to world spawn on join, prevent regular players from breaking and building, invulnerable players, disable hunger, return to spawn after falling into the void |
| World environment | Difficulty, frozen world time and its value (0–23999), clear weather, PvP, natural mob spawning, mob griefing, TNT explosions, keep inventory on death, immediate respawn, advancement messages |

Text fields hold up to 512 characters. The settings are stored in `/data/felis-experience.json` on the lobby's world volume, independently of the image; saving keeps unknown keys in the file. When the file has changed since the page was opened, saving reports **File content changed**: **Load latest** discards the current edits, and **Overwrite anyway** writes only the settings changed in the form and keeps the latest values of all others. When the file is damaged, the game uses defaults for the parts it cannot read, the panel reports it, and saving again repairs the file.

The **Content & maintenance** part provides:

- **Maps & scenes** and **Advanced file manager**: edit `server.properties`, world configuration and plugin data; upload, extract, rename or download files.
- **Plugins & plugin settings**: upload plugin JARs and edit plugin configuration.
- **Console & runtime logs**: read the logs and run lobby commands, for example to set the spawn or manage players.
- **Map backups & restore**: save a backup before changing the map, plugins or image, or restore an existing backup.
- **Lobby builder access**: enter a Minecraft profile name and choose **Allow building** or **Deny building**. Changing builder access requires the lobby to be running. A player who receives the permission is switched from the default adventure or spectator mode to creative the next time they enter the lobby; a player who is already there has to enter again.
- **Manage images & versions**: change the lobby image and resource settings. The entry appears only when **Custom container images** is on. An image selected here stays in place when felis-api restarts and when Felis is upgraded; it no longer follows new versions, and the log of felis-api names it. Once the Helm value `velocity.lobbyImage` names the same image, the lobby follows that value again; see [Build the image](#build).

To let every player build, turn off **Protect against building and damage** and set the **Default player game mode** to a mode other than adventure, which itself prevents breaking and placing blocks.

### Replace the map {#replace-map}

1. Back up the current map under **Map backups & restore**.
2. Stop the lobby.
3. In the file manager, upload a world ZIP and extract it at the root of the volume. Check that the world directory directly contains `level.dat`.
4. In `server.properties`, set `level-name` to the name of that world directory.
5. Start the lobby.
6. Run `setworldspawn x y z` on the lobby console to set the spawn.

### Plugins {#lobby-plugins}

Plugin JARs go in the `plugins/` directory and must match the lobby's Paper version. The Felis plugin and LuckPerms bundled in the image are refreshed from the image on every start. A custom image must keep the Felis lobby plugin.

The authentication forwarding settings are maintained by the system: before each start, the operator merges the Paper global configuration, keeping custom entries while refreshing the required authentication settings. The RCON password and the proxy forwarding secret are also managed by the system.

## Build the image {#build}

The lobby image is published with Felis on `ghcr.io`; build it yourself only to customize it. To build it, run from the repository root with the Paper and LuckPerms versions in `deploy/game-stack.lock`:

```bash
. <(grep -E '^(PAPER|LUCKPERMS)_' deploy/game-stack.lock)
docker build -f deploy/lobby/Dockerfile \
  --build-arg PAPER_JAR_URL="$PAPER_JAR_URL" --build-arg PAPER_JAR_SHA256="$PAPER_JAR_SHA256" \
  --build-arg LUCKPERMS_JAR_URL="$LUCKPERMS_JAR_URL" --build-arg LUCKPERMS_JAR_SHA256="$LUCKPERMS_JAR_SHA256" \
  -t felis-lobby:demo .
```

The Paper version must match the login space: Limbo speaks exactly one protocol per build, and a client has to pass both the login space and the lobby.

Push the image to a registry every node of the cluster can pull from, then reference it with the Helm value `velocity.lobbyImage`, as described in [Helm values](/en/reference/configuration#helm-values):

```bash
docker tag  felis-lobby:demo registry.example.com/felis/lobby:demo
docker push registry.example.com/felis/lobby:demo
```

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  --version <current chart version> -n felis --reset-then-reuse-values \
  --set velocity.lobbyImage=registry.example.com/felis/lobby:demo
```

After felis-api restarts, it moves the lobby to the new image. A lobby that runs another image selected in the panel keeps it; select the new image under **Manage images & versions** in that case. The value stays in effect when the install command runs again and after upgrades.

## Runtime requirements {#runtime-requirements}

- The game port is fixed at `25565`, the `GamePort` of the `MinecraftServer` resource; the entrypoint writes `server-port` on every start.
- The lobby receives player identities that the proxy has already authenticated through Velocity modern forwarding. `online-mode` in `server.properties` is fixed at `false`; the `proxies.velocity` settings in `config/paper-global.yml` are merged in by the operator before each start when Felis manages the lobby, and written by the entrypoint for a standalone run.
- The operator injects the forwarding secret from the Secret `felis-forwarding-secret` as `FELIS_FORWARDING_SECRET`. Without it, the image refuses to start, so it never trusts forgeable UUIDs.
- The RCON password is written into `server.properties` from its Secret on every start, so editing those lines in the file manager cannot lock the control plane out of the lobby.
- The lobby uses only the `felis:control` plugin-message channel and holds no felis-api token.
