---
title: Uninstall and reinstall
description: Removing Felis from the controller host and worker nodes, what an uninstall keeps and deletes, and reinstalling afterwards.
---

# Uninstall and reinstall {#uninstall-and-reinstall}

This page is for operators. It explains how to remove Felis from the controller host and from worker nodes, what each of the two uninstall modes keeps and deletes, and how to reinstall afterwards.

## Saving data before an uninstall {#before-uninstall}

The uninstall script takes no database bundle, and a reinstall does not pick up the volumes an uninstall keeps. Copy the data you need off the host before uninstalling:

1. Take a database bundle now and copy it to another machine; see [Database backups](/en/operations/backup#bundle-schedule) and [Copying off the host](/en/operations/backup#copy-off-host).
2. Download the world backups you need from the server pages; see [Restoring and exporting worlds](/en/operations/backup#restore-worlds).

## Uninstall {#uninstall}

The uninstall script `deploy/uninstall.sh` removes what the installer put on the host. It first prints what it will remove and asks for confirmation: type `yes` in the default mode, or `purge` with `--purge`; `--yes` skips the question.

```bash
# remove Felis, keep the data volumes
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --yes
# remove Felis and the data volumes
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --purge
```

| Option | Description |
| --- | --- |
| `--purge` | Also deletes every data volume (the database, database bundles, the image registry, uploads, worlds and world archives), and whatever an earlier uninstall kept in `/var/lib/felis` |
| `--keep-k3s` | Leaves k3s installed and removes only Felis from the cluster |
| `--remove-k3s` | Runs k3s's own uninstaller even when other workloads live in the cluster |
| `--yes` | Does not ask for confirmation |

Both modes remove:

- the `felis` command on the controller host (`/usr/local/bin/felis`) and `/etc/profile.d/felis.sh`;
- the k3s node configuration the installer wrote (`10-felis-*.yaml` in `/etc/rancher/k3s/config.yaml.d/`);
- the panel port 30443/tcp and the game port 25565/tcp the installer opened in firewalld; k3s's ports, the cluster ranges and the rules `felis node allow-peer` added go only when k3s goes too.

How k3s is handled: when the cluster holds nothing but k3s's own namespaces and Felis's namespaces (`felis`, `minecraft`, `felis-build`), the script removes k3s with k3s's own `k3s-uninstall.sh`. When the cluster runs other workloads, k3s stays: the script uninstalls only the Helm release `felis`, deletes those namespaces, the MinecraftServer CRD and Felis's cluster roles, removes the `/etc/rancher/k3s/registries.yaml` the installer wrote and restarts k3s. `--keep-k3s` and `--remove-k3s` override that choice. When k3s does not answer, the script cannot tell whether the cluster runs anything else; it stops and asks you to start k3s (`systemctl start k3s`) or pass one of the two options.

::: danger
`--purge` deletes the database, the database bundles, every world and every world archive, irreversibly. Before running it, make sure the data you need has been copied off the host as described in [Saving data before an uninstall](#before-uninstall).
:::

### What is kept and what is deleted {#kept-data}

| Item | Default (keep data volumes) | `--purge` |
| --- | --- | --- |
| Data volumes (the database, database bundles, the image registry, uploads, worlds and world archives) | When k3s is removed, felis-postgres and every pod are stopped first, then the volume directory `/var/lib/rancher/k3s/storage` is moved as a whole to `/var/lib/felis/retained/k3s-storage-<time>/`; when k3s stays, these volumes switch to the `Retain` reclaim policy and their directories stay in place | Deleted |
| `/var/lib/felis` | Kept | Deleted |
| Helm (`/usr/local/bin/helm`) | Kept | Kept |

The kept volume directories are only for retrieving files by hand; a reinstall does not use them. Delete `/var/lib/felis/retained/` once you are sure you no longer need it.

### Uninstalling a worker node {#uninstall-worker}

1. Migrate the servers on the node to other nodes; see [Stopped-server migration](/en/guide/distributed#migrate-server).
2. Run the uninstall script on the worker. A worker cannot query the cluster, so pass `--remove-k3s`:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/uninstall.sh | sudo bash -s -- --remove-k3s --yes
   ```

3. On the controller host, delete the node from the cluster and revoke its firewall rules:

   ```bash
   sudo k3s kubectl delete node <node name>
   sudo felis node revoke-peer <worker IP>
   ```

### Removing host packages {#remove-packages}

Neither mode removes Helm or distribution packages, since other software may use them. To return the host to a bare state, delete `/usr/local/bin/helm` and remove the other packages you no longer need with the distribution's package manager.

### Cleaning up Cloudflare {#cloudflare-cleanup}

The Cloudflare side outlives the host. Once you are sure you will not reinstall, delete at Cloudflare:

1. The tunnel created for Felis: Zero Trust → Networks → Tunnels.
2. The DNS records and Public Hostnames for the panel and operator console hostnames.
3. The Access application for the operator console.

## Reinstalling {#reinstall}

After an uninstall, run the install command as described in [Installation](/en/guide/deployment#install) to reinstall. A reinstall creates a brand-new installation: it generates new secrets and an empty database, prints a new one-time setup link, and the [setup wizard](/en/guide/deployment#setup-wizard) has to be completed again. Accounts, servers and worlds are not restored automatically.
