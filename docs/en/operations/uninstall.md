---
title: Uninstall and reinstall
description: Removing Felis from the controller host and worker nodes, what each kind of uninstall keeps and deletes, and reinstalling afterwards.
---

# Uninstall and reinstall {#uninstall-and-reinstall}

This page is for operators. It explains how to remove Felis from the controller host and from worker nodes, what each kind of uninstall keeps and deletes, and how to reinstall afterwards.

## Saving data before an uninstall {#before-uninstall}

The default uninstall keeps k3s along with Felis's namespaces, data volumes and Secrets, and takes a database bundle first; running the install command again on the same host afterwards brings back the existing accounts, servers and worlds, see [Reinstalling](#reinstall).

With `--purge`, or when k3s is removed, the data is deleted or leaves the cluster. Copy the data you need off the host first:

1. Take a database bundle now and copy it to another machine; see [Database backups](/en/operations/backup#bundle-schedule) and [Copying off the host](/en/operations/backup#copy-off-host).
2. Download the world backups you need from the server pages; see [Restoring and exporting worlds](/en/operations/backup#restore-worlds).

## Uninstall {#uninstall}

The uninstall script `deploy/uninstall.sh` removes what the installer put on the host. It first prints what it will remove and asks for confirmation: type `yes`, or `purge` with `--purge`; `--yes` skips the question.

```bash
# remove Felis, keep the data and k3s
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --yes
# remove Felis and all of its data
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --purge
```

| Option | Description |
| --- | --- |
| `--purge` | Deletes Felis's namespaces (`felis`, `minecraft`, `felis-build`) with every data volume in them (the database, database bundles, the image registry, uploads, worlds and world archives), the MinecraftServer CRD, and `/var/lib/felis`, including the volume directories an earlier uninstall moved there. When k3s holds only Felis, k3s is removed as well, as described below |
| `--keep-k3s` | Keeps k3s. This is the default without `--purge`; together with `--purge`, it deletes all of Felis's data and keeps k3s |
| `--remove-k3s` | Runs k3s's own uninstaller, which deletes k3s and every workload in it; when k3s also holds anything besides Felis, the script lists it before asking for confirmation. Without `--purge`, the volume directories are moved to `/var/lib/felis/retained/` first |
| `--no-backup` | Takes no database bundle before the uninstall |
| `--yes` | Does not ask for confirmation |

Without options, the script runs these steps in order:

1. It runs the Job `felis-db-backup-uninstall-<time>`, which takes a database bundle on the volume `felis-backups`, and prints that volume's directory on the host. When the backup fails or does not finish within 15 minutes, the script stops and removes nothing; if you do not need the bundle, run it again with `--no-backup`.
2. It switches Felis's data volumes to the `Retain` reclaim policy.
3. It uninstalls the Helm release `felis`, which stops felis-api, felis-operator, the game proxy, PostgreSQL, the image registry and the other components. The namespaces, data volumes, Secrets and MinecraftServer resources stay in the cluster.
4. It stops every game server, including the login space and the lobby, and the servers save their worlds as they shut down; unfinished builds in the namespace `felis-build` are deleted.
5. It removes the `felis` command from the host along with the settings the installer wrote, listed below.

Every kind of uninstall removes:

- the `felis` command on the controller host (`/usr/local/bin/felis`) and `/etc/profile.d/felis.sh`;
- the k3s node configuration the installer wrote (`10-felis-*.yaml` in `/etc/rancher/k3s/config.yaml.d/`);
- the panel port 30443/tcp and the game port 25565/tcp the installer opened in firewalld; k3s's ports, the cluster ranges and the rules `felis node allow-peer` added go only when k3s goes too.

With `--purge` and neither `--keep-k3s` nor `--remove-k3s`, the script decides from the cluster's contents. When k3s holds only Felis, it removes k3s. When k3s holds any of the following, the script lists it and keeps k3s:

- namespaces other than those of k3s and Felis;
- objects a user created in the namespace `default`;
- Helm releases other than `felis`.

When k3s stays, the script deletes Felis's namespaces and CRD. When `/etc/rancher/k3s/registries.yaml` holds only the mirror the installer wrote, the script deletes the file and restarts k3s; when the file also holds other mirrors, it stays as it is, and the script asks you to remove its `registry.felis.svc:5000` entry by hand.

When the k3s service is stopped, the script starts k3s and waits up to two minutes. When k3s still does not answer, the script stops k3s again, prints the last fatal error in the k3s log, and asks you to repair k3s or pass `--remove-k3s`. When the cluster has the Helm release `felis` and the host has no `helm` command, the script stops and asks you to install Helm 3.14 or newer first.

::: danger
`--purge` deletes the database, the database bundles, every world and every world archive, irreversibly. Before running it, make sure the data you need has been copied off the host as described in [Saving data before an uninstall](#before-uninstall).
:::

### What is kept and what is deleted {#kept-data}

| Item | Default | `--remove-k3s` | `--purge` |
| --- | --- | --- | --- |
| Felis's namespaces, Secrets and server definitions | Kept in the cluster | Deleted with k3s | Deleted |
| Data volumes (the database, database bundles, the image registry, uploads, worlds and world archives) | Kept in the cluster with the `Retain` reclaim policy | Once every pod has stopped, the volume directory `/var/lib/rancher/k3s/storage` is moved as a whole to `/var/lib/felis/retained/k3s-storage-<time>/` | Deleted |
| The database bundle taken before the uninstall | Written to the volume `felis-backups` | Written to the volume `felis-backups`, and moved with the volume directory | Not taken |
| k3s | Kept | Removed | Removed when k3s holds only Felis |
| `/var/lib/felis` | Kept | Kept | Deleted |
| Helm (`/usr/local/bin/helm`) | Kept | Kept | Kept |

The volume directories moved to `/var/lib/felis/retained/` are only for retrieving files by hand; a reinstall does not use them. Delete that directory once you are sure you no longer need it. For a controller high-availability cluster, see [High-availability clusters](#uninstall-ha).

### Uninstalling a worker node {#uninstall-worker}

1. Migrate the servers on the node to other nodes; see [Stopped-server migration](/en/guide/distributed#migrate-server). If the node cannot come back online, use a [manual failover](/en/guide/distributed#manual-failover) instead and skip step 2.
2. Run the uninstall script on the worker. A worker cannot query the cluster, so pass `--remove-k3s`:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --remove-k3s --yes
   ```

3. On the controller host, delete the node from the cluster and revoke its firewall rules:

   ```bash
   sudo k3s kubectl delete node <node name>
   sudo felis node revoke-peer <worker IP>
   ```

### High-availability clusters {#uninstall-ha}

A controller high-availability cluster keeps the database and worlds on Longhorn volumes replicated across the controllers. When the uninstall script runs on any controller:

- The default uninstall and `--purge` act on the whole cluster: the default uninstall removes the Helm release `felis` and keeps the volumes in the cluster; `--purge` deletes Felis's namespaces and every volume, including the Longhorn replicas on the other controllers. The Longhorn the installer deployed (namespace `longhorn-system` and Helm release `longhorn`) belongs to Felis and does not count as content other than Felis.
- `--remove-k3s` without `--purge` takes only this controller out of the cluster: Felis and its volumes keep running on the other controllers, and the script creates no database bundle. Afterwards, follow the script's prompt to delete the node and revoke its rules on any remaining controller; see [Removing a controller](/en/guide/distributed#controller-ha-remove). When no other controller is online, the script refuses, because the Longhorn replicas cannot be read once k3s is removed; use the default uninstall to keep the data, or copy the data off the host first and then use `--purge`.
- When `--purge` removes k3s from this host, the script first deletes Felis's volumes through the cluster, then removes k3s and deletes `/var/lib/longhorn` on this host. Then run the uninstall script with `--purge` on each remaining controller. The last controller cannot answer because the cluster has lost its majority, so it needs `--purge --remove-k3s`.

### Removing host packages {#remove-packages}

Helm and the distribution packages stay installed after every kind of uninstall, since other software may use them. To return the host to a bare state, delete `/usr/local/bin/helm` and remove the other packages you no longer need with the distribution's package manager.

### Cleaning up Cloudflare {#cloudflare-cleanup}

The Cloudflare side outlives the host. Once you are sure you will not reinstall, delete at Cloudflare:

1. The tunnel created for Felis: Zero Trust → Networks → Tunnels.
2. The DNS records and Public Hostnames for the panel and operator console hostnames.
3. The Access application for the operator console.

## Reinstalling {#reinstall}

Run the install command as described in [Installation](/en/guide/deployment#install) to reinstall.

After a default uninstall, the reinstall brings the existing installation back on the kept namespaces, data volumes and Secrets: the database, the secrets, the platform configuration `felis.toml` and the settings saved in the panel keep their content from before the uninstall, accounts, servers and worlds come back with them, and the setup wizard does not run again. The servers that were running before the uninstall are started again by felis-operator. Helm values set before the uninstall were deleted with the Helm release; set them again after the reinstall, see [Helm values](/en/reference/configuration#helm-values).

After `--purge` or a removal of k3s, a reinstall creates a brand-new installation: it generates new secrets and an empty database, prints a new one-time setup link, and the [setup wizard](/en/guide/deployment#setup-wizard) has to be completed again. Accounts, servers and worlds are not restored automatically.
