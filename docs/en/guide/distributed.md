---
title: Multi-node deployment
description: Adding worker nodes to a Felis cluster, with stopped-server migration and failover.
---

# Multi-node deployment {#distributed}

This page describes how to extend a single-node Felis into a multi-node deployment of a controller node and worker nodes, and how to use stopped-server migration and failover. It is for operators familiar with Linux, k3s and network configuration.

::: warning Experimental
Multi-node deployment, failover and controller high availability are experimental and have not completed multi-machine acceptance. Before enabling them, complete the [acceptance checks](#acceptance) in an isolated test environment and take a database backup.
:::

## Overview {#overview}

A multi-node deployment is directed by one controller node, and game servers run on the controller and on approved worker nodes:

- A stopped server can be migrated to another node; see [Stopped-server migration](#migrate-server).
- When a worker is lost, its worlds can be restored on other nodes from their newest intact backups, started by the Owner or automatically; see [Failover](#failover).

With a single controller, the controller is a single point of failure for the control plane and the public entry: when it is lost, the whole control plane is unavailable. To remove this single point of failure, install three or more controllers from scratch with [controller high availability](#controller-ha).

### Architecture {#architecture}

| Role | Components |
| --- | --- |
| Controller | The k3s server and the Felis control plane: the API, the operator, PostgreSQL, the image registry, the archive service, the game proxy, the login space and the lobby. |
| Worker | The k3s agent and containerd, and the game Pods and maintenance jobs the control plane creates. |

Each server's world is kept on the local storage of its node. Admins choose the execution node when creating a server; ordinary server owners cannot choose nodes or volumes. A lost node refuses new tasks, the operator withdraws the backends and readiness of the servers on it, and the game proxy sends players to a fallback target as usual; worlds move to another node only when the Owner starts a failover or automatic failover is on. See [Architecture](/en/reference/architecture#multi-node) for the component layout.

## Requirements {#requirements}

- Every node uses the same CPU architecture and k3s version as the controller, and the hosts are trusted and maintained by the administrators.
- Every node uses a fixed address; see [Fixed address](/en/guide/requirements#static-address).
- Workers can reach 6443/tcp on the controller, and the k3s VXLAN traffic on 8472/udp is allowed between the nodes. Both are open to known nodes only.
- A new host to join has no k3s installed yet.

## Node operations {#node-operations}

The Owner manages a multi-node deployment under **Platform settings → Distributed**:

| Card | Purpose |
| --- | --- |
| Execution nodes | Shows each node's role, online, approval, fencing and version state, offers **Approve**, and offers **Fail over** for lost nodes. |
| Failover | Sets automatic failover and the world replica interval; see [Automatic failover](#automatic-failover). |

A server's execution node is chosen when the server is created; a stopped server is migrated from its console page.

## Adding worker nodes {#add-workers}

1. On the controller, allow the worker's address to reach 6443/tcp and 8472/udp:

   ```bash
   sudo felis node allow-peer <worker address>
   ```

2. On the controller, create a join token. The token is single-use and valid for 10 minutes by default (at most 1 hour); it is revoked once the first new node is ready or when it expires. With `--out`, the token is written to a file readable by root only:

   ```bash
   sudo felis node token --ttl 10m --out /root/worker.token
   ```

   On a release installation, the command also prints the worker install command with a checksum, matching the controller's version.

3. Copy the token file to the worker over trusted SSH or SCP, then install the software on the worker. The installer installs only the k3s agent and the `felis` command, and does not start the k3s agent:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --worker
   ```

4. Join the cluster on the worker. The token must come from a file or standard input; a token on the command line would appear in the process list, so it is refused:

   ```bash
   sudo felis node join --server https://<controller address>:6443 --token-file /root/worker.token
   ```

   The command writes the k3s agent configuration, opens 8472/udp to the controller in the worker's firewall, starts the k3s agent, and sets the in-cluster image registry as the node's mirror. `--name` sets the node name.

5. On the controller, run the [install command](/en/guide/deployment#install) again. Once the installer finds a joined worker, it turns on multi-node mode and lets every node pull server images from the in-cluster image registry. Servers created before multi-node mode keep running on the node that holds their world.

6. Approve the node under **Execution nodes** in the panel; see [Node approval](#node-approval).

To list the nodes and join tokens on the controller, or revoke an unused token:

```bash
sudo felis node list
sudo felis node token list
sudo felis node token revoke <token ID>
sudo felis node revoke-peer <worker address>
```

### Node approval {#node-approval}

A newly joined worker carries the quarantine taint `felis.lolicon.best/unapproved` and runs no game servers. Approval checks that the node is ready, is not a controller, and has the same architecture and k3s version as the controller; once the checks pass, the node gets the worker role and approval labels and the quarantine taint is removed. If any check fails, the node stays quarantined. Nodes cordoned by hand are never uncordoned automatically.

Once a node is approved, Admins can choose it under **Execution node** when creating a server. See [Creating a server](/en/guide/servers#create-server).

## Stopped-server migration {#migrate-server}

A stopped-server migration moves a stopped server's world to another node:

1. Stop the server in the panel and wait until it is stopped and its game process has exited.
2. On the server's console page, open **Migrate world** and choose a target node that is online, approved and not fenced; the controller can be a target too.
3. Select **Start migration**.

The migration passes through these stages: archiving the source world, restoring and verifying the target world, switching the active volume, and migration complete. The restore task verifies the download's SHA-256 and reads back every restored file; only after everything succeeds does Felis switch the node and the active volume in a single update. The server's Service, ClusterIP, domain and ownership stay the same. Progress is stored with the server, so it remains visible after a page refresh or a control-plane restart.

After a successful migration, the server stays stopped. Inspect the target world, then start the server by hand. The source volume is kept and is never removed by world cleanup; an Admin removes it once it is no longer needed.

If a migration fails, the server stays stopped, and the failed stage and its reason are recorded. Do not delete migration annotations or locks by hand; resolve the cause (a lost source node, insufficient disk space on the target, transfer or verification errors) and retry. A repeated request for the same target returns the existing operation; other migrations are refused. A completed switch never rolls back to the source world on its own.

If the target node is permanently unavailable, select **Abandon migration** in the migration dialog. Abandoning applies only to a failed operation that has not switched yet: the server stays on its source node and becomes usable again, the unfinished copy on the target node is deleted, and the pre-migration safety backup is kept as a restore point. The target node does not need to be online.

For the corresponding Admin API, see [API reference](/en/reference/api#endpoints).

## Failover {#failover}

When a node is lost, the game servers on it cannot run. A failover restores those worlds on another online node from each server's newest intact backup, at the cost of every change made after that backup. Failover applies to worker nodes.

### Manual failover {#manual-failover}

1. In the **Execution nodes** list, find the lost node; the list shows how long it has been lost. Select **Fail over**.
2. The dialog lists the user servers on the node: the time and size of the backup each will be restored from, and whether it starts or stays stopped after the failover (following its desired state before the failover). Servers without an intact backup stay on the lost node.
3. Under **Restore on**, choose the target node: an online, schedulable, approved worker, or the controller.
4. Type the node name to confirm, then select **Start failover**.

Once started, each server records a failover operation, holds its world lock, and has its desired state set to stopped. felis-api then fences the lost node: it marks it unschedulable, withdraws its approval label, and adds the Kubernetes `node.kubernetes.io/out-of-service=nodeshutdown:NoExecute` taint, so that Kubernetes releases the node's Pods and volumes without waiting for its kubelet; Pods still recorded on the node are then deleted directly. If fencing does not complete, felis-api retries it in the background every two minutes, and no world is restored until fencing completes.

Each server then passes through these stages: waiting for the node to be fenced, restoring and verifying the backup on the target, switching to the target, and restored on the target. After the switch, the original desired state is restored. The original world volume remains on the lost node's disk.

When a node object has been deleted from the cluster while servers remain on it, the **Execution nodes** list keeps showing the node, marked **Removed from cluster**. A failover from that node follows the same procedure; the entry disappears once all of its servers have been failed over.

### Automatic failover {#automatic-failover}

The **Failover** card stores these settings:

| Setting | Values | Default |
| --- | --- | --- |
| Automatic failover | On or off | Off |
| Minutes offline before an automatic failover | 10–1440 | 15 |
| World replica interval (minutes) | 0 (off) or 15–1440 | 60 |

With automatic failover on, felis-api checks every 30 seconds. The lost time counts from the later of the loss recorded in the node's status and the moment felis-api first observed the loss, so the count restarts when felis-api restarts, and a step in the host clock cannot shorten the wait. A node deleted from the cluster while servers remain on it also counts as lost. It fails a node's worlds over only when exactly one node is lost, that node is not fenced yet, the controller is online, and the node has been lost for longer than the set time. The target is the least-loaded online node: fewest user servers first, and on a tie, the controller. Several nodes lost at once more likely means a network fault on the controller itself, so the system then waits for the Owner. Servers whose automatic failover fails stay stopped and are left to the Owner; the system does not retry automatically.

A shorter wait fails over sooner, and a brief network outage is more likely to set it off.

### World replicas {#world-replicas}

World replicas reduce the progress a failover loses. Servers running on worker nodes take a live backup at the set interval, listed as **Failover replica** among the backups:

- Replicas use the same live procedure as manual backups, pausing saves while the world is copied, so the server's console (RCON) must be available.
- At most one replica runs at a time, and replicas wait while other backup or restore jobs run.
- Each server keeps only its newest 2 replicas, for 48 hours. Replicas are counted separately from manual backups and scheduled restore points, so neither displaces the other.

### When a lost node comes back {#fenced-nodes}

A lost node that comes back online stays fenced: its Pods have been deleted and it hosts no worlds. **Approve** the node again under **Execution nodes**; the fence is lifted once it passes the checks.

Servers moved away by the failover stay on their new nodes. Old world volumes are not cleaned up automatically.

## Controller high availability {#controller-ha}

With controller high availability, three or more controllers share the control plane, and when one controller is lost the control plane keeps running on the others:

- k3s uses embedded etcd, which replicates the cluster state among the controllers. etcd needs a majority of the controllers online, so three controllers tolerate the loss of one.
- The control plane's volumes (the database, the image registry, backups, uploads, the download cache and world archives) and the worlds of the login space and the lobby are Longhorn volumes, each with one replica on each of three controllers.
- 30 seconds after a controller is lost, the control-plane Pods on it start again on other controllers and mount the volumes' replicas. The database and the components that mount its volumes always run on the same controller, because a replicated volume is attached to one node at a time.
- Every controller runs the game proxy and opens game port 25565; with Cloudflare Tunnel access, two connectors run. Administrators decide which controllers the player domain resolves to, for example with several A records or an external load balancer.
- The worlds of servers on worker nodes stay on the local storage of their nodes and move by [failover](#failover).

Controller high availability can only be turned on in a fresh installation. An existing single-controller installation cannot be converted in place: configure [off-site copies](/en/operations/backup#offsite), install new controllers as this section describes, and [rebuild from the off-site copy](/en/operations/backup#rebuild). The installer refuses `--ha` on an existing installation.

### Requirements {#controller-ha-requirements}

- At least three controllers with the same CPU architecture, fixed addresses and low network latency between them.
- 6443/tcp (k3s API), 2379-2380/tcp (etcd), 10250/tcp (kubelet) and 8472/udp (VXLAN) are open between the controllers, and to the other controllers only.
- Each controller's disk holds one replica of every control-plane volume. At the default sizes they total about 90 GiB, and Longhorn reserves another 30% of the disk.
- The installer installs the iSCSI initiator (open-iscsi or iscsi-initiator-utils) and Longhorn on each controller. Longhorn's components run on the controllers only, and Longhorn is not the default storage class, so volumes on worker nodes keep using k3s local-path.

### Installing the controllers {#controller-ha-install}

1. On the first controller, run the install command with `--ha`:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --ha
   ```

   The installer starts k3s on embedded etcd, installs Longhorn, and deploys Felis in multi-node mode with its volumes on the Longhorn storage class `felis-replicated`. Then complete the [setup wizard](/en/guide/deployment#setup-wizard).

2. Over trusted SSH or SCP, copy the k3s server token `/var/lib/rancher/k3s/server/token` from the first controller to a file readable by root only on the new controller, for example `/root/server.token`. Unlike a worker join token, the server token grants full control of the cluster and does not expire.

3. With firewalld active, allow the new controller's address on each existing controller:

   ```bash
   sudo felis node allow-controller <new controller address>
   ```

4. Run the install command on the new controller. Add one `--peer` for each existing controller, which the installer allows in the new controller's firewalld; leave them out without firewalld:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- \
     --join-controller --server https://<existing controller address>:6443 --token-file /root/server.token \
     --peer <existing controller address>
   ```

   The new controller registers with the quarantine taint. Once it has joined, the installer gives it the controller and Longhorn disk labels, lifts the quarantine, and allows the addresses of the other nodes in firewalld. The token is kept in `/etc/rancher/k3s/felis-server-token`, so `/root/server.token` can be deleted afterwards.

5. Repeat steps 2 to 4 until the cluster has at least three controllers.

From then on, running the install command without options on any controller upgrades it; the installer finds embedded etcd and keeps the high-availability settings.

### Adding workers to a highly available cluster {#controller-ha-workers}

The steps are those of [Adding worker nodes](#add-workers), with two differences:

- Run `sudo felis node allow-peer <worker address>` on every controller.
- With firewalld active, add one `--peer` for each controller when installing the worker software, so the worker opens 8472/udp to every controller:

  ```bash
  curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- \
    --worker --peer <controller 1 address> --peer <controller 2 address> --peer <controller 3 address>
  ```

### Removing a controller {#controller-ha-remove}

To remove a controller permanently, stop k3s on it, or run the uninstall script on it with `--remove-k3s`, which removes k3s from that host and leaves Felis running on the other controllers (see [High-availability clusters](/en/operations/uninstall#uninstall-ha)). Then delete its node object on any other controller, which makes k3s remove it from etcd, and revoke its access on each remaining controller:

```bash
sudo k3s kubectl delete node <node name>
sudo felis node revoke-controller <address of that controller>
```

Keep at least three controllers in the cluster after the removal.

## Isolation and network requirements {#isolation}

Game processes run as non-root, with privilege escalation forbidden, all capabilities dropped, no service account token and no host namespaces. A maintenance job mounts a single world volume: transfer jobs can reach only the archive service and DNS, and file and export jobs additionally only the API's transfer endpoint. The archive service has no database configuration and no Kubernetes identity; the control plane records success only after the complete archive has been written atomically.

Network configuration requirements:

- The installer writes every address of the controller and of each node into the game servers' egress deny list. After adding a node, run the install command again on the controller so the deny list includes the new node's addresses.
- 6443/tcp and 8472/udp are open to known nodes only; maintain them with `felis node allow-peer` and `felis node revoke-peer`. With controller high availability, 2379-2380/tcp and 10250/tcp are open to the other controllers only; maintain them with `felis node allow-controller` and `felis node revoke-controller`.
- After changing node addresses, firewalls or CNI configuration, stop the servers and approve the nodes again before running untrusted code.

Related upstream documentation: [k3s networking across public networks](https://docs.k3s.io/networking/distributed-multicloud), [time-limited join tokens](https://docs.k3s.io/cli/token), [NetworkPolicy node boundaries](https://kubernetes.io/docs/concepts/services-networking/network-policies/).

## Acceptance checks {#acceptance}

Before relying on a multi-node deployment, complete these checks on at least three Linux machines (a controller and two workers, called A, B and C below); checks on a single machine cannot replace them:

- Cross-node game proxy connections, RCON, sleep and wake, and image pulls after clearing the cache all work.
- Back up and restore on B; after a migration from B to C, the Service IP and ownership are unchanged, the source volume is kept, and the target server stays stopped.
- During a migration, wakes, file writes, exports, world cleanup and duplicate requests are mutually exclusive; after A restarts, the migration continues.
- Simulate a lost source node, an interrupted transfer, a full target or archive disk and a failed read-back verification, and confirm that the source world remains recoverable.
- Requests from game Pods to other servers, the controller, the registry, host ports, kubelet and the metadata service are all refused.
- Expired, replayed, cross-server and wrong-operation archive tokens are refused.
- Failover: shut down B and restore to C following the panel's plan; confirm that fencing takes effect, the lost progress matches the plan, and the start state after restoration is correct; after B comes back, its old Pods are stopped and it hosts no worlds until approved again; automatic failover triggers only when a single node is lost.
- World replicas: running servers produce replicas at the set interval, players notice only a save pause, and the replica count and retention match the settings.
- Controller high availability: with three controllers, shut down the one running the database; confirm that within about a minute the control plane recovers on another controller, the panel, the player entry and the login space are available, and no data is lost; after that controller comes back, the Longhorn replicas resynchronize.
