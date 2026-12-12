---
title: Command-line reference
description: The felis administrator command on the controller host, with the usage, main flags and effects of each subcommand.
---

# Command-line reference {#cli}

This page describes the `felis` command operators use on the Felis controller host: how the command works, what each subcommand does, its usage and main flags, and what it changes. Procedures that combine several commands are on the Operations pages linked from each entry.

## The administrator command {#wrapper}

The installer writes the administrator command `/usr/local/bin/felis` on the controller host. It is a script around `k3s kubectl` and runs subcommands in one of two ways:

- **On the host**: `status`, `logs`, `mirror-build-tools`, and the `list`, `token`, `allow-peer` and `revoke-peer` verbs of `node` call `k3s kubectl`, `k3s token` or `firewall-cmd` directly.
- **In felis-api**: every other subcommand runs the `felis` subcommand of the same name in the `api` container of the Deployment `felis-api` through `kubectl exec`. When the terminal is interactive, it runs interactively, so full-screen consoles such as `break-glass` work directly. These commands need felis-api to be running.

Conventions:

- The administrator kubeconfig `/etc/rancher/k3s/k3s.yaml` is readable by root only, so every subcommand must run with `sudo`.
- `felis -h` lists the subcommands of the administrator command; subcommands that run in felis-api accept `felis <subcommand> -h` to print their flags.
- Flags of subcommands that run in felis-api take one or two dashes: `-new-link` and `--new-link` are the same.
- The control-plane namespace defaults to `FELIS_NAMESPACE` at install time (default `felis`) and can be overridden at run time with the environment variable of the same name, for example `sudo FELIS_NAMESPACE=felis felis status`.
- Exit status: 0 on success, 1 on a failure or when a check finds a problem, 2 for a usage error.
- Subcommands that run in felis-api read and write the container's file system. To keep their output, redirect standard output to a file on the host instead of using a flag that writes a file.

The `felis` on a worker node is the complete binary and is used only to [join the cluster](/en/guide/distributed#add-workers).

## Command overview {#overview}

| Command | Runs in | Purpose | Panel equivalent |
| --- | --- | --- | --- |
| [`felis setup-link`](#setup-link) | felis-api | Issue the one-time setup link that creates the first Owner | None |
| [`felis break-glass`](#break-glass) | felis-api | Emergency console when no Owner can sign in | None |
| [`felis version`](#version) | felis-api | Print the version of felis-api | None |
| [`felis status`](#status) | Host | List the control plane's Pods, Services and scheduled tasks | **Maintenance & Backups → Status** |
| [`felis logs`](#logs) | Host | Follow the logs of a control-plane component | None |
| [`felis doctor`](#doctor) | felis-api | Run every health check once | None |
| [`felis update`](#update) | felis-api | Check the installed and available versions of felis-api | **Maintenance & Backups → Updates** |
| [`felis db audit-export`](#audit-export) | felis-api | Export the audit log | **Maintenance & Backups → Backups** |
| [`felis mirror-build-tools`](#mirror-build-tools) | Host | Run the build tool sync once now | None |
| [`felis node`](#node) | Host | List nodes, create join tokens, maintain the nodes' firewall rules | **Platform settings → Distributed** |
| [`felis nano setup`](#nano-setup) | Felis-nano container | Create the Owner on Felis-nano and print a one-time setup link | None |

## Setup and access {#setup-and-access}

### felis setup-link {#setup-link}

Issues the one-time setup link that creates the first Owner. The link is valid for 30 minutes.

```bash
sudo felis setup-link [-new-link]
```

- When the login space and lobby system servers are missing, it creates them first; a failure there only prints a notice and does not affect the setup link.
- When an Owner exists, it prints only the panel address; with `-new-link` it issues a new setup link. An account that already has sign-in credentials is never reset.
- The installer runs this command once at the end of the installation.

**What it changes**: issuing a new link invalidates any unused link issued before.

**See also**: [The setup wizard](/en/guide/deployment#setup-wizard).

### felis break-glass {#break-glass}

Opens the emergency console in felis-api, which restores access when no Owner can sign in. The console works on the database directly and needs felis-api and PostgreSQL to be running.

```bash
sudo felis break-glass
```

The console offers four operations:

| Operation | Effect |
| --- | --- |
| **Provision or reset the Owner account** | Creates or resets the Owner, prints a one-time setup URL and turns local session sign-in back on. |
| **Add an Operator account** | Adds another staff administrator account; the global sign-in setting is left as it is. |
| **Halt a running server** | Stops one server. |
| **Back up a world now (Sync)** | Archives one server's world. |

When a staff account exists, the console first confirms who is running it with an email code; when that is impossible, typing `OVERRIDE` continues. Every run writes an audit record with the source `break-glass`.

**Panel**: None. The console works without the panel by design.

**See also**: [Emergency access](/en/operations/access#break-glass).

### felis version {#version}

Prints the version of the binary felis-api runs, the Go version and platform it was built with, and the source revision when known.

```bash
sudo felis version
```

The command changes nothing.

## Status and diagnostics {#status-and-diagnostics}

### felis status {#status}

Lists the Pods, Services and CronJobs of the control-plane namespace, the same as `k3s kubectl -n felis get pods,svc,cronjobs`.

```bash
sudo felis status
```

**Panel**: **Maintenance & Backups → Status** shows the nodes, memory, control-plane components and the game proxy.

**See also**: [Checking the installation](/en/guide/deployment#verify-install).

### felis logs {#logs}

Follows the logs of a control-plane component until Ctrl+C.

```bash
sudo felis logs [api|operator|postgres|registry] [kubectl logs flags]
```

- Without a component, it prints the logs of felis-api.
- Arguments after the component are passed to `kubectl logs` unchanged, for example `sudo felis logs operator --tail=100`.

### felis doctor {#doctor}

Runs every health check once, prints the results grouped by area, and says where to look next.

```bash
sudo felis doctor
```

- Runs every watchdog check with the parameters of the watchdog CronJob, and also checks whether that CronJob is suspended or its last run failed, whether alerts can be delivered, and whether the heartbeat URL works.
- Sends no mail, no heartbeat, and leaves the watchdog's state unchanged, so it can run at any time.
- Exit status: 0 when every check passes, 1 when any problem is found.

**See also**: [Diagnostics](/en/operations/monitoring#diagnostics), [Troubleshooting](/en/operations/troubleshooting#first-steps).

## Versions and data {#versions-and-data}

### felis update {#update}

Checks the installed and available versions of felis-api and changes nothing.

```bash
sudo felis update
```

- A release compares the installed version with the newest stable release; a development snapshot compares the commit it was built from with the newest commit on `main`.
- The CronJob `felis-update-check` runs `felis update --record` daily and keeps the result for the panel.
- A cluster install is upgraded by running the install command again on the controller host; it does not use this command's `--apply`.

**Panel**: the **Component versions** card on **Maintenance & Backups → Updates**.

**See also**: [Checking available versions](/en/operations/upgrade#component-versions), [Upgrading Felis](/en/operations/upgrade#update).

### felis db audit-export {#audit-export}

Prints the audit records as JSON Lines, oldest first.

```bash
sudo felis db audit-export [-since date] [-until date] > audit.jsonl
```

- `-since` (inclusive) and `-until` (exclusive) take a date (`2026-01-31`, at UTC midnight) or an RFC 3339 instant.
- The records go to standard output; redirect them to save a file on the host.

**Panel**: **Maintenance & Backups → Backups → Export audit log**.

**See also**: [Exporting the audit log](/en/operations/monitoring#audit-export).

### felis mirror-build-tools {#mirror-build-tools}

Creates a Job from the CronJob `felis-build-tools` right away, which copies the Java runtimes servers need, kaniko, Trivy and its vulnerability database into the in-cluster registry.

```bash
sudo felis mirror-build-tools
```

The command returns as soon as the Job is created. To follow its progress:

```bash
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=build-tools --tail=50 -f
```

## Nodes {#nodes}

### felis node {#node}

Manages the nodes and join tokens of a multi-node deployment on the controller host.

```text
felis node list
felis node token [ttl] [--ttl ttl] [--out file]
felis node token list
felis node token revoke <token ID>
felis node allow-peer <address or range>
felis node revoke-peer <address or range>
```

| Verb | Effect |
| --- | --- |
| `list` | Lists the cluster nodes, the same as `k3s kubectl get nodes -o wide`. |
| `token` | Creates a one-time worker join token. The lifetime defaults to `10m`, at most `1h`; the token is revoked once the first new node is ready or when it expires. With `--out`, it is written to a new file readable by root only; otherwise it is printed to the terminal. |
| `token list` | Lists the valid join tokens. |
| `token revoke` | Revokes an unused join token; the token ID is 6 characters. |
| `allow-peer` | Allows the given address to reach the k3s API (6443/tcp) and VXLAN (8472/udp) in firewalld. |
| `revoke-peer` | Removes the rules `allow-peer` added. |

- `allow-peer` and `revoke-peer` need firewalld to be running; otherwise the command says to configure these two ports by hand.
- A worker joins the cluster with `felis node join` on the worker itself; see [Adding workers](/en/guide/distributed#add-workers).
- Approving and fencing workers happens in the panel; see [Node approval](/en/guide/distributed#node-approval).

**Panel**: **Platform settings → Distributed → Execution nodes**.

**See also**: [Multi-node deployment](/en/guide/distributed#overview), [Isolation and network requirements](/en/guide/distributed#isolation).

## Felis-nano {#nano}

### felis nano setup {#nano-setup}

Creates the Owner on Felis-nano, or issues a new one-time setup link to an Owner who has not completed setup. The link is valid for 30 minutes. The command runs in the `felis-nano` container; run it from the deployment directory:

```bash
sudo docker compose exec -u 0 felis-nano felis nano setup [-config path] [-public-port port]
```

| Flag | Default | Description |
| --- | --- | --- |
| `-config` | `/etc/felis/felis.toml` | Path to the configuration file inside the container. |
| `-public-port` | `8443` | Port in the panel's public address; matches `--public-port` of `felis-nano` in `docker-compose.yml`. |

When the Owner has completed setup, the command prints only the sign-in address.

**See also**: [Felis-nano Owner setup](/en/guide/nano#owner).

## Internal subcommands {#internal}

The following subcommands are run by the Deployments, CronJobs, Jobs and init containers the chart creates; day-to-day operation never needs them by hand.

| Subcommand | Run by |
| --- | --- |
| `api` | The Deployment `felis-api`. |
| `operator` | The Deployment `felis-operator`. |
| `migrate up` | The felis-api init container `migrate`: applies database migrations before felis-api starts. |
| `watchdog` | The CronJob `felis-watchdog`. |
| `db backup` | The CronJob `felis-db-backup` and the pre-upgrade Job `felis-db-backup-pre-upgrade`. |
| `update --record` | The CronJob `felis-update-check`. |
| `mirror-build-tools` | The CronJob `felis-build-tools`. |
| `reaper` | The CronJob `felis-reaper`: world cleanup and backup retention. |
| `archive-serve` | The Deployment `felis-archive`. |
| `registry-gate` | The image registry's access-control sidecar `gate`. |
| `install-self`, `install-server`, `launch` | Pods of servers that use server software: copy the felis binary, install the server software, start the server. |
| `backup`, `restore`, `stage-world`, `files`, `export`, `fetch-context`, `scan-gate`, `push-image` | Jobs and init containers the control plane creates. |
| `egress-gate`, `init-forwarding`, `init-volume`, `node-probe` | Init containers, sidecars and admission probes. |
