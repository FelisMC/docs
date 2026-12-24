---
title: Introduction
description: Felis is a Minecraft Java Edition server management platform installed on your own Linux host, for creating, starting, backing up and managing several servers in the browser.
---

# Felis {#felis}

## What is Felis? {#overview}

Felis is an open-source platform for managing Minecraft Java Edition servers. It is installed on your own Linux host, and servers are created and managed in the browser.

- Runs Paper, Purpur, Fabric, Quilt, Forge, NeoForge, vanilla and custom jars. The platform downloads the server software and Java.
- Hibernates or stops a server while nobody is online, and starts it when a player connects.
- Provides a console, a file manager, plugin and mod installation, whitelists and scheduled tasks in the browser.
- Backs up worlds every day. Backups can be taken while a server is running, restored and downloaded, and encrypted copies can be synchronised to S3-compatible storage.
- Serves all servers on port 25565 and tells them apart by hostname. Minecraft accounts and third-party authentication sites such as LittleSkin are supported.
- Supports multiple users, collaborators and resource quotas, and can use additional machines for more capacity (experimental).

::: danger For testing only
Felis is in early development, and an update may bring incompatible changes or data loss. Use a host that holds no other important data, and do not use Felis in production. The FelisMC team accepts no civil or criminal liability for problems arising from the use of this project.
:::

## Requirements {#requirements}

- 64-bit Linux (x86_64 or ARM64) with systemd; Ubuntu 24.04 LTS is recommended.
- 2 CPU cores, 4 GB of memory and 40 GB of disk space.
- Ports 25565/tcp (game) and 30443/tcp (panel) open.

A domain is optional. The full list is in [Requirements](/en/guide/requirements).

## Installation {#get-started}

Run on the host:

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
```

When the installation finishes, the terminal prints a setup link. Open it in a browser and set up the Owner's sign-in to enter the panel.

[Quick start](/en/guide/quick-start) covers every step from preparing the host to joining the game. Installation options are described in [Installation](/en/guide/deployment).

## How it works {#how-it-works}

The installer sets up k3s (a lightweight Kubernetes) on the host and runs all Felis components in it. Day-to-day work takes place in the panel and requires no knowledge of Kubernetes.

- **Panel**: manages servers, users and platform settings, at `https://<host address>:30443` or on your own domain.
- **Game proxy**: every player connection first reaches the proxy (Velocity). The proxy verifies the account and forwards the connection to the server that matches the address. If that server is not running, it is started first, and the player waits in the login space.
- **Game servers**: each server runs in its own container, with its own files, memory limit and disk quota.
- **Backups**: worlds and the platform database are backed up to the host's disk every day. Protection against losing the host requires [off-site copies](/en/operations/offsite).

[Architecture](/en/reference/architecture) describes how the components relate to each other.

## Next steps {#next}

- [Quick start](/en/guide/quick-start): install Felis, create the first server and join the game.
- [Creating a server](/en/guide/create-server) and [Server software](/en/guide/software): software, versions and options.
- [Connecting to a server](/en/guide/players) and [Player entry and authentication](/en/guide/player-entry): IP addresses, domains and third-party authentication.
- [Backups and restore](/en/guide/server-backups): manual backups, automatic backups and restoring.
- [Upgrading](/en/operations/upgrade): update Felis.
- [Installation and platform problems](/en/operations/troubleshooting) and [FAQ](/en/guide/faq).
- [Known limitations](/en/reference/limitations): features that are not available yet.

Problems and suggestions can be submitted to [GitHub Issues](https://github.com/FelisMC/Felis/issues).

## Acknowledgements {#acknowledgements}

Felis is open source under [AGPL-3.0-only](/en/reference/license#license). It is built on [Kubernetes](https://kubernetes.io/), [k3s](https://k3s.io/), [Cloudflare Zero Trust](https://www.cloudflare.com/zero-trust/), [PostgreSQL](https://www.postgresql.org/), [React](https://react.dev/), [Vite](https://vitejs.dev/), [Tailwind CSS](https://tailwindcss.com/) and [Bubble Tea](https://github.com/charmbracelet/bubbletea), and serves [Minecraft](https://www.minecraft.net/).
