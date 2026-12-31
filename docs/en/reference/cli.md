---
title: Command-line reference
description: The felis administrator command on the controller host, with the usage, main flags and effects of each subcommand.
---

# Command-line reference {#cli}

This page describes the `felis` command operators use on the Felis controller host: how the command works, what each subcommand does, its usage and main flags, and what it changes. Procedures that combine several commands are on the Operations pages linked from each entry.

## The administrator command {#wrapper}

The installer writes the administrator command `/usr/local/bin/felis` on the controller host. It is a script around `k3s kubectl` and runs subcommands in one of two ways:

- **On the host**: `status`, `logs`, `mirror-build-tools`, `db recover`, and the `list`, `token`, `allow-peer`, `revoke-peer`, `allow-controller` and `revoke-controller` verbs of `node` call `k3s kubectl`, `k3s token`, `firewall-cmd` or `ufw` directly.
- **In felis-api**: every other subcommand runs the `felis` subcommand of the same name in the `api` container of the Deployment `felis-api` through `kubectl exec`. When the terminal is interactive, it runs interactively, so full-screen consoles such as `break-glass` work directly. These commands need felis-api to be running.

`converge`, `domain`, and the `approve` and `fence` verbs of `node` hand their work to felis-api as a [platform task](/en/operations/#task-rules): they share the panel's task slot, the task appears in the panel's task history, and the audit log records `command-line` as the actor. The command waits for the task to end and prints its log; the exit status is 0 when the task succeeds and 1 when it fails.

Conventions:

- The administrator kubeconfig `/etc/rancher/k3s/k3s.yaml` is readable by root only, so every subcommand must run with `sudo`. Otherwise it prints `felis: this command must run as root` with the correct form, and the exit status is 1.
- While felis-api is not running, subcommands that run in it print `felis: the panel service (felis-api) is not running, so this command cannot run now.`, and the exit status is 1; see [A platform service is down](/en/operations/troubleshooting#services-down).
- `felis`, `k3s` and `helm` are in `/usr/local/bin`. `sudo` on Rocky Linux, AlmaLinux, CentOS and RHEL does not search this directory, so the installer creates links to them in `/usr/bin`. If `command not found` still appears, run the install command again, or use the full path, for example `sudo /usr/local/bin/felis status`.
- `felis -h` lists the subcommands of the administrator command; subcommands that run in felis-api accept `felis <subcommand> -h` to print their usage.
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
| [`felis status`](#status) | Host | List the control plane's Pods, Services and scheduled tasks, and the state of each server | **Maintenance & Backups → Status** |
| [`felis logs`](#logs) | Host | Follow the logs of a control-plane component | None |
| [`felis doctor`](#doctor) | felis-api | Run every health check once | **Maintenance & Backups → Diagnostics → Health check** |
| [`felis update`](#update) | felis-api | Check the installed and available versions of felis-api | **Maintenance & Backups → Updates** |
| [`felis db audit-export`](#audit-export) | felis-api | Export the audit log | **Maintenance & Backups → Backups** |
| [`felis db recover`](#db-recover) | Host | Build a new database from a backup when the database is damaged | None |
| [`felis mirror-build-tools`](#mirror-build-tools) | Host | Run the build tool sync once now | None |
| [`felis converge`](#converge) | felis-api | Repair the player entry and fill in defaults that older servers lack | **Platform settings → Access and security** → **System server completion** |
| [`felis domain`](#domain) | felis-api | Check or change the root domain | **Platform settings → Access and security** → **Access and domain** → **Root domain** |
| [`felis access`](#access) | felis-api | Switch the access method to direct access | **Platform settings → Access and security** → **Access and domain** |
| [`felis node`](#node) | Host; `approve` and `fence` in felis-api | List nodes, create join tokens, maintain the nodes' firewall rules, approve workers and fence lost nodes | **Platform settings → Distributed** |
| [`felis server-migrate`](#server-migrate) | felis-api | Migrate a stopped server to another node | **Migrate world** to the right of the server in the **Servers** list |
| [`felis nano setup`](#nano-setup) | Felis-nano container | Create the Owner on Felis-nano and print a one-time setup link | None |

## Setup and access {#setup-and-access}

### felis setup-link {#setup-link}

Until the Owner has a sign-in method, it issues the one-time setup link that creates the Owner. The link is valid for 30 minutes, and earlier unused links stop working. Once the Owner has any sign-in method, including a password, it prints only the panel address.

```bash
sudo felis setup-link [-new-link] [-proxy-settings] [-public-host <address>]
```

- When the login space and lobby system servers are missing, it creates them first; if they do not become ready, it lists the problems, which do not affect the setup link.
- If the panel address is private, the output also explains how to open the panel from other networks.
- With `-new-link`, the command reports an error if the Owner already has a sign-in method, and the exit status is 1. When the Owner cannot sign in, use [`felis break-glass`](#break-glass).
- When no root domain is set, `-public-host` sets the IP address used in this link. If it is omitted, the link uses the [public address](/en/guide/requirements#public-address) recorded by the platform, or the node address if there is none. The operator console then opens only by IP address, so a hostname is refused; to open it by name, first run `sudo felis domain set <root domain>`; see [Setting or changing the root domain](/en/operations/access#change-domain).
- An issued setup link is the last item of the output. When a root domain is set and no reverse proxy or tunnel is in front, a line for the hosts file of the computer the browser runs on is printed before the link, for use while the domain does not resolve yet.
- With `-proxy-settings`, it only prints the settings Velocity needs when it runs on another host, and issues no link.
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
| **Halt a running server** | Stops one server after a confirmation. A scheduled task in progress that would start the server again ends as well. |
| **Back up a world now (Sync)** | Archives one server's world. |

When a staff account exists, the console first confirms who is running it with an email code; when that is impossible, typing `OVERRIDE` continues. Every run writes an audit record with the source `break-glass`. The console closes after 30 minutes without a key press.

**Panel**: None. The console works without the panel by design.

**See also**: [Emergency access](/en/operations/owner-recovery#break-glass).

### felis version {#version}

Prints the version of the binary felis-api runs, the Go version and platform it was built with, and the source revision when known.

```bash
sudo felis version
```

The command changes nothing.

## Status and diagnostics {#status-and-diagnostics}

### felis status {#status}

Lists the Pods, Services and CronJobs of the control-plane namespace, and the desired state (`WANTED`), current state (`STATE`) and online players (`PLAYERS`) of each server.

```bash
sudo felis status
```

**Panel**: **Maintenance & Backups → Status** shows the nodes, memory, control-plane components and the game proxy.

**See also**: [Checking the installation](/en/guide/deployment#verify-install).

### felis logs {#logs}

Follows the logs of a control-plane component until Ctrl+C.

```bash
sudo felis logs [api|operator|postgres|velocity|artifacts|registry] [kubectl logs flags]
```

- Without a component, it prints the logs of felis-api. With a component outside this list, the exit status is 2. The log of a game server is on its **Console** tab in the panel.
- Arguments after the component are passed to `kubectl logs` unchanged, for example `sudo felis logs operator --tail=100`.
- With controller high availability, `velocity` prints the logs of the game proxies on all controllers, each line prefixed with the Pod name.

### felis doctor {#doctor}

Runs every health check once, prints the results grouped by area, and says where to look next.

```bash
sudo felis doctor
```

- Runs every watchdog check with the parameters of the watchdog CronJob, and also checks whether that CronJob is suspended or its last run failed, whether alerts can be delivered, and whether a heartbeat URL is set. While alert mail is paused, the report says until when.
- Sends no mail, no heartbeat, and leaves the watchdog's state unchanged, so it can run at any time.
- The last line is a summary, for example `checks finished: 2 problem(s): 1 critical, 1 warning(s)`, or `no problems found`.
- Exit status: 0 when every check passes, 1 when any problem is found. Without a mail service, alerting is listed as not checked and does not affect the exit status; an area whose records cannot be read is listed as not checked as well.

**Panel**: **Maintenance & Backups → Diagnostics → Health check**.

**See also**: [Diagnostics](/en/operations/monitoring#diagnostics), [Troubleshooting](/en/operations/troubleshooting#first-steps).

## Versions and data {#versions-and-data}

### felis update {#update}

Checks the installed and available versions of felis-api and changes nothing.

```bash
sudo felis update [--window-check]
```

- A release compares the installed version with the newest stable release; a development snapshot compares the commit it was built from with the newest published development snapshot.
- The CronJob `felis-update-check` runs `felis update --record` daily and keeps the result for the panel.
- A cluster install is upgraded by running the install command again on the controller host. When an update is available, the check ends with the full upgrade command, which includes `--dev` for a development snapshot; `--apply` is refused.
- Only felis-api has a version check. For any other component selected with a flag (`--all` selects every component), the command only states that the install command upgrades it. `--velocity-jar` has no effect.
- `--window-check` only checks the maintenance window set in the panel: the exit status is 1 when a window is set and has not opened yet. The install command runs this check before an upgrade.

**Panel**: the **Component versions** card on **Maintenance & Backups → Updates**.

**See also**: [Checking available versions](/en/operations/upgrade#component-versions), [Upgrading Felis](/en/operations/upgrade#update).

### felis db audit-export {#audit-export}

Prints the audit records as JSON Lines, oldest first.

```bash
sudo felis db audit-export [-since date] [-until date] > audit.jsonl
```

- `-since` (inclusive) and `-until` (exclusive) take a date (`2026-01-31`, at UTC midnight) or an RFC 3339 instant.
- The records go to standard output; redirect them to save a file on the host.
- If nothing reads the output for 10 minutes, the command ends with exit status 1.

**Panel**: **Maintenance & Backups → Backups → Audit log export**.

**See also**: [Exporting the audit log](/en/operations/monitoring#audit-export).

### felis db recover {#db-recover}

Builds a new platform database from a database backup on this host when the database files are damaged and the database does not start.

```bash
sudo felis db recover [-yes] [backup name]
```

- Without `-yes`, it only describes the steps and lists the available backups; it changes nothing.
- With `-yes` and a backup name, it checks the backup, stops felis-api, the operator and the database, keeps the damaged files, restores the backup and starts the platform again. Running servers are not affected.
- If it stops midway, run the same command again or use another backup. The platform stays stopped until the command succeeds.
- It needs the CronJob `felis-db-backup`.

**What it changes**: accounts, settings and the list of world backups created after the backup are lost; world files stay as they are, and every user signs in again.

**See also**: [The platform database is damaged](/en/operations/troubleshooting#database-damaged).

### felis mirror-build-tools {#mirror-build-tools}

Creates a Job from the CronJob `felis-build-tools` right away, which copies the Java runtimes and the frp client that servers and programs need into the in-cluster registry. With custom container images turned on, it also copies BuildKit, Trivy and its vulnerability databases. The copy uses the [proxy given at installation](/en/guide/deployment#proxy).

```bash
sudo felis mirror-build-tools [-only tool,…]
```

With `-only`, only the listed tools are synced; separate their names with commas. The available names, in the order they are copied, are `frpc`, `runtime-java25`, `runtime-java21`, `runtime-java17`, `runtime-java8`, `buildkit`, `buildkit-rootless`, `trivy`, `trivy-db` and `trivy-java-db`. If a name is wrong, the Job fails and its log lists all available names.

Once the Job is created, the command prints `job.batch/<Job name> created` and returns immediately. Use the Job name in that line to follow the progress:

```bash
sudo k3s kubectl -n felis logs -f job/<Job name>
```

If the command prints nothing or reports `ContainerCreating`, the Job has not started yet; run it again a few seconds later.

## Platform maintenance {#maintenance}

### felis converge {#converge}

Repairs the player entry and fills in defaults that servers created earlier lack.

```bash
sudo felis converge [-user-rcon]
```

- Creates or repairs the login space and the lobby, moves them to the images in the configuration, and passes the console hostnames to the game proxy. An image chosen for a system server in the panel stays in place.
- Gives user servers that never had an idle policy the default idle stop.
- With `-user-rcon`, turns RCON on for user servers that have no RCON setting; without it, the command only lists them. Use the flag only when their images serve RCON.

**Panel**: **Platform settings → Access and security** → **System server completion** → **Run completion**.

### felis domain {#domain}

Checks or changes the root domain.

```bash
sudo felis domain check
sudo felis domain set [-yes] [-default-server <server>] <root domain>
```

- `check` reports, item by item, whether the config Secrets, the running felis-api, the login space, the game proxy and DNS use the current domain; the exit status is 1 while any item lags behind. The DNS line lists the addresses each name resolves to. A name that does not resolve, goes through the Cloudflare proxy or points to another public address is marked `warn` and does not affect the exit status.
- Without `-yes`, `set` only prints the effect of the change, the new addresses, what to prepare and the command that recovers access, and changes nothing; with `-yes`, it makes the change. felis-api restarts once the change is saved, which can end the command early; run `sudo felis domain check` about a minute later to confirm the result. The login space and the game proxy are updated once felis-api is back and are marked `FAIL` until then; if this persists, run `sudo felis converge`.
- `-default-server` also makes this server the [default server](/en/guide/player-entry#single-server), which players who join by IP address or by the root domain enter. If the domain change fails, the previous default server is restored.

**What it changes**: changing the domain restarts felis-api and the game proxy, which disconnects every player, and every user signs in again. For prerequisites and follow-up steps, see [Setting or changing the root domain](/en/operations/access#change-domain).

**Panel**: **Platform settings → Access and security** → **Access and domain** → **Root domain**.

### felis access {#access}

Switches the access method to direct access when the reverse proxy or Cloudflare Tunnel no longer works and the panel cannot be opened.

```bash
sudo felis access local [-yes]
```

- Without `-yes`, the command only prints the effect of the switch, what to prepare and the new address of the admin console, and changes nothing; with `-yes`, it makes the switch.
- Allow 30443/tcp in the security group and the firewall first.
- The DNS records of the domain must point to the host, with the Cloudflare proxy turned off (DNS only). Until they do, the admin console opens once the line from the output has been added to the hosts file of the device running the browser.
- felis-api restarts once the change is saved, which can end the command early. Run `sudo felis access local` again about a minute later; the output `The panel already uses direct access` means that the switch is complete.

**What it changes**: the switch restarts felis-api and the game proxy, which disconnects every player. If the previous access method was Cloudflare Tunnel, the tunnel connector is removed; the tunnel and its DNS records in the Cloudflare account stay unchanged. Unless a custom certificate is installed, the panel uses its self-signed certificate; see [Switching the access method](/en/operations/access#change-access-method).

**Panel**: **Platform settings → Access and security** → **Access and domain**. To return to the previous access method, apply it again there.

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
felis node allow-controller <address or range>
felis node revoke-controller <address or range>
felis node approve -name <node>
felis node fence [-yes] -name <node>
```

| Verb | Effect |
| --- | --- |
| `list` | Lists the cluster nodes, the same as `k3s kubectl get nodes -o wide`. |
| `token` | Creates a one-time worker join token. The lifetime defaults to `10m`, at most `1h`. A token is revoked once as many new worker nodes are ready as join tokens are open, or when it expires; with a single token, that is when the first new worker node is ready. With `--out`, it is written to a new file readable by root only; otherwise it is printed to the terminal, followed by the next steps for joining and approving the node. |
| `token list` | Lists the valid join tokens. |
| `token revoke` | Revokes an unused join token; the token ID is 6 characters. |
| `allow-peer` | Allows the given address to reach the k3s API (6443/tcp) and VXLAN (8472/udp) in firewalld or ufw on the host. |
| `revoke-peer` | Removes the rules `allow-peer` added. |
| `allow-controller` | Allows another controller to reach the k3s API (6443/tcp), etcd (2379–2380/tcp), the kubelet (10250/tcp) and VXLAN (8472/udp) in firewalld or ufw on the host. |
| `revoke-controller` | Removes the rules `allow-controller` added. |
| `approve` | Approves a joined worker so that it can run game servers; for the checks, see [If approval is refused](/en/guide/distributed#node-approval). |
| `fence` | Fences a lost worker or controller: marks it unschedulable, withdraws its approval and releases its Pods. User servers stay bound to the node; bring them back on another node with a [failover](/en/guide/distributed#manual-failover) in the panel, which fences the node by itself and does not need this command first. Without `-yes`, it only describes the effect and changes nothing. |

- `allow-peer`, `revoke-peer`, `allow-controller` and `revoke-controller` need firewalld or ufw to be enabled; otherwise the command lists the ports to configure by hand and the exit status is 1.
- With firewalld, `allow-peer` and `allow-controller` add the rules to the zone of the network interface that leads to the address, and print the name of that zone; `revoke-peer` and `revoke-controller` remove the rules from every zone.
- `approve` and `fence` run in felis-api as platform tasks. `fence` accepts only a node that has gone offline, and refuses the controller felis-api runs on and the last online controller.
- A worker joins the cluster with `felis node join` on the worker itself; see [Adding worker nodes](/en/guide/distributed#add-workers).

**Panel**: **Platform settings → Distributed → Cluster nodes**.

**See also**: [Multi-node deployment](/en/guide/distributed#overview), [Isolation and network requirements](/en/guide/distributed#isolation).

### felis server-migrate {#server-migrate}

Migrates a stopped server to another node, and shows, retries or abandons a migration.

```text
felis server-migrate start -name <server> -target-node <node>
felis server-migrate status -name <server> [-id <operation ID>]
felis server-migrate retry -name <server> -id <operation ID>
felis server-migrate abort -name <server> -id <operation ID>
```

- `<server>` is the ID of the server, the part of the panel address after `/servers/`.
- The command prints the migration's current state as JSON; felis-api carries the migration forward in the background.
- The target node must be online, approved and not fenced; the controller can be a target too.
- While a platform task runs, `start`, `retry` and `abort` are refused.
- `start` and `retry` are refused for a server that does not exist or is being deleted.
- `start`, `retry` and `abort` are recorded in the audit log with the actor `command-line`.
- With a missing flag or an unknown verb, the command prints an example, and the exit status is 2.
- Without a multi-node deployment, the command exits with an error.

**Panel**: **Migrate world** to the right of the server in the **Servers** list, shown to administrators once multi-node deployment is enabled.

**See also**: [Stopped-server migration](/en/guide/distributed#migrate-server).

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
| `offsite`, `restore-host` | The CronJob `felis-offsite`, and the off-site copy and rebuild Jobs started from the panel. |
| `archive-serve` | The Deployment `felis-archive`. |
| `registry-gate` | The image registry's access-control sidecar `gate`. |
| `install-self`, `install-server`, `launch` | Pods of servers that use server software: copy the felis binary, install the server software, start the server. |
| `backup`, `restore`, `stage-world`, `files`, `export`, `fetch-context`, `scan-gate`, `push-image` | Jobs and init containers the control plane creates. |
| `node-io` | The DaemonSet `felis-node-io`: serves its node's disk read and write counters to felis-api. |
| `controller-watch` | The DaemonSet `felis-controller-watch`, which exists only with controller high availability: releases the volumes held by a lost controller. |
| `egress-gate`, `init-forwarding`, `init-volume` | Init containers and sidecars. |
