---
title: Architecture
description: The components of Felis, the single-node and multi-node layouts, network isolation, and how panel requests, player joins, platform tasks and image builds flow through the system.
---

# Architecture {#architecture}

This page describes the components Felis is made of, how they are placed in single-node and multi-node deployments, the network isolation between them, and how the main requests move between them. It is for operators and developers who need to understand the system as a whole. Day-to-day operation of each component is covered in the [Operations overview](/en/operations/).

## Components {#components}

Felis runs on k3s and is deployed by the Helm chart `felis`. The `felis` binary in the control-plane image contains the API, the operator, the command-line tools and the embedded web panel, and selects its role by subcommand, such as `felis api`, `felis operator` or `felis reaper`. The `felis` command on the host is the administrator command; it runs the subcommand of the same name in the felis-api Pod, see the [Command-line reference](/en/reference/cli#wrapper). The platform uses three namespaces: `felis` (the control plane), `minecraft` (game servers and system servers) and `felis-build` (image build jobs).

| Component | Runs as | Role |
| --- | --- | --- |
| felis-api | The Deployment `felis-api` in the `felis` namespace, one replica | Serves the internal face, the external face and the web panel; reads and writes PostgreSQL; creates backup, restore, file and build jobs; runs the platform tasks requested from the panel. See the [API reference](/en/reference/api) |
| felis-operator | The Deployment `felis-operator` | Reconciles each server's `MinecraftServer` custom resource, creates and maintains its Pod, Service and world volume, and decides when the server is ready (usually through RCON) |
| PostgreSQL | The Deployment `felis-postgres`, with its data on the volume `felis-postgres-data` | Stores accounts, server ownership, quotas, the audit log and the backup index |
| Image registry | The Deployment `registry`, with the access-control sidecar `gate` | Holds the images builds produce, and copies of the build tool images and the Java runtimes |
| Download cache | The Deployment `felis-artifacts`, with its data on the volume `felis-artifacts` | Caches the server software that servers download |
| Archive service | The Deployment `felis-archive` in the `minecraft` namespace, with its data on the volume `felis-backups` | Keeps world backups and reclaim archives |
| Node disk sampler | The DaemonSet `felis-node-io`, one pod per node, holding no credentials | Reads its node's `/proc/diskstats` and serves the disk read and write counters to felis-api, from which the panel computes disk latency |
| Controller watch | The DaemonSet `felis-controller-watch`, one pod per controller, which exists only with [controller high availability](/en/guide/distributed#controller-ha) | Releases the volumes held by a controller that lost power, so that the database and other components can start on another controller |
| Game proxy | The Deployment `felis-velocity` (Velocity with the Felis proxy plugin), listening on the game port of the controller node through a hostPort; with [controller high availability](/en/guide/distributed#controller-ha) it is a DaemonSet with one proxy on each controller | Accepts player connections, verifies identities, routes by hostname and player entry policy, wakes sleeping servers |
| Login space | The system server `login` in the `minecraft` namespace (Limbo with the Felis login plugin) | Completes the in-game sign-in for players who have not linked a panel account. See [Login space image](/en/reference/limbo) |
| Lobby | The system server `lobby` (Paper with the Felis lobby plugin and LuckPerms) | The post-authentication hub, with the server menu. See [Lobby image](/en/reference/lobby) |
| Game servers | A Pod and a world volume in the `minecraft` namespace, one `MinecraftServer` resource per server | Run the users' Minecraft servers: from a whitelisted image, or as server software installed on the world volume and run on a Java runtime image |
| Programs | A Pod and a volume in the `minecraft` namespace, also a `MinecraftServer` resource, told apart by `spec.program` | Run any image and command chosen by an admin, by default as root inside the container. See [Programs](/en/guide/programs) |
| Image builds | Jobs in the `felis-build` namespace | Build submitted modpack images with BuildKit and scan them with Trivy |
| Cloudflare connector | The Deployment `felis-cloudflared`, present only with the Cloudflare Tunnel access method | Exposes the panel to the internet through Cloudflare Tunnel |
| Scheduled tasks | The CronJobs `felis-watchdog`, `felis-db-backup`, `felis-offsite`, `felis-update-check`, `felis-build-tools` and `felis-reaper` | Health checks and alerts, database backups, the off-site copy, version checks, the build tool image sync and world cleanup. See [Scheduled tasks](/en/operations/#scheduled-tasks) |

## Single-node deployment {#single-node}

The default installation places every component on one host:

```text
Players ──TCP 25565──▶ felis-velocity (hostPort, felis namespace)
                        │  ├─▶ login space login ─┐
                        │  ├─▶ lobby lobby        ├─ minecraft namespace
                        │  └─▶ game servers ──────┘
                        └─▶ felis-api internal face (ClusterIP felis-api-internal:8081)

Browser ──HTTPS──▶ access method (direct / own reverse proxy / Cloudflare Tunnel)
                        └─▶ felis-api external face and panel (NodePort, default 30443)
                               ├─▶ PostgreSQL (felis-postgres)
                               └─▶ Kubernetes API ─▶ felis-operator ─▶ game server Pods
```

- **Game entry**: the game proxy listens on game port 25565 of the node through a hostPort, reaches the game servers over the cluster network, and reaches the internal face through `felis-api-internal:8081`.
- **Panel entry**: the external face and the panel are served through a NodePort, by default `30443`. The access method decides how it is exposed to the internet; see [Access and domains](/en/operations/access#access-methods).
- **Storage**: all data is kept on volumes on the node's local-path storage: PostgreSQL uses `felis-postgres-data`, world backups and database bundles use `felis-backups`, and each server's world uses its own volume. See [Storage and disks](/en/operations/storage#disk-layout) for the disk layout.
- **Network isolation**: network policies limit the connections between components and the outbound connections of game servers; see [Network isolation](#network-isolation).

## Multi-node deployment {#multi-node}

Multi-node deployment is experimental. The controller node runs the k3s server and every Felis control-plane component, including the game proxy, the archive service, the login space and the lobby; worker nodes run only the k3s agent, game Pods and the maintenance jobs the control plane creates. Every node must use the same CPU architecture and k3s version as the controller, and the nodes communicate over the k3s VXLAN network.

- **Where worlds live**: a world is a ReadWriteOnce volume on its node's local-path storage. Moving a world to another node requires stopping the server and migrating it through the archive service.
- **Failover**: when a worker is lost, the Owner can restore its worlds on other nodes from each server's newest intact backup, by hand or through automatic failover. Servers running on workers take live replicas at a set interval, which reduces the progress a failover loses.
- **Control-plane availability**: by default there is a single controller node, which is a single point of failure for the control plane and the public entry; control operations pause while it restarts, and the worlds on it cannot be failed over. To remove this single point of failure, deploy [controller high availability](/en/guide/distributed#controller-ha) as a new installation.

See [Multi-node deployment](/en/guide/distributed#overview) for the procedures and [Known limitations](/en/reference/limitations#multi-node) for the current limits.

## Network isolation {#network-isolation}

The chart enables network policies by default (Helm value `networkPolicies.enabled`), and the connections of each namespace are limited as follows.

The `minecraft` namespace:

- **Inbound**: every inbound connection is denied by default. A game server's game port 25565 accepts connections only from the game proxy and from programs; the login space, the lobby and protected servers accept none from programs (`felis-allow-game-from-programs`, maintained by felis-api). The RCON port 25575 accepts connections only from felis-api and felis-operator. A program accepts connections from other programs, and from game servers once **Allow game servers to connect to this program** is on.
- **Game server outbound** (`felis-server-egress`): only the cluster DNS, port 8090 of the download cache, programs opened to servers and the internet are reachable. The internet rule always excludes private, loopback, link-local, multicast and reserved ranges; the installer also writes every address of the host and of each node into `networkPolicies.serverEgressDenyCIDRs`, so their public addresses are excluded as well. After adding a node, run the install command again on the controller node to update that list; ranges added by hand are kept.
- **Program outbound** (`felis-program-egress`): the internet, the local network and the host are reachable, as well as the game servers, other programs, the game proxy and the panel in the cluster. The other addresses in the Pod and Service networks of the cluster (`networkPolicies.clusterCIDRs`) and the instance metadata addresses of cloud providers always stay excluded.
- **Login space** (`felis-login-to-internal-api`): among the game servers, only the login space can reach the felis-api internal face on 8081.

The `felis` namespace:

- **Game proxy** (`felis-velocity-ingress`): the game port is open to every source. The tunnel port 25566 accepts connections only from programs; it takes the players an frp client forwards and learns their real IP addresses through the PROXY protocol.
- **PostgreSQL**: accepts connections only from felis-api, the database backup, off-site copy, version check, watchdog, build tool sync and world cleanup jobs, and the world backup jobs.
- **Image registry**: accepts connections only from the `felis-build` namespace, felis-api, the build tool sync job and the off-site copy job; in a multi-node deployment, the worker addresses are allowed through `networkPolicies.registryNodeCIDRs`.
- **felis-api**: the external face is open to every source; the internal face on 8081 accepts connections only from the control-plane components, the game proxy, build jobs, the login space and the world maintenance jobs. With the Cloudflare Tunnel access method, the external face accepts connections only from the Cloudflare connector, and the Service `felis-api` becomes a ClusterIP with no NodePort.

The `felis-build` namespace: build jobs accept no inbound connections, and may reach only the cluster DNS, the image registry and the felis-api internal face; to download dependencies from external package sources, allow their addresses with `networkPolicies.packageSourceCIDRs`.

The following Helm values add exceptions; see [Helm values](/en/reference/configuration#helm-values) for how to set them. The panel does not offer these settings. Changed values stay in effect when the install command is run again and after upgrades.

| Value | Effect |
| --- | --- |
| `networkPolicies.serverEgressAllowCIDRs` | Additional ranges game servers may reach, such as a LAN database a plugin depends on |
| `networkPolicies.velocityCIDRs` | Additional ranges that may connect to game server port 25565, such as a proxy outside the cluster |
| `networkPolicies.packageSourceCIDRs` | External package source ranges build jobs may reach |
| `networkPolicies.registryNodeCIDRs` | Node ranges allowed to pull images from the image registry |

## Request flows {#flows}

### Panel requests {#panel-requests}

1. The browser reaches the felis-api external face through the access method; with Cloudflare Access, access control happens at the edge.
2. felis-api verifies the session cookie and checks the role and request hostname against the operation's access tier.
3. felis-api reads and writes PostgreSQL; operations that affect a server change its `MinecraftServer` resource or create a backup, restore or file job in the cluster.
4. felis-operator sees the change, creates, starts or stops the server's Pod, and writes the status back.

### Player joins {#player-join}

1. The player connects to `<subdomain>.<root_domain>` or the root domain. The game proxy runs in online mode and confirms the player's identity with Mojang and the configured authentication sources through the internal face's session verification.
2. The game proxy follows the [player entry policy](/en/guide/player-entry#entry-policy). When a panel account link is required, a linked player whose target is running enters it directly, and every other new connection enters the login space first; a player who has not linked an account gets a binding code there and completes the link in the panel.
3. Once the link is complete, the login space asks for the player's release; the game proxy confirms the link again and sends the player to the lobby or to the target server it remembered.
4. When the target server is asleep, the game proxy wakes it through the internal face and the player waits in the lobby or the login space; once the server is ready, the proxy transfers the player and reports the join.

The [Sequence diagrams](/en/reference/sequence-diagrams) show the message order of each step, and [Server plugins](/en/reference/plugins#velocity-routing) describes the plugin's behaviour.

### Platform tasks {#platform-tasks}

The platform tasks the Owner runs from the panel (such as the access method, the root domain, credential rotation, database backups, the off-site copy, the health check, and approving and fencing worker nodes) run as follows:

1. The panel calls an `owner`-tier platform task endpoint with the Owner's signed-in session.
2. felis-api accepts only a fixed list of operations, validates the parameters, and changes the Secret `felis-config`, Services, Deployments and nodes through the Kubernetes permissions granted to its ServiceAccount. Backing up, verifying, deleting and restoring the database, and syncing, reading, taking over and rebuilding from the off-site copy, run in Jobs that felis-api creates; every other task runs in the felis-api process itself.
3. One task runs at a time. Tasks that change the access method, the root domain or upload storage, or that rotate a credential other than the forwarding secret, restart felis-api when they finish, so the new configuration takes effect; further tasks are refused until the restart is complete. When the database is restored or the platform is rebuilt from the off-site copy, felis-api and felis-operator are stopped while the database is restored, and the panel is unavailable during that time; felis-api resumes tracking the task after it starts again.
4. The state and log of finished tasks are kept in a ConfigMap in the `felis` namespace and remain visible after a restart; each task is recorded in the audit log.

The full list of operations is under [Operations run from the panel](/en/operations/#panel-host-operations), and the endpoints under [Platform task endpoints](/en/reference/api#platform-tasks).

### Image builds {#image-builds}

1. A player uploads a modpack under **My Submissions**; the contents are kept in upload storage (the upload volume or S3-compatible storage).
2. An Admin approves the submission under **Submissions**.
3. felis-api creates a build job in the `felis-build` namespace. The job's init container reads the build context from the internal face with the `build` service token, BuildKit builds the image, and Trivy scans it. The BuildKit and Trivy images come from copies in the image registry, which the CronJob `felis-build-tools` keeps current. On a node that supports user namespaces, the build Pod runs in a user namespace of its own, where root holds no privileges on the host; on other nodes, rootless BuildKit runs as an ordinary user.
4. The resulting image is pushed to the in-cluster registry and added to the image whitelist, from where it can be selected when creating a server.

See [Reviewing submissions](/en/guide/images#review) for the review process.
