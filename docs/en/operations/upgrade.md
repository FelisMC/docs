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
| The Java runtimes servers use, kaniko and Trivy | Copied into the in-cluster registry daily by the CronJob `felis-build-tools`; the installer also runs it once before it finishes. |
| k3s, Helm | An installed version stays as it is. Helm must be 3.14 or newer; with an older one, the installer stops and asks for an upgrade. To upgrade k3s, see the [k3s documentation](https://docs.k3s.io/upgrades/manual). |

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

1. It downloads the target chart. The chart must pin its images by digest and, for a release, name that version, or the installer refuses it.
2. It updates the CRDs in the chart with server-side apply. Helm creates CRDs only on the first installation and does not update them on upgrades.
3. It deploys with `helm upgrade --install --reset-then-reuse-values`: starting from the target chart's defaults, the Helm values of the last successful deployment carry over, and the values the installer passes on this run override them.
4. Before Helm changes any resource, it runs the Job `felis-db-backup-pre-upgrade`, which takes a database bundle labelled `pre-migrate`; see [Database backups](/en/operations/backup#bundle-schedule). When the backup fails, the upgrade stops and the cluster is left as it was.
5. Helm updates the resources. The new felis-api pod first runs the database migrations in its init container `migrate`, and starts only once they finish.
6. The installer waits up to about 5 minutes for felis-api to become ready and prints the pod state meanwhile; when the pod shows `CrashLoopBackOff` or an image pull failure, it prints felis-api's recent log.
7. The installer runs `felis-build-tools`, `felis-db-backup` and `felis-update-check` once.

Worker nodes need no upgrade of their own: the pods on them use the images the chart names, and the `felis` command on a worker is used only to join the cluster.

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

## PostgreSQL major versions {#postgresql-major}

The database's data is kept on the volume `felis-postgres-data`, which only the PostgreSQL major version that created it can read. The chart currently pins PostgreSQL 18. When the target chart changes the PostgreSQL major version, felis-postgres cannot start after the upgrade, and its log shows `database files are incompatible with server`. The database files have not been changed; [rolling back](#rollback) to the previous revision brings it back. A cluster installation offers no step yet for moving the data across PostgreSQL major versions.

## When an upgrade fails {#failed-update}

When an upgrade fails, Helm marks the release as failed, and the components already started keep running. Once the cause is fixed, run the same install command again, and the installer continues the upgrade on the failed release. When the previous run was interrupted while Helm was working, the next run deals with the interrupted release first: an unfinished first installation is removed and installed again, and an unfinished upgrade or rollback is rolled back to the previous revision before the upgrade continues.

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

Database migrations only run forward. When the target revision's felis-api does not know a migration the database has already applied, its init container `migrate` fails with `database schema is newer than this felis build`, and felis-api cannot start. Roll back to the newest revision with `helm rollback`, or run the install command again. The `pre-migrate` bundle taken before the upgrade is kept on the volume `felis-backups` and can be restored in the panel, see [Restoring the database](/en/operations/backup#restore-database); felis-api brings the database schema up to the current version again as it starts after the restore.
