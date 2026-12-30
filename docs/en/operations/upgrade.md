---
title: Upgrading
description: Preparation and commands for upgrading Felis, what to do when an upgrade fails, and the limits of rolling back.
searchWords:
  update: update new version
---

# Upgrading {#upgrade}

To upgrade Felis, run the install command again on the host. Worlds, accounts and settings are kept.

::: warning Going back to an older version is usually impossible
Once a new version has changed the structure of the database, older versions can no longer use it. Before upgrading, back up all worlds, and make sure that a usable [off-site copy](/en/operations/offsite) or snapshot of the host exists.
:::

## Upgrade steps {#update}

1. **Choose a time.** An upgrade disconnects all online players, and the panel is unavailable for a few minutes. Running servers are not stopped, and players can join again afterwards. If a [maintenance window](#update-window) is set, the install command does not upgrade before the window starts.
2. **Back up all worlds.** Open **Maintenance & Backups → Backups → Back up worlds now**, select **All user servers**, and select **Start backup**. The platform database is backed up automatically during the upgrade.
3. **Note the current version.** Run this on the host:

   ```bash
   sudo felis version
   ```

   If the first line is `felis vX.Y.Z`, a release is installed. If it is `felis dev-…`, a development snapshot is installed.
4. **Run the install command.** Use the same channel as for the installation:

   ::: code-group

   ```bash [Development snapshot]
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
   ```

   ```bash [Latest release]
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash
   ```

   ```bash [Specific release]
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --version vX.Y.Z
   ```

   :::

5. **Check the result.** When the installer has printed `felis-api is Ready.`, run the following commands and make sure that all components are ready and the version has changed:

   ```bash
   sudo felis status
   sudo felis version
   ```

6. **Upgrade the worker nodes** (multi-node deployments only). The installer lists the worker nodes to upgrade and the command for them. Run that command on each worker node; see [Upgrading k3s](#k3s).

After an upgrade from v0.1.0 or an earlier development snapshot, the Minecraft links of the Owner and Admins can be marked **Not confirmed in game**, because no in-game binding code was recorded for them at the time. Until such a link is confirmed, the profile has no administrator permissions in the game and cannot approve operator sign-ins. Run `/link` in the game with that profile and enter the binding code on the [**Account** page](/en/guide/account#link-existing). Each account needs this only once.

When upgrading from v0.1.0 with several authentication sources, a third-party player whose profile name begins with a configured prefix and an underscore gets the prefix at the first join after the upgrade. Servers without identity forwarding identify players by name, so the inventory, operator status and whitelist entry of such a player do not carry over to the new name.

With the self-signed certificate, an upgrade from v0.1.0 or an earlier development snapshot issues a new certificate that includes the IP addresses. Browsers ask to accept it again; see [Self-signed certificate](/en/operations/access#tls).

### Maintenance window {#update-window}

The Owner can set a start and an end time under **Maintenance & Backups → Updates → Maintenance window (optional)**:

- Before the window starts, the install command stops on a controller and changes nothing.
- From the start of the window on, there is no restriction. Upgrades are also possible after the window has ended.
- The window also applies when the install command [adds a new controller](/en/guide/distributed#controller-ha-install).
- The window is not checked if the backend of the panel is down. If the install command has started a stopped k3s, it waits up to one minute for the panel, and continues with a warning if the panel does not answer.

To upgrade before the window starts, add `FELIS_IGNORE_MAINTENANCE_WINDOW=1` after `sudo` in the install command. For development snapshots:

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo FELIS_IGNORE_MAINTENANCE_WINDOW=1 bash -s -- --dev
```

## If the upgrade fails {#failed-update}

Running the same install command again is safe, and the installer continues where it stopped. If it still fails, use the message:

| Symptom | Cause | Solution |
| --- | --- | --- |
| `the maintenance window … has not opened yet` | The maintenance window set in the panel has not started. Nothing on the host has been changed. The times in the message are in UTC; the panel shows them in the time zone of the browser | Wait for the window to start, or upgrade with the command under [Maintenance window](#update-window) |
| `an older version cannot use the database of a newer one` | The release that the command installs is older than the installed version, for example because the command for a release was run on a development snapshot. Felis has not been changed | Run the install command for the same channel as before |
| `api.github.com did not tell whether … is newer` | A development snapshot is installed, and the host could not read the order of the two versions from api.github.com. Felis has not been changed | Restore access to api.github.com and run the command again, or run it with `--dev`. If the release is known to be newer, add `FELIS_SKIP_VERSION_CHECK=1` after `sudo` |
| The warning `PostgreSQL was down when this upgrade began` | The database was not running and did not answer within about three minutes, so no database backup was created before the upgrade | No action is needed. After the upgrade, make sure that the database works again, and [create a backup](/en/operations/backup#bundle-schedule) |
| `pre-upgrade hooks failed` | The database backup before the upgrade failed, or an image needed for this step could not be downloaded. The database and the platform components are still on the old version and keep running; k3s may already have been upgraded | If the installer lists images that could not be downloaded, restore the network access and run the command again. Otherwise see [The database backup is overdue](/en/operations/troubleshooting#database-backup-overdue) |
| `felis-api did not become Ready in time` | The panel did not start within 20 minutes | First solve the problems the installer lists above this message. If it lists none, images may still be downloading; run the install command again after a few minutes. If the panel still does not start, run `sudo felis status` and `sudo felis logs` to find the reason; see [A platform service is down](/en/operations/troubleshooting#services-down) |
| `felis-api` stays in the state `Init:` | The structure of the database could not be updated | Run `sudo k3s kubectl -n felis logs deploy/felis-api -c migrate`; see [The database is unavailable](/en/operations/troubleshooting#database-unavailable) |
| `some images could not be downloaded`, `ErrImagePull` or `ImagePullBackOff` | Images cannot be downloaded from `ghcr.io` or `docker.io` | Restore the network access of the host, see [Ports and firewall](/en/guide/requirements#network), or [install through a proxy](/en/guide/deployment#proxy) |
| `Upgrade it, or remove it` | The Helm version on the host is older than 3.14 | Upgrade or remove that Helm, then run the command again |
| A warning that k3s is more than one minor version behind | k3s can be upgraded only one minor version at a time | See [Upgrading k3s](#k3s) |

For other messages of the installer, see [The installer stops](/en/operations/troubleshooting#installer-stops).

## Rolling back {#rollback}

Returning to the previous version is possible only if the new version has not changed the structure of the database:

1. List the revisions and note the one from before the upgrade:

   ```bash
   sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm history felis -n felis
   ```

2. Roll back:

   ```bash
   sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm rollback felis <revision> -n felis
   ```

3. Run `sudo felis status` and make sure that the panel has started.

If the log shows `database schema is newer than this felis build`, the structure of the database has been updated and that version can no longer be used. Run the install command again to return to the version that updated the database, or to a later one.

Restoring the database backup from before the upgrade in the panel does not bring back the old version either: the new version updates the structure of the database again when it starts.

Rolling back does not affect worlds or settings saved in the panel. After it has started, the panel applies the saved access method and the time of the daily backup again, usually within one minute. After returning to an early revision, [rotate the credentials](/en/reference/configuration#rotate-credentials) under **Platform settings → Access and security**.

If the version returned to is older than the first version with this function, the access method and the time of the daily backup stay as they were in that revision, and the certificate of the panel returns to the one of that time. Save the time and the number of daily backups again in the panel. If the panel cannot be opened, allow direct access with the following command, then apply the access method again in the panel:

```bash
sudo k3s kubectl -n felis patch svc felis-api --type merge -p \
  '{"spec":{"type":"NodePort","externalTrafficPolicy":"Local","ports":[{"name":"https","port":443,"targetPort":"https","nodePort":30443}]}}'
```

## Checking for new versions {#component-versions}

**Component versions** under **Maintenance & Backups → Updates** shows the current versions and the available updates. Felis checks once a day and never upgrades automatically. If **Check overdue** is shown, start a check manually:

```bash
sudo k3s kubectl -n felis create job felis-update-check-$(date +%s) --from=cronjob/felis-update-check
```

## Upgrading k3s {#k3s}

The install command also upgrades k3s on the controller it runs on. No separate step is needed. With [controller high availability](/en/guide/distributed#controller-ha), run the install command on each controller in turn.

| Installed k3s | What the installer does |
| --- | --- |
| Older than the version Felis requires, by at most one minor version | Upgrades it automatically. Running servers are not affected |
| Older than the version Felis requires, by more than one minor version | Keeps it and shows a warning. Upgrade one minor version at a time as described in the [k3s documentation](https://docs.k3s.io/upgrades/manual), then run the install command again |
| The version Felis requires, or newer | Keeps it |

k3s on worker nodes must be upgraded separately. After the controller has been upgraded, run the command printed by the installer on each worker node. For development snapshots, the command is:

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --worker --dev
```

Servers that run on the node are not stopped. If k3s on the node is missing or damaged, the command installs the version Felis requires again; if the controller runs an older k3s, upgrade the controller afterwards. To see the version of each node:

```bash
sudo k3s kubectl get nodes -o wide
```

## PostgreSQL major versions {#postgresql-major}

When a new version of Felis moves to a new major version of PostgreSQL, the data is migrated automatically. Run the install command as usual. The panel is unavailable during the migration, and the disk needs free space of about twice the size of the database.

To see the progress:

```bash
sudo k3s kubectl -n felis logs deploy/felis-postgres -c upgrade-dump
sudo k3s kubectl -n felis logs deploy/felis-postgres -c upgrade-restore
```

If the migration fails, the original data is unchanged. Once the cause is solved, usually a lack of space, it is tried again automatically.

After the migration, the old data stays where it was. Once the platform is confirmed to work, delete the old data to free the space:

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- sh -c 'ls -d /var/lib/postgresql/data/pgdata-*'
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- rm -rf /var/lib/postgresql/data/<directory listed by the previous command>
```

The database cannot return to an older major version. If the log shows `database files are incompatible with server`, or Helm reports `PostgreSQL cannot move to an older major version`, run the install command again.

## Reference {#upgrade-reference}

### Restarts during an upgrade {#restarts}

| Component | During the upgrade |
| --- | --- |
| Panel | Stops, the structure of the database is updated, and the new version starts. Pages opened before the upgrade report that the panel was updated, and continue to work after a reload |
| Game proxy | Restarts and disconnects all players |
| Login space | Restarts |
| Lobby and servers of users | Keep running, and use the platform components of the new version at their next start |
| Database and image registry | Restart only if the new version replaces their image |
| Cloudflare connector | If the new version replaces its image, the new connector connects before the old one stops, about a minute after the panel has started; the panel stays reachable |

### Development snapshots {#dev-channel}

`--dev` always installs the latest development snapshot, and the installer cannot install a particular one. To do so, look up the chart version of that snapshot with `helm history` (its format is `0.0.0-main.<UTC time>`), then run:

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  -n felis --reset-then-reuse-values --version 0.0.0-main.<UTC time>
```

If the command reports that the `MinecraftServer` CRD in the cluster is older, Helm has changed nothing. Run the `helm show crds …` command from the message first, then repeat the command above. With Helm 4.x on the host, add `--server-side=false` to `helm upgrade`.

If the platform uses a development snapshot and the install command is run without `--dev`, the latest release is installed only if it is newer than the installed snapshot; otherwise the installer stops and leaves Felis unchanged.

### What the installer does {#upgrade-steps}

1. Upgrades k3s if needed.
2. Downloads the target version and verifies its integrity.
3. Backs up the platform database (label `pre-migrate`; the latest 10 are kept). If this fails, the upgrade stops. If the daily database backup has been turned off with a Helm value, and in the upgrade that turns it on, this backup is not created; take a snapshot of the host before upgrading.
4. Updates the components. Settings from the panel and Helm values set earlier are kept.
5. Updates the structure of the database, starts the panel, and waits up to 20 minutes for it.
6. Copies the Java runtimes needed by servers to the image registry. If no daily backup has finished within the last 24 hours, creates a database backup.

The installer does not check the free disk space.
