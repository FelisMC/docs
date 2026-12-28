---
title: Multi-node and high availability
description: Add a second machine for game servers, move servers between machines, handle lost nodes, and install several controllers.
---

# Multi-node and high availability {#distributed}

By default, Felis is installed on one host. When the resources of a single host are not enough, other Linux machines can be added to run game servers. When the service must continue after a controller stops, several controllers can be installed. The following sections require familiarity with Linux and network configuration.

::: warning Experimental
Multi-node deployment, failover and controller high availability are experimental. Before enabling them, complete the [acceptance checks](#acceptance) in a test environment and back up all data.
:::

## Overview {#overview}

The host on which Felis is installed is called the **controller**. Machines added later are called **worker nodes** (**Worker** in the panel). Players always connect to the controller, and servers can run on any machine.

- The world of a server is stored on the disk of the machine that the server runs on. It does not move automatically.
- If a worker node is lost, the servers on it stop. Other servers are not affected.
- With a single controller, the whole platform is unavailable while the controller is down.

### Architecture {#architecture}

| Role | Components |
| --- | --- |
| Controller | Panel, database, image registry, archive service, game proxy, login space and lobby; can also run game servers |
| Worker node | Game servers and their backup and file jobs |

For the layout of the components, see [Architecture](/en/reference/architecture#multi-node).

## Managing nodes {#node-operations}

The Owner manages nodes under **Platform settings → Distributed**:

- **Cluster nodes** shows the state of each node and the servers on it, with **Approve** and **Fail over**.
- **Failover** sets automatic failover and world replicas; see [Automatic failover](#automatic-failover).

When admins create a server, they choose the node under **Execution node**. For servers created by regular users, the platform chooses the node.

## Adding worker nodes {#add-workers}

### Preparation {#requirements}

- The worker node runs 64-bit Linux, has the same CPU architecture as the controller, and has no k3s installed.
- The controller and the worker node both have static addresses; see [Static address](/en/guide/requirements#static-address).
- The k3s version must be the same as on the controller. The commands below take care of this.

::: warning Adding a node runs the install command again
Step 6 runs the install command again on the controller. If there is a new version, this also upgrades Felis and disconnects all players. Choose a quiet time, or keep the current version as described in that step.
:::

### Steps {#add-worker-steps}

1. **Open the ports.** Open them only to the other machine, never to the internet:

   | Location | Port | Allowed from |
   | --- | --- | --- |
   | Controller | 6443/tcp, 8472/udp | Worker node |
   | Worker node | 8472/udp | Controller |

   On the controller, run the commands for its firewall:

   ::: code-group

   ```bash [firewalld (Rocky, CentOS, Fedora and others)]
   sudo felis node allow-peer <worker address>
   ```

   ```bash [ufw (Ubuntu, Debian)]
   sudo ufw allow from <worker address> to any port 6443 proto tcp
   sudo ufw allow from <worker address> to any port 8472 proto udp
   ```

   :::

   If the worker node uses firewalld, steps 3 and 4 configure it and nothing needs to be done. If it uses ufw, run this on the worker node:

   ::: code-group

   ```bash [Ubuntu and Debian only (ufw)]
   sudo ufw allow from <controller address> to any port 8472 proto udp
   sudo ufw allow from 10.42.0.0/16
   sudo ufw allow from 10.43.0.0/16
   ```

   :::

   If the cloud provider uses security groups, allow the ports in the table there as well.

2. **Create a join token.** Run this on the controller. The token can be used once and is valid for 10 minutes; `--ttl` extends this to up to 1 hour:

   ```bash
   sudo felis node token --ttl 30m --out /root/worker.token
   ```

   Copy `/root/worker.token` to the worker node with SCP. When several nodes are added at the same time, create one token for each node. The valid tokens are revoked automatically once as many new nodes are ready.

3. **Install the worker node.** On the worker node, run the install command printed in step 2, which matches the version of the controller. If the controller runs a development snapshot, it is:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --worker --dev
   ```

   The installer shows its progress from `[1/4]` to `[4/4]`; the last item is **Installing the felis command**. If the host has no swap space, the command also creates a [swap file](/en/guide/requirements#swap).

4. **Join the cluster.** Run this on the worker node:

   ```bash
   sudo felis node join --server https://<controller address>:6443 --token-file /root/worker.token
   ```

   Add `--name` to set the name of the node; without it, the host name is used. A node that has joined keeps its name, also when the host is renamed. The command waits up to 2 minutes for the node to join. If it fails, it prints the reason; solve the problem and run the same command again. Afterwards, delete `/root/worker.token` on the controller and on the worker node. While the file exists, a new token cannot be written to the same path.

5. **Check that the node has joined.** Run `sudo felis node list` on the controller. The new node should be in the list.

6. **Enable multi-node mode.** Run the install command again on the controller. If the controller runs a development snapshot:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
   ```

   If the controller runs a release, an upgrade can be avoided by using the current version. Look it up with `sudo felis version`, then run:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/vX.Y.Z/deploy/install.sh | sudo bash -s -- --version vX.Y.Z
   ```

   Repeat this step after adding any node. It also prevents game servers from reaching the address of the new node.

7. **Approve the node.** Open **Platform settings → Distributed** and select **Approve** for the node under **Cluster nodes**. **Node operations** is then filled in with the node name; turn on the confirmation switch there and select **Execute operation**. When the task is complete, the node shows **Approved**.

Existing servers keep running on their machine. To move them, [migrate](#migrate-server) them.

If a server on a worker node uses [extra ports](/en/guide/server-settings#extra-ports), the external ports shown in the panel (30000–32767) must also be opened in the security group and firewall of that worker node.

Running the command of step 3 again on a node that has already joined updates its k3s. The node stays joined and approved, and no new token is needed; see [Upgrading k3s](/en/operations/upgrade#k3s).

### If approval is refused {#node-approval}

A node does not run game servers until it is approved. On approval, the platform checks that the node is online and that its CPU architecture and k3s version match those of the controller.

| Message | What to do |
| --- | --- |
| `candidate node … kubelet version … does not match controller …` | The k3s versions differ. Run the install command again on the controller, then the command of [step 3](#add-worker-steps) on the worker node, and approve the node again |
| `candidate node … architecture … does not match controller …` | The CPU architectures differ. Use a machine with the same architecture as the controller |
| The node is lost | Check 8472/udp and 6443/tcp, and run `sudo journalctl -u k3s-agent -n 100` on the worker node |

### Tokens and firewall rules {#node-tokens}

Run these commands on the controller. To list the join tokens:

```bash
sudo felis node token list
```

To revoke an unused token:

```bash
sudo felis node token revoke <token ID>
```

When a worker node is no longer used, remove the rules added for it, with the commands for the firewall of the controller:

::: code-group

```bash [firewalld (Rocky, CentOS, Fedora and others)]
sudo felis node revoke-peer <worker address>
```

```bash [ufw (Ubuntu, Debian)]
sudo ufw delete allow from <worker address> to any port 6443 proto tcp
sudo ufw delete allow from <worker address> to any port 8472 proto udp
```

:::

For all the steps to remove a worker node, see [Uninstalling a worker node](/en/operations/uninstall#uninstall-worker).

## Migrating a server {#migrate-server}

To move a server and its world to another node:

1. As an admin, stop the server and wait until its status is **Stopped**.
2. In the **Servers** list, select **Migrate world** to the right of the server, choose the target node, and select **Start migration**.
3. Wait for **Migration complete; start manually after inspection**. Closing the page does not affect the migration.
4. Start the server and check the world.

A server that has never been started has no world yet. Start it once and stop it before the migration.

The address and owner of the server stay the same. The world on the original node is kept for 7 days. It is removed automatically once the server has run on the new node and has a newer intact backup.

If the original or the target node goes offline during the migration, the migration waits up to 5 minutes for it to return and then continues. After 5 minutes the migration fails. Once the world has been archived, the migration no longer needs the original node.

If a migration fails, the server stays stopped and cannot be started until a retry succeeds or the migration is abandoned. The original world is unchanged:

- After solving the cause, usually a full disk or a lost target node, select **Retry**. If the archive of the world was damaged, the retry archives the original world again, which requires the original node to be online.
- If the target node cannot be recovered, select **Abandon migration**; the target node does not have to be online. The server stays on its original node and can be used again.

## Failover {#failover}

When a worker node is lost, its servers can be restored on another node from the latest backup of each server. Progress made after that backup is lost. How much depends on the interval of the [world replicas](#world-replicas).

### Manual failover {#manual-failover}

1. Open **Platform settings → Distributed**, find the lost node under **Cluster nodes**, and select **Fail over**.
2. Check the listed servers and the times of their backups. The following servers stay on the original node: those without an intact backup, those that have only backups older than their last restore, and those waiting to be given up or deleted.
3. Choose the target node under **Restore on**.
4. Enter the name of the node and select **Start failover**.

The platform first isolates the lost node, then restores the servers one by one. Servers that were running before are started again. If the node comes back before it has been isolated, the failover is cancelled, and the servers stay on it and return to the state they were in before. If the node has already been deleted from the cluster, the list shows **Removed from cluster**; the steps are the same.

A server whose failover fails stays stopped, and the dialog shows the reason. Solve the cause, then repeat the steps for the node. If the backup was damaged, the next attempt uses the latest intact one of the remaining backups. If a failed failover is abandoned, the server stays on the lost node. Automatic failover then leaves it alone, and a manual failover remains possible.

Servers without an intact backup cannot be failed over. Once it is certain that the world cannot be recovered, such a server can be deleted; see [Giving up or deleting a server](/en/guide/delete-server#give-up-or-delete).

A server waiting to be given up or deleted is archived and removed once the node is back. To fail it over, withdraw the request on the server page first.

If a lost worker node has no servers to fail over and is no longer needed, remove it on the controller; see [Uninstalling a worker node](/en/operations/uninstall#uninstall-worker):

```bash
sudo k3s kubectl delete node <node name>
```

### Automatic failover {#automatic-failover}

Under **Platform settings → Distributed → Failover**, set:

| Setting | Values | Default |
| --- | --- | --- |
| Automatic failover | On or off | Off |
| Minutes offline before an automatic failover | 10–1440 | 15 |
| World replica interval (minutes) | 0 (off) or 15–1440 | 60 |

When it is on, the platform fails over automatically if both conditions are met:

- The node has been lost for longer than the time set, and no other node was lost within one hour before or after it.
- The controller is online.

Servers are restored on the online node with the fewest user servers. If several nodes are lost within one hour of each other, the cause is usually the network of the controller, and the platform waits for the Owner. Nodes that were lost earlier and nodes that have been deleted from the cluster do not affect this condition. Servers on a deleted node are failed over automatically as well. If the failover of a server cannot begin, for example because the target node is unavailable for a moment, it is tried again every 5 minutes. A server whose failover began and failed stays stopped and is not tried again automatically.

If the time is set too short, a brief network interruption also triggers a failover.

### World replicas {#world-replicas}

At the interval set, the platform backs up servers that run on worker nodes, for use in a failover. With controller high availability, this includes servers that run on controllers. The backup list marks them as **Failover replica**.

- Each server keeps the latest 2, for up to 48 hours. They do not count towards the number of other backups. A replica that is the latest backup of a server is kept until there is a newer one.
- A running server keeps running while a replica is created; saving pauses briefly. RCON must be enabled on the server.
- For a stopped or hibernated server, a replica is created only if the world has changed or the current owner has no backup of it yet.

### When a lost node comes back {#fenced-nodes}

A node that comes back stays isolated and does not run servers. How to use it again depends on the node:

- **Worker node**: under **Cluster nodes**, select **Approve** for the node, turn on the confirmation switch and select **Execute operation**.
- **Controller**: under **Cluster nodes**, select **Return to service** for the controller.

Servers that were failed over stay on their new node, and their original worlds are kept until an admin removes them or the server is deleted.

## Controller high availability {#controller-ha}

Three or more controllers run the platform together. If any one of them is lost, the panel, the database and the player entry keep running on the others:

- More than half of the controllers must be online for the platform to run. Three controllers tolerate the loss of one.
- The data of the database, backups, image registry, login space and lobby is stored on three controllers, one copy each.
- After a controller loses power or its network, its components are started again on another controller. This usually takes about three minutes and at most about four. If the machine still answers while k3s on it has stopped, it takes about 15 minutes.
- If a controller is cut off from the other controllers but keeps running, changes made through it during that time are lost.
- Every controller opens the game port 25565. Which controllers the domain points to is up to the administrator, for example with several A records or an external load balancer. `/invite` does not reach players who joined through another controller.
- When the panel is opened directly at an IP address, only the controller that currently runs the panel API answers on port 30443, and another one takes over after a failure. For a fixed address, place a load balancer with a health check on port 30443 in front of all controllers, or use [Cloudflare Tunnel](/en/operations/access).
- The worlds of user servers are still stored only on the machine they run on, and are recovered through [failover](#failover).

::: warning Only for new installations
A platform installed without `--ha` cannot be converted directly, and no controller can be added to it. Set up an [off-site copy](/en/operations/offsite#offsite-configure) first, install new controllers as described in this section, and then [rebuild from the off-site copy](/en/operations/offsite#rebuild).
:::

### Requirements {#controller-ha-requirements}

- A version that includes controller high availability. v0.1.0 does not, so add `--dev` to install a development snapshot. With an unsuitable version, the installer stops before it changes the system.
- At least three controllers with the same CPU architecture, static addresses, different host names and low network latency between them.
- The following ports are open only to the other controllers: 6443/tcp, 2379–2380/tcp, 10250/tcp and 8472/udp.
- A disk of at least 126 GiB on each controller, with at least 88 GiB and more than 25% of the disk free. Each controller stores a full copy of the platform data, about 88 GiB in total by default. If the disk does not meet this, the installer stops before it changes the system.

If the disk is close to the minimum, the installer does not create a [swap file](/en/guide/requirements#swap). On a host without swap space, idle servers are stopped instead of hibernated.

The installer shows its progress from `[1/6]` to `[6/6]`. In `[4/6]`, **Setting up replicated storage (Longhorn)**, it installs Longhorn and the iSCSI components needed to replicate the data.

### Installing the controllers {#controller-ha-install}

::: warning Adding a controller runs the install command again
Step 4 runs the complete install command on the new controller. If there is a new version, this also upgrades Felis and disconnects all players. Choose a quiet time, or keep the current version as described in that step.
:::

1. **Install the first controller.** Run the install command with `--ha`:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev --ha
   ```

   Then create the Owner as described in [Completing the setup](/en/guide/deployment#setup-wizard).

2. **Copy the server token.** With SCP, copy `/var/lib/rancher/k3s/server/token` from the first controller to the new controller and save it as `/root/server.token`.

   ::: danger Keep this token safe
   The server token gives control over the whole cluster and never expires. Transfer it only over SSH or SCP, and make sure that only root can read the file.
   :::

3. **Open the ports.** On every existing controller, run the commands for its firewall:

   ::: code-group

   ```bash [firewalld (Rocky, CentOS, Fedora and others)]
   sudo felis node allow-controller <new controller address>
   ```

   ```bash [ufw (Ubuntu, Debian)]
   sudo ufw allow from <new controller address> to any port 6443,2379:2380,10250 proto tcp
   sudo ufw allow from <new controller address> to any port 8472 proto udp
   ```

   :::

   If the new controller uses firewalld, step 4 configures it and nothing needs to be done. If it uses ufw, first add the rules under [Host firewall](/en/guide/requirements#firewall) on the new controller, then run this once for each existing controller:

   ::: code-group

   ```bash [Ubuntu and Debian only (ufw)]
   sudo ufw allow from <existing controller address> to any port 6443,2379:2380,10250 proto tcp
   sudo ufw allow from <existing controller address> to any port 8472 proto udp
   ```

   :::

   If the cloud provider uses security groups, allow the ports in the [requirements](#controller-ha-requirements) there as well.

4. **Add the new controller.** Run this on the new controller. If it uses firewalld, add one `--peer` for each existing controller; otherwise `--peer` can be left out:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- \
     --dev --join-controller --server https://<existing controller address>:6443 --token-file /root/server.token \
     --peer <existing controller address>
   ```

   If the existing controllers run a release, an upgrade can be avoided by using the current version. Look it up with `sudo felis version` on an existing controller, then run this on the new controller:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/vX.Y.Z/deploy/install.sh | sudo bash -s -- \
     --version vX.Y.Z --join-controller --server https://<existing controller address>:6443 --token-file /root/server.token \
     --peer <existing controller address>
   ```

   Delete `/root/server.token` afterwards.

5. **Allow the new controller on existing worker nodes.** Skip this step if there are none. If a worker node uses firewalld, run its install command again with `--peer <new controller address>`. If it uses ufw, run this on the worker node:

   ::: code-group

   ```bash [Ubuntu and Debian only (ufw)]
   sudo ufw allow from <new controller address> to any port 8472 proto udp
   ```

   :::

6. Repeat steps 2 to 5 until there are at least three controllers.

To upgrade, run the [install command](/en/operations/upgrade#update) on each controller in turn, without `--ha`. The command upgrades k3s only on the host it runs on. Wait until it has finished before continuing with the next controller.

### Adding worker nodes to several controllers {#controller-ha-workers}

The steps are the same as in [Adding worker nodes](#add-workers), with these differences:

- Allow the address of the worker node on every controller, with the commands in step 1 of [Adding worker nodes](#add-worker-steps).
- If the worker node uses firewalld, add one `--peer` for each controller when installing:

  ```bash
  curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- \
    --worker --dev --peer <controller 1 address> --peer <controller 2 address> --peer <controller 3 address>
  ```

- If the worker node uses ufw, `--peer` has no effect. On the worker node, allow the internal networks, and 8472/udp once for each controller:

  ::: code-group

  ```bash [Ubuntu and Debian only (ufw)]
  sudo ufw allow from 10.42.0.0/16
  sudo ufw allow from 10.43.0.0/16
  sudo ufw allow from <controller 1 address> to any port 8472 proto udp
  sudo ufw allow from <controller 2 address> to any port 8472 proto udp
  sudo ufw allow from <controller 3 address> to any port 8472 proto udp
  ```

  :::

### Removing a controller {#controller-ha-remove}

Remove one controller at a time, and delete its node before removing the next one. More than half of the controllers must stay online after the removal; otherwise the uninstall script refuses to run. If a controller is permanently offline, delete its node first as described in step 2.

1. [Migrate](#migrate-server) the user servers on the controller to another node. Then stop k3s on the controller, or [uninstall k3s](/en/operations/uninstall#uninstall-ha).
2. On any other controller, delete the node:

   ```bash
   sudo k3s kubectl delete node <node name>
   ```

3. On every remaining controller, remove the rules with the commands for its firewall:

   ::: code-group

   ```bash [firewalld (Rocky, CentOS, Fedora and others)]
   sudo felis node revoke-controller <address of the removed controller>
   ```

   ```bash [ufw (Ubuntu, Debian)]
   sudo ufw delete allow from <address of the removed controller> to any port 6443,2379:2380,10250 proto tcp
   sudo ufw delete allow from <address of the removed controller> to any port 8472 proto udp
   ```

   :::

At least three controllers should remain.

## Network and isolation {#isolation}

- Game servers cannot reach the address of any node or the local network. After adding a node, run the install command again so that this restriction covers the new node.
- Game processes run as a non-root user and cannot reach the management interface of the cluster.
- If the address or firewall of a node changes, stop the servers on it first, then approve the node again as described for worker nodes in [When a lost node comes back](#fenced-nodes).

To connect nodes across the internet, see the [k3s documentation](https://docs.k3s.io/networking/distributed-multicloud).

## Acceptance checks {#acceptance}

Before production use, carry out these checks in a test environment with at least three machines:

- Players can join a server on a worker node, and hibernating, resuming, backing up and restoring work.
- A server can be migrated from one worker node to another, with its world complete and its address and owner unchanged.
- After a worker node has been shut down and the failover completed as shown in the panel, the progress lost matches the time of the backup.
- After that node starts again, it runs no servers until it is approved.
- With automatic failover on, the loss of a single node triggers a failover, and the loss of two nodes within one hour does not.
- With controller high availability, the panel and the player entry recover within about four minutes after the power of one of the controllers is cut, and no data is lost.
