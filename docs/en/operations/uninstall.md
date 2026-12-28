---
title: Uninstall and reinstall
description: Choose how to uninstall, save the data to be kept, uninstall Felis from the host or a worker node, and install it again.
---

# Uninstall and reinstall {#uninstall-and-reinstall}

## Choosing how to uninstall {#choose}

| Purpose | Option | Worlds and accounts |
| --- | --- | --- |
| Stop using Felis for a while, or reinstall it on the same host | None | Kept, and available again after reinstalling |
| Remove Felis and all of its data | `--purge` | Deleted permanently |
| Remove a worker node from the cluster | See [Uninstalling a worker node](#uninstall-worker) | Must be migrated first |

For a change of hosts, first restore the platform on the new host as described in [Moving to another host](/en/operations/offsite#move-host), then uninstall the old one.

## Saving data {#before-uninstall}

Before using `--purge` or `--remove-k3s`, save the data that is still needed:

- **Only the worlds**: select **Export world** on the **Backups** tab of each server; see [Downloading backups](/en/guide/server-backups#download).
- **Accounts, servers and worlds**: set up an [off-site copy](/en/operations/offsite#offsite-configure) and complete one copy. After reinstalling, the platform can be rebuilt from it.

## Uninstalling {#uninstall}

::: code-group

```bash [Keep the data]
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --yes
```

```bash [Delete all data]
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --purge
```

:::

The script first lists what will be removed. With `--purge`, `purge` must be entered to confirm.

::: danger `--purge` cannot be undone
It deletes all worlds, backups and accounts. Before running it, make sure that all required data has been [saved](#before-uninstall).
:::

An uninstall that keeps the data first creates a database backup, then stops all servers and saves their worlds. If the backup fails, the script stops and removes nothing, and the servers keep running. If this backup is not needed, run the script again with `--no-backup`.

If a run with `--purge` is interrupted, run the same command again; the script deletes what is left.

v0.1.0 and development snapshots from before 2026-12-12 cannot be uninstalled with their data kept; the script stops and changes nothing. Run the [install command](/en/operations/upgrade#update) again to upgrade Felis first, then uninstall it.

### Options {#uninstall-options}

| Option | Description |
| --- | --- |
| `--purge` | Deletes all data of Felis. If k3s contains nothing but Felis, k3s is uninstalled as well |
| `--keep-k3s` | Used with `--purge`; deletes the data but keeps k3s |
| `--remove-k3s` | Uninstalls k3s and everything in it. Without `--purge`, the data is moved to `/var/lib/felis/retained/`, for [manual retrieval](#retained-worlds) only; a new installation does not use it |
| `--no-backup` | Does not create a database backup |
| `--yes` | Does not ask for confirmation |

In a cluster with several k3s servers, `--remove-k3s` uninstalls only the k3s of this host and prints the command that deletes the node of this host on another server. Without `--purge`, the effect on Felis depends on where its volumes are stored:

- Volumes on Longhorn, for example with [controller high availability](/en/guide/distributed#controller-ha): Felis keeps running on the other servers. The user servers on this host save their worlds and stop, and their volumes are moved to `/var/lib/felis/retained/`, for [manual retrieval](#retained-worlds) only. To keep using these servers, [migrate](/en/guide/distributed#migrate-server) them to another node first.
- Volumes on the local disks of the servers: Felis is removed from the whole cluster, and all game servers save their worlds and stop.

With `--purge`, the namespaces and volumes of Felis are first deleted in the whole cluster. With controller high availability, the script then lists the remaining controllers, and must be run on each of them; see [Uninstalling a high-availability cluster](#uninstall-ha).

In a cluster with one controller and worker nodes, the worker nodes lose their controller when k3s is uninstalled on it, and the script must then be run on each worker node. The commands are listed at the end of the uninstall:

- With `--purge`, the volumes on the worker nodes are first deleted through the cluster. Use `--purge --remove-k3s` on the worker nodes.
- Without `--purge`, the servers on the worker nodes stop as well, and their worlds stay on the worker nodes. Use `--remove-k3s` there.

The script works only on the k3s of the host on which it runs. The environment variable `KUBECONFIG` has no effect.

### What is kept and deleted {#kept-data}

| Content | Default | `--remove-k3s` | `--purge` |
| --- | --- | --- | --- |
| Worlds, backups, database and uploads | Kept | Moved to `/var/lib/felis/retained/` | Deleted |
| Keys and server configuration | Kept | Deleted | Deleted |
| k3s | Kept | Uninstalled | Uninstalled if only Felis uses it |
| `/var/lib/felis` | Kept | Kept | Deleted |
| Helm | Kept | Kept | Kept |

Each method removes the `felis` command, the k3s configuration written by the installer, the ports that the installer opened for the panel and the game in the zones of firewalld (30443 and 25565 by default), and the [swap file](/en/guide/requirements#swap) that the installer created. If the free memory of the host cannot hold the content of the swap file, the script keeps the file and prints the commands that remove it after a restart. Swap space added manually, and ports that were already open in firewalld before the first installation, are left unchanged.

`--purge` also deletes the volumes that an earlier uninstall with `--remove-k3s` kept in `/var/lib/felis/retained/`. If worlds in it are still needed, copy them to another place first.

With `--purge`, if k3s contains other namespaces or Helm releases, or objects created by users in the `default` namespace, or if the cluster has k3s servers that were not added through [controller high availability](/en/guide/distributed#controller-ha), the script lists them and keeps k3s.

If the namespace of the game servers was created by an administrator, or was given a name other than `minecraft` with a Helm value, `--purge` stops the servers in it and keeps the namespace, the servers and their volumes. Delete the namespace manually when it is no longer needed.

### If the uninstall fails {#uninstall-problems}

| Symptom | Solution |
| --- | --- |
| The database backup fails or takes more than 15 minutes | See [The database is unavailable](/en/operations/troubleshooting#database-unavailable), or add `--no-backup` |
| k3s does not respond | Solve the k3s error that is shown, or add `--remove-k3s` |
| Helm is missing | Install Helm 3.14 or later, then run the script again |
| The namespace `felis` also holds what Felis did not create | `--purge` deletes the whole namespace. Move the listed contents to another namespace first, or uninstall without `--purge` |
| `this version of Felis cannot be uninstalled with its data kept` | The installed version does not support this. Run the install command again to upgrade Felis (with `--dev` if there is no newer release), then uninstall, or [save the data](#before-uninstall) and add `--purge` |
| `game servers in … still run` | Some game servers have not stopped yet, and k3s stays until their worlds are saved. Check the listed Pods, then run the same command again. The message also gives the command that ends a server without saving |
| `some volumes are not deleted yet` | The node that holds them is offline. They are deleted automatically once the node is back; check with `sudo k3s kubectl get pv` |
| `k3s still holds what is named above` | A namespace, a volume or a resource definition could not be deleted. Run the script again with the options shown in the message |
| `… takes no new Pods now` | The script stopped after it had closed the host to new Pods. Solve the error shown above the message and run the same command again. To keep the host in the cluster, run `sudo k3s kubectl uncordon <node name>` |
| `removing k3s here would leave … controllers running` | The cluster stops unless more than half of its controllers are online; a controller on which k3s is being uninstalled counts as offline. Bring the controllers named in the message back first (a cordoned one with `sudo k3s kubectl uncordon <node name>`), delete controllers that are no longer used with `sudo k3s kubectl delete node <node name>`, or add a controller |
| `the node … is another host of this cluster` | Another host of the cluster has the same name, and this host never joined. Change the name of this host with `sudo hostnamectl set-hostname <new name>`, run the install command again with the same options, then uninstall |
| No other controller is online, and `--remove-k3s` is refused | The volumes are on Longhorn, and the data could not be read without k3s. Run the script without `--remove-k3s`, or [save the data](#before-uninstall) and add `--purge` |
| `/var/lib/felis` does not have enough free space | `--remove-k3s` has to copy the volumes to another file system. Free space there, or [save the data](#before-uninstall) and add `--purge` |
| Another run of the installer or uninstaller is in progress | Wait until it has finished, then run the script again |
| The script asks for the manual removal of `registry.felis.svc:5000` | The file contains other registries. Edit `/etc/rancher/k3s/registries.yaml`, delete this entry, and restart k3s |

## Cleaning up other items {#remove-packages}

The script keeps Helm and system packages, because other programs may use them. If Helm is no longer needed, delete `/usr/local/bin/helm` and the link to it at `/usr/bin/helm`.

### Rules of the host firewall {#firewall-cleanup}

With firewalld, the script removes the rules that the installer added. With ufw, the rules were added by the administrator and must be deleted manually:

::: code-group

```bash [Ubuntu and Debian only (ufw)]
sudo ufw delete allow 25565/tcp
sudo ufw delete allow 30443/tcp
```

:::

If k3s has been uninstalled as well, also delete the rules for the internal networks. As long as k3s is kept, these two rules must stay:

::: code-group

```bash [Ubuntu and Debian only (ufw)]
sudo ufw delete allow from 10.42.0.0/16
sudo ufw delete allow from 10.43.0.0/16
```

:::

### Cleaning up Cloudflare {#cloudflare-cleanup}

If Cloudflare Tunnel was used and no new installation is planned, delete the following in Cloudflare:

1. The tunnel created for Felis (Networking → Tunnels)
2. The DNS records and published applications of the panel and the admin console (`console` and `op-console` by default)
3. The Access application of the admin console

## Uninstalling a worker node {#uninstall-worker}

1. [Migrate](/en/guide/distributed#migrate-server) the servers on the node to another node. If the node cannot be recovered, use a [manual failover](/en/guide/distributed#manual-failover) and skip step 2.
2. Run this on the worker node:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --remove-k3s --yes
   ```

3. Delete the node on the controller:

   ```bash
   sudo k3s kubectl delete node <node name>
   ```

4. On the controller, remove the rules added for this node, with the commands for the firewall of the controller:

   ::: code-group

   ```bash [firewalld (Rocky, CentOS, Fedora and others)]
   sudo felis node revoke-peer <worker address>
   ```

   ```bash [ufw (Ubuntu, Debian)]
   sudo ufw delete allow from <worker address> to any port 6443 proto tcp
   sudo ufw delete allow from <worker address> to any port 8472 proto udp
   ```

   :::

## Uninstalling a high-availability cluster {#uninstall-ha}

This section applies only to [controller high availability](/en/guide/distributed#controller-ha):

| Purpose | Procedure |
| --- | --- |
| Remove one controller and keep the platform running | [Migrate](/en/guide/distributed#migrate-server) the user servers on that controller to another node, run the script with `--remove-k3s` on it, then [remove the controller](/en/guide/distributed#controller-ha-remove). More than half of the controllers must stay online. The script moves the platform to the other controllers before it stops k3s, and the panel may be unavailable for a few minutes meanwhile |
| Stop using the whole platform and keep the data | Run the script without options on any one controller |
| Delete the whole platform and all data | Run the script with `--purge` on one controller after another, and with `--purge --remove-k3s` on the last one |

If no other controller is online, `--remove-k3s` without `--purge` is refused, because the data could no longer be read.

## Reinstalling {#reinstall}

Run the [install command](/en/guide/deployment#install) again with the same channel as before. The result depends on how Felis was uninstalled:

- **After a default uninstall**: accounts, servers, worlds and settings are all restored, and no setup is needed. If the namespace was set with [`FELIS_NAMESPACE`](/en/guide/deployment#installer-variables), give the same value again. Values changed with Helm must be [set again](/en/reference/configuration#helm-values). Running the install command after an interrupted uninstall has the same result. If the platform has worker nodes, the address of the image registry may change. The installer then lists the worker nodes and the command to run on each of them; they do not have to join again. With controller high availability, also run the install command again on each controller.
- **After `--purge` or `--remove-k3s`**: the result is a new platform, and the [setup](/en/guide/deployment#setup-wizard) must be completed again. If an off-site copy exists, the platform can be [rebuilt from it](/en/operations/offsite#rebuild). Worlds downloaded to a computer must be [imported](/en/guide/import-world) again. For worlds that `--remove-k3s` kept on the host, see [Retrieving retained worlds](#retained-worlds).

### Retrieving retained worlds {#retained-worlds}

After an uninstall with `--remove-k3s` and without `--purge`, the files of each server are in a directory under `/var/lib/felis/retained/` whose name ends in `world-<server>-0`, where `<server>` is the [ID](/en/guide/glossary#servers) of the server. If the server was on a worker node, run the following commands on that node. Do not use `--purge` before the worlds have been retrieved, because it deletes these directories.

1. List the retained directories:

   ```bash
   sudo find /var/lib/felis/retained -maxdepth 2 -name '*_world-*'
   ```

2. Pack the directory of the server. `<directory>` is the full path listed in step 1. The second command should list `level.dat` in the world directory:

   ```bash
   sudo tar -czf /root/<server>.tar.gz -C <directory> .
   sudo tar -tzf /root/<server>.tar.gz | grep 'level\.dat$'
   ```

3. Download the archive to a computer and put it on a server of the new platform as described in [Restoring from a downloaded backup](/en/guide/server-backups#restore-download).
