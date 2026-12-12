---
title: Known limitations
description: Features Felis does not implement yet or implements only in part, and what they mean for operators and players.
---

# Known limitations {#limitations}

This page lists the features Felis does not implement yet or implements only in part, and explains what each means for operators, Admins and players and how to work with it. Before you deploy or upgrade, check that none of these limitations affects your intended use.

## Release status {#release-status}

Felis provides development snapshots only; no public release assets are published. Development snapshots are for developers testing on isolated hosts and must not be used in production. Installing a development build requires selecting the `dev` channel explicitly; see [Installation](/en/guide/deployment#channels).

## Installation and upgrades {#installation}

- **Offline installation is not supported.** Installation needs HTTPS access to GitHub, the Helm download site, `ghcr.io` and `docker.io`, or `https_proxy`. See [Offline environments](/en/guide/deployment#offline-install) and [Network requirements](/en/guide/requirements#network).
- **No data migration across PostgreSQL major versions.** After the chart moves PostgreSQL to a new major version, felis-postgres cannot read the old version's data, and the only way back is a rollback to the previous revision. See [PostgreSQL major versions](/en/operations/upgrade#postgresql-major).
- **After k3s is removed, a reinstall leaves the moved volume directories unused.** The default uninstall keeps k3s and the data, so a reinstall brings the installation back; after k3s is removed, a reinstall gives a fresh installation; see [Uninstall and reinstall](/en/operations/uninstall#reinstall).

## Control plane {#control-plane}

- **felis-api runs as a single replica only.** The felis-api Deployment is fixed at one replica; with the upload volume enabled (the default), an update stops the old Pod before starting the new one, so the API is briefly unavailable. The email code resend cooldown, the submission rate limit and the per-user upload storage budget apply within one process only, and several background tasks run inside the process; scaling felis-api to more replicas would defeat these limits and run the background tasks more than once, so it is not supported.
- **Updates are neither applied automatically nor announced.** The CronJob `felis-update-check` checks versions once a day, and the result appears under **Maintenance & Backups → Updates**; Felis sends no email or in-game notice about available updates and never installs them on its own. To upgrade, run the install command again on the controller host; see [Upgrading](/en/operations/upgrade#update).
- **The panel is unavailable while the database is restored.** A restore replaces every table with the bundle's contents; felis-api and felis-operator stop meanwhile, so nobody can sign in to the panel, and servers cannot be started or woken. See [Restoring the database](/en/operations/backup#restore-database).

## Multi-node and high availability {#multi-node}

Multi-node deployment, failover and controller high availability are experimental and have not completed acceptance on multiple real machines. Use them on test hosts only. The specific limits are:

- With a single controller, the controller is a single point of failure for the control plane and the public entry: control operations pause while the controller restarts, and the worlds on the controller cannot be failed over. [Controller high availability](/en/guide/distributed#controller-ha) can only be turned on in a fresh installation; an existing installation is rebuilt from its off-site copy.
- With controller high availability, each controller's disk holds a replica of every control-plane volume, about 90 GiB at the default sizes.
- After a failover, the original world volume stays on the lost node's disk and is not cleaned up automatically.
- The installer does not upgrade k3s on worker nodes.

See [Multi-node deployment](/en/guide/distributed#overview) for the procedures.

## Host and network {#host-network}

- **Game servers cannot reach private networks by default.** The network policies of the `minecraft` namespace allow game servers to reach only DNS and the internet; every private address range and the addresses of the nodes themselves are excluded. Plugins that depend on a local-network service (for example, a permissions plugin connecting to a database on the LAN) need an exception added with the Helm value `networkPolicies.serverEgressAllowCIDRs`; the panel offers no such setting. See [Network isolation](/en/reference/architecture#network-isolation).

## Players and games {#players-and-games}

- **The server list shows only the MOTD Felis generates.** The game proxy builds the server-list information from the server's lifecycle state (online, starting, start failed, sleeping) and the cached player counts; it does not show the MOTD configured on the server itself. A server-list ping never wakes a server.
- **Username-collision handling is only partly implemented.** The login space refuses UUIDs on the username-collision blacklist. The game proxy does not detect and record username collisions automatically, there is no flow for a new account to inherit the displaced account's data, and the panel has no page to manage the blacklist.
- **The loader mods are not installed automatically.** The Fabric, Forge and NeoForge mods provide `/link` only, target standalone Minecraft 1.20.x servers, do not load on the 26.x servers the Felis network uses, and are not deployed by the installer. Inside a Felis network, the game proxy's `/link` already serves every server. See [Server plugins](/en/reference/plugins#overview).

## Build pipeline {#build-pipeline}

- **A partial failure while approving a submission needs manual handling.** In rare cases, the build starts after a submission is approved but the link between the build and the submission cannot be written; the error returned then names the running build's ID. The build keeps running and pushes its image; do not approve the submission again or resubmit it, or it is built twice. An operator has to correct the build link in the submission record by hand. See [Platform administration](/en/guide/administration#submissions) for submission review.
