---
title: Upgrading
description: Checking for new versions, upgrading Felis by rerunning the install command, the restarts during an upgrade, and handling failed upgrades and rollbacks.
---

# Upgrading {#upgrade}

This page is for operators. It explains how to check for new versions, how to upgrade Felis, which components restart during an upgrade, and what to do when an upgrade fails or has to be undone. The release channels are compared in [Installation](/en/guide/deployment#channels).

## Checking for new versions {#component-versions}

The CronJob `felis-update-check` checks daily at 04:15 (host time zone) whether felis-api has a newer version, and the result appears on the **Component versions** card under **Maintenance & Backups → Updates**: the installed version, the newer version and the state. A development snapshot compares the commit it was built from with the newest commit on `main`, and shows **Update available** when `main` has moved on. Felis never applies an update by itself.

When the latest check is more than 26 hours old, the card shows **Check overdue**. To run a check now and read its log:

```bash
sudo k3s kubectl -n felis create job felis-update-check-$(date +%s) --from=cronjob/felis-update-check
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=update-check --tail=50
```

The schedule is the Helm value `cronjobs.updateCheck.schedule`; see [Helm values](/en/reference/configuration#helm-values).

How an upgrade handles each component:

| Component | During an upgrade |
| --- | --- |
| felis-api, felis-operator, the game proxy, the login space, the lobby, PostgreSQL, the image registry, cloudflared | Use the images the target chart pins by digest. For a change of PostgreSQL major version, see [PostgreSQL major versions](#postgresql-major). |
| The Java runtimes servers use, BuildKit and Trivy | Copied into the in-cluster registry daily by the CronJob `felis-build-tools`; the installer also runs it once before it finishes. BuildKit and Trivy are copied only while [Custom container images](/en/guide/administration#runtime-mode) is enabled, and once immediately when the feature is turned on. |
| k3s | Updated to the version the installer pins, at most one minor version at a time; see [Updating k3s](#k3s). |
| Helm | An installed version stays as it is. Helm must be 3.14 or newer; with an older one, the installer stops and asks for an upgrade. |

## Upgrading Felis {#update}

To upgrade, run the install command again on the controller host. The install command can be repeated: the generated secrets, the data volumes, the settings saved in the panel and the Helm values set earlier carry over.

1. Confirm the target version on the **Component versions** card.
2. Pick a quiet hour. The upgrade recreates the game proxy, which disconnects every player online; see [Restarts during an upgrade](#restarts).
3. Run the install command with the channel you installed from. For a development snapshot:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
   ```

   For a specific release, replace `--dev` with `--version vX.Y.Z`. Without a channel option, the installer installs the newest stable release.

4. Confirm that the control plane runs the new version:

   ```bash
   sudo felis status
   sudo felis version
   ```

The installer runs these steps in order and stops at the first that fails; see [When an upgrade fails](#failed-update):

1. When k3s on the controller host is older than the version the installer pins, it updates k3s first; see [Updating k3s](#k3s).
2. It downloads the target chart. The chart must pin its images by digest and, for a release, name that version, or the installer refuses it.
3. It updates the CRDs in the chart with server-side apply. Helm creates CRDs only on the first installation and does not update them on upgrades.
4. It deploys with `helm upgrade --install --reset-then-reuse-values`: starting from the target chart's defaults, the Helm values of the last successful deployment carry over, and the values the installer passes on this run override them.
5. Before Helm changes any resource, it runs the Job `felis-db-backup-pre-upgrade`, which takes a database bundle labelled `pre-migrate`; see [Database backups](/en/operations/backup#bundle-schedule). When the backup fails, the upgrade stops and the cluster is left as it was.
6. Helm updates the resources. The new felis-api pod first runs the database migrations in its init container `migrate`, and starts only once they finish.
7. The installer waits up to about 5 minutes for felis-api to become ready and prints the pod state meanwhile; when the pod shows `CrashLoopBackOff` or an image pull failure, it prints felis-api's recent log.
8. The installer lists the workers whose k3s version differs from the controller's, with the command that updates them.
9. The installer runs `felis-build-tools`, `felis-db-backup` and `felis-update-check` once.

The pods on worker nodes use the images the chart names and move to the new version with the controller. k3s on a worker is updated on that worker; see [Updating k3s](#k3s).

### Restarts during an upgrade {#restarts}

| Component | During an upgrade |
| --- | --- |
| felis-api | Recreated when its image or configuration changes. With the uploads volume (the default), the old pod stops before the new one starts, so the panel and the API are unavailable during the migrations and the start. |
| felis-operator | Recreated when its image changes. Meanwhile, server starts, stops and other operations wait until the new pod is ready. |
| The game proxy `felis-velocity` | Each version uses its own proxy image, so the upgrade recreates it, which disconnects every player online. |
| The login space and the lobby | Once felis-api starts, it switches each one still on a Felis image to the new version's image, and the operator recreates its pod. One switched to another image in the panel keeps that image. |
| felis-postgres, the image registry | Recreated only when the chart changes their image. While felis-postgres is recreated, API requests fail. |
| Users' game servers | Running servers do not restart for a platform upgrade and use the new platform components at their next start. When the new version changes game pods in another way, running servers restart once. |

### Development snapshots {#dev-channel}

Every build of the `main` branch publishes a chart versioned `0.0.0-main.<UTC time>` that pins that build's images by digest. The install command with `--dev` installs the newest of them; without `--dev`, the installer installs the newest stable release instead.

To upgrade to a development snapshot with Helm directly, select the chart with a version range. Under semantic versioning, `0.0.0-main.<time>` sorts below every release, so `--devel` alone selects the newest release:

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  -n felis --reset-then-reuse-values --version '>=0.0.0-main.0 <0.0.0-n'
```

## Updating k3s {#k3s}

The installer of each Felis version pins one k3s version. When the install command runs again on the controller host, the installer acts on the installed k3s version as follows:

| Installed k3s | What the installer does |
| --- | --- |
| Older than the pinned version, within one minor version | Updates it to the pinned version, then deploys Felis. While k3s restarts, running pods keep running, and the Kubernetes API and the panel are briefly unavailable. |
| Older than the pinned version by more than one minor version | Leaves it as it is and prints a warning. Kubernetes moves up one minor version at a time; follow the [k3s documentation](https://docs.k3s.io/upgrades/manual) one minor version at a time, then run the install command again. |
| The pinned version or newer | Leaves it as it is. |

An update replaces only the k3s binary and restarts the k3s service; the service keeps its startup flags and environment.

Once the controller is updated, the installer lists the workers whose k3s version differs from the controller's and prints the command that updates them. Run it on each worker; for development snapshots, the command is:

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --worker
```

For a release, the printed command carries `--version` and `--cli-sha256` and installs the controller's version. The installer on a worker updates k3s by the table above and restarts k3s-agent; the game servers running on that worker keep running. While the controller's k3s is older than the pinned version, a worker keeps its version; update the controller first.

To see the k3s version of each node:

```bash
sudo k3s kubectl get nodes -o wide
```

## PostgreSQL major versions {#postgresql-major}

The database's data is kept on the volume `felis-postgres-data`, which only the PostgreSQL major version that created it can read. The chart currently uses PostgreSQL 18, and the volume's annotation `felis.lolicon.best/postgres-major` records the major version of its data. When the target chart changes the PostgreSQL major version, felis-postgres moves the data before it starts:

1. The init container `upgrade-dump` starts the database on an image of the previous major version (the Helm value `postgres.upgradeFrom`), dumps it to `upgrade/felis.dump` on the volume, and renames the previous data directory to `pgdata-<previous major>-<UTC time>`.
2. The init container `upgrade-restore` creates a new data directory with the new version and loads the dump into it. Only once the load is complete does the new directory become the data directory, and the dump is then deleted.
3. felis-postgres starts on the new version. The next time the install command runs, the chart confirms that the database runs on the new version, updates the volume's annotation and drops step 1.

API requests fail while the data moves, which takes longer the larger the database. The volume needs free space of about twice the database's size. When the move fails, the previous data directory is unchanged or kept under its new name, and the pod retries; once the cause is fixed (usually a full volume), the move continues. To follow it:

```bash
sudo k3s kubectl -n felis logs deploy/felis-postgres -c upgrade-dump
sudo k3s kubectl -n felis logs deploy/felis-postgres -c upgrade-restore
```

The previous data directory stays on the volume and takes as much space as the database did before the move. Once the new version runs as it should, list and delete it:

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- sh -c 'ls -d /var/lib/postgresql/data/pgdata-*'
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- rm -rf /var/lib/postgresql/data/pgdata-<previous major>-<UTC time>
```

After the move, only the new version can read the data. Rolling back to a revision on the previous major version leaves felis-postgres unable to start, with `database files are incompatible with server` in its log; run the install command again to return to the current version. When the volume holds data of a newer major version than the chart's, Helm refuses the deployment with `PostgreSQL cannot move to an older major version`.

## When an upgrade fails {#failed-update}

When an upgrade fails, Helm marks the release as failed, and the components already started keep running. Once the cause is fixed, run the same install command again, and the installer continues the upgrade on the failed release. When the previous run was interrupted while Helm was working, the next run deals with the interrupted release first: an unfinished first installation is removed and installed again, and an unfinished upgrade or rollback is discarded, and the installer continues the upgrade from the latest revision.

| Symptom | Cause | What to do |
| --- | --- | --- |
| The output says `pre-upgrade hooks failed`, and the Job `felis-db-backup-pre-upgrade` failed | The database backup before the upgrade failed; the cluster was not changed. | See [Database backup overdue](/en/operations/troubleshooting#database-backup-overdue). |
| felis-api stays at `Init:` and its init container `migrate` fails | The database migrations failed. | Read `sudo k3s kubectl -n felis logs deploy/felis-api -c migrate`, and see [Database unavailable](/en/operations/troubleshooting#database-unavailable). |
| A pod shows `ErrImagePull` or `ImagePullBackOff` | The node cannot reach `ghcr.io` or `docker.io`. | Restore the node's outbound access; see [Network](/en/guide/requirements#network). |
| The installer says felis-api did not become ready in time | felis-api or a component it depends on did not start. | See [Services not running](/en/operations/troubleshooting#services-down). |

## Rolling back {#rollback}

Helm keeps a revision for every deployment. To list the revisions and roll back to one:

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm history felis -n felis
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm rollback felis <revision> -n felis
```

A rollback restores that revision's chart, images and Helm values; the data volumes, the Secret `felis-config` and the settings saved in the panel keep their current content.

Helm writes the system-generated credentials only when they are missing, so a rollback keeps their current values, including credentials rotated in the panel. The first installation's revision and revisions created by early chart versions record the credential values of their time; after rolling back to such a revision, rotate the database password and the tokens again under **Platform settings → Access and security → Credential rotation**. See [Rotating credentials](/en/reference/configuration#rotate-credentials).

Database migrations only run forward. When the target revision's felis-api does not know a migration the database has already applied, its init container `migrate` fails with `database schema is newer than this felis build`, and felis-api cannot start. Roll back to the newest revision with `helm rollback`, or run the install command again. The `pre-migrate` bundle taken before the upgrade is kept on the volume `felis-backups` and can be restored in the panel, see [Restoring the database](/en/operations/backup#restore-database); felis-api brings the database schema up to the current version again as it starts after the restore.
