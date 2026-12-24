---
title: 升级
description: 查看可用版本，重新运行安装命令升级 Felis，了解升级期间的重启，以及处理升级失败与回滚。
---

# 升级 {#upgrade}

本页面向运维人员，说明如何查看可用版本、升级 Felis、升级期间哪些组件会重启，以及升级失败或需要退回时如何处理。发布通道的区别见[安装与部署](/guide/deployment#channels)。

## 查看可用版本 {#component-versions}

CronJob `felis-update-check` 每天 04:15（主机时区）检查 felis-api 是否有新版本，结果显示在面板「维护与备份 → 版本更新」的「组件版本」卡片中，包括已安装版本、更新版本与状态。开发快照比较构建所用的提交与 `main` 分支的最新提交，`main` 有新提交时显示「有可用更新」。Felis 不会自动应用更新。

最近一次检查超过 26 小时时，卡片显示「检查已逾期」。立即运行一次检查并查看其日志：

```bash
sudo k3s kubectl -n felis create job felis-update-check-$(date +%s) --from=cronjob/felis-update-check
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=update-check --tail=50
```

运行时间由 Helm 参数 `cronjobs.updateCheck.schedule` 决定，见[Helm 参数](/reference/configuration#helm-values)。

升级时各组件的处理方式如下：

| 组件 | 升级时的处理 |
| --- | --- |
| felis-api、felis-operator、游戏代理、登录空间、大厅、PostgreSQL、镜像仓库、cloudflared | 使用目标版本 chart 按摘要固定的镜像。PostgreSQL 更换大版本时见[PostgreSQL 大版本](#postgresql-major)。 |
| 服务器使用的 Java 运行时、BuildKit 与 Trivy | 由 CronJob `felis-build-tools` 每天复制到集群内镜像仓库，安装器在安装结束前另外运行一次。BuildKit 与 Trivy 仅在启用[自定义容器镜像](/guide/administration#runtime-mode)时复制，开启该功能时立即复制一次。 |
| k3s | 升级到安装器固定的版本，每次最多升一个小版本，见[升级 k3s](#k3s)。 |
| Helm | 已安装时保持现有版本。Helm 须为 3.14 或更高版本，较旧时安装器停止并提示升级。 |

## 升级 Felis {#update}

在主控主机上重新运行安装命令即可升级。安装命令可以重复执行，已生成的密钥、数据卷、面板中保存的设置与此前设置的 Helm 参数继续沿用。

1. 在「组件版本」卡片中确认目标版本。
2. 选择玩家较少的时段。升级会重建游戏代理，所有在线玩家断开，见[升级期间的重启](#restarts)。
3. 以安装时使用的通道运行安装命令。开发快照：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
   ```

   指定发布版本时，将 `--dev` 换成 `--version vX.Y.Z`。不带通道参数时，安装器安装最新的稳定发布版本。

4. 确认控制面已运行新版本：

   ```bash
   sudo felis status
   sudo felis version
   ```

安装器依次执行以下步骤，任一步失败即停止，处理方法见[升级失败时](#failed-update)：

1. 主控主机上的 k3s 早于安装器固定的版本时，先升级 k3s，见[升级 k3s](#k3s)。
2. 下载目标版本的 chart。chart 须按摘要固定镜像，安装发布版本时还须指向该版本，否则安装器拒绝安装。
3. 以服务端应用（server-side apply）更新 chart 中的 CRD。Helm 只在首次安装时创建 CRD，升级时不更新它们。
4. 以 `helm upgrade --install --reset-then-reuse-values` 部署：以目标版本 chart 的默认值为基础，沿用上一次成功部署的 Helm 参数，安装器本次传入的参数覆盖同名参数。
5. Helm 在修改任何资源之前运行 Job `felis-db-backup-pre-upgrade`，创建标签为 `pre-migrate` 的数据库备份包，见[数据库备份](/operations/backup#bundle-schedule)。备份失败时升级停止，集群保持原状。
6. Helm 更新各项资源。felis-api 的新 Pod 先由初始化容器 `migrate` 执行数据库迁移，迁移完成后才启动。
7. 安装器等待 felis-api 就绪，最长约 5 分钟，期间打印 Pod 状态；Pod 出现 `CrashLoopBackOff` 或镜像拉取失败时，打印 felis-api 的最近日志。
8. 安装器列出 k3s 版本与主控不同的工作节点，并打印在这些节点上运行的升级命令。
9. 安装器立即运行一次 `felis-build-tools`、`felis-db-backup` 与 `felis-update-check`。

工作节点上的 Pod 使用 chart 指定的镜像，随主控一同升级。工作节点上的 k3s 须在该节点上单独升级，见[升级 k3s](#k3s)。

### 升级期间的重启 {#restarts}

| 组件 | 升级时的行为 |
| --- | --- |
| felis-api | 镜像或配置变化时重建。启用上传卷（默认）时先停止旧 Pod 再启动新 Pod，面板与 API 在数据库迁移和启动期间不可用。 |
| felis-operator | 镜像变化时重建。重建期间，服务器的启动、停止等操作推迟到新 Pod 就绪后执行。 |
| 游戏代理 `felis-velocity` | 每个版本使用不同的代理镜像，升级时重建，所有在线玩家断开。 |
| 登录空间与大厅 | felis-api 启动后，将仍使用 Felis 镜像的登录空间或大厅切换到新版本的镜像，operator 随即重建其 Pod；在面板中改用其他镜像的保持该镜像。 |
| felis-postgres、镜像仓库 | 仅在 chart 更换其镜像时重建。felis-postgres 重建期间，API 请求失败。 |
| 用户的游戏服务器 | 运行中的服务器不因平台升级而重启，下次启动时使用新版本的平台组件。新版本以其他方式修改了游戏 Pod 时，运行中的服务器重启一次。 |

### 开发快照 {#dev-channel}

`main` 分支的每次构建发布一个版本号为 `0.0.0-main.<UTC 时间>` 的 chart，并按摘要固定该次构建的镜像。以 `--dev` 运行安装命令时，安装器安装其中最新的一个；不带 `--dev` 运行时，安装器改为安装最新的稳定发布版本。

直接使用 Helm 升级到开发快照时，须以版本范围选择 chart。按语义化版本规则，`0.0.0-main.<时间>` 低于所有正式版本，单独使用 `--devel` 会选中最新的正式版本：

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm upgrade felis oci://ghcr.io/felismc/charts/felis \
  -n felis --reset-then-reuse-values --version '>=0.0.0-main.0 <0.0.0-n'
```

## 升级 k3s {#k3s}

每个 Felis 版本的安装器固定一个 k3s 版本。在主控主机上重新运行安装命令时，安装器按已安装的 k3s 版本处理：

| 已安装的 k3s | 安装器的处理 |
| --- | --- |
| 早于固定版本，且相差一个小版本以内 | 先升级到固定版本，再部署 Felis。k3s 重启期间，运行中的 Pod 继续运行，Kubernetes API 与面板短暂不可用。 |
| 早于固定版本，且相差超过一个小版本 | 保持现有版本并打印警告。Kubernetes 只支持逐个小版本升级，须按 [k3s 文档](https://docs.k3s.io/upgrades/manual)逐个小版本升级，再重新运行安装命令。 |
| 等于或晚于固定版本 | 保持现有版本。 |

升级时，安装器只替换 k3s 程序文件并重启 k3s 服务，服务的启动参数与环境变量保持不变。

主控升级完成后，安装器列出 k3s 版本与主控不同的工作节点，并打印升级命令。在每个工作节点上运行该命令，开发快照的命令如下：

```bash
curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --worker
```

安装发布版本时，安装器打印的命令带有 `--version` 与 `--cli-sha256`，与主控使用同一版本。工作节点上的安装器按上表升级 k3s 并重启 k3s-agent，该节点上运行的游戏服务器继续运行。主控的 k3s 早于固定版本时，工作节点保持现有版本，须先升级主控。

查看各节点的 k3s 版本：

```bash
sudo k3s kubectl get nodes -o wide
```

## PostgreSQL 大版本 {#postgresql-major}

数据库数据保存在卷 `felis-postgres-data` 中，只能由创建它的 PostgreSQL 大版本读取。chart 当前使用 PostgreSQL 18，卷的注解 `felis.lolicon.best/postgres-major` 记录数据所属的大版本。目标版本的 chart 更换 PostgreSQL 大版本时，felis-postgres 在启动前迁移数据：

1. 初始化容器 `upgrade-dump` 以原大版本的镜像（Helm 参数 `postgres.upgradeFrom`）启动数据库，将数据库导出到卷上的 `upgrade/felis.dump`，再把原数据目录改名为 `pgdata-<原大版本>-<UTC 时间>`。
2. 初始化容器 `upgrade-restore` 以新版本建立一个新的数据目录并导入导出文件。导入完整结束后，新目录才成为正式数据目录，导出文件随之删除。
3. felis-postgres 以新版本启动。下一次运行安装命令时，chart 确认数据库已在新版本上运行，更新卷的注解并移除第 1 步。

迁移期间 felis-api 的请求失败，所需时间随数据库大小增加。卷上须有约为数据库两倍大小的可用空间。迁移失败时，原数据目录保持不变或已改名保留，Pod 自动重试；排除原因（多为卷空间不足）后迁移继续。查看进度：

```bash
sudo k3s kubectl -n felis logs deploy/felis-postgres -c upgrade-dump
sudo k3s kubectl -n felis logs deploy/felis-postgres -c upgrade-restore
```

原数据目录保留在卷上，占用与迁移前的数据库相同的空间。确认新版本运行正常后，列出并删除它：

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- sh -c 'ls -d /var/lib/postgresql/data/pgdata-*'
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- rm -rf /var/lib/postgresql/data/pgdata-<原大版本>-<UTC 时间>
```

迁移后的数据只能由新版本读取。回滚到使用原大版本的修订后，felis-postgres 无法启动，日志显示 `database files are incompatible with server`；此时重新运行安装命令，回到当前版本。卷上的数据属于比 chart 更新的大版本时，Helm 拒绝部署并输出 `PostgreSQL cannot move to an older major version`。

## 升级失败时 {#failed-update}

升级失败时，Helm 将该次发布标记为失败，已经启动的组件继续运行。排除原因后重新运行同一条安装命令，安装器在失败的发布上继续升级。上一次运行在 Helm 执行期间被中断时，安装器下次运行时先处理中断的发布：未完成的首次安装被清除后重新安装，未完成的升级或回滚被丢弃，安装器从最近的修订继续升级。

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 输出 `pre-upgrade hooks failed`，Job `felis-db-backup-pre-upgrade` 失败 | 升级前的数据库备份失败，集群未被修改。 | 见[数据库备份过期](/operations/troubleshooting#database-backup-overdue)。 |
| felis-api 停留在 `Init:`，初始化容器 `migrate` 失败 | 数据库迁移失败。 | 查看 `sudo k3s kubectl -n felis logs deploy/felis-api -c migrate`，见[数据库不可用](/operations/troubleshooting#database-unavailable)。 |
| Pod 出现 `ErrImagePull` 或 `ImagePullBackOff` | 节点无法访问 `ghcr.io` 或 `docker.io`。 | 恢复节点的出站访问，见[网络](/guide/requirements#network)。 |
| 安装器提示 felis-api 未在规定时间内就绪 | felis-api 或其依赖的组件未能启动。 | 见[服务未运行](/operations/troubleshooting#services-down)。 |

## 回滚 {#rollback}

Helm 保留每次部署的修订记录。查看修订并回滚到其中一个：

```bash
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm history felis -n felis
sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm rollback felis <修订号> -n felis
```

回滚恢复该修订的 chart、镜像与 Helm 参数，数据卷、Secret `felis-config` 与面板中保存的设置保持当前内容。

系统生成的凭据仅在缺失时由 Helm 写入，回滚保持其当前值，包括在面板中轮换过的凭据。首次安装的修订以及早期版本 chart 创建的修订记录了当时的凭据值；回滚到这类修订后，在「平台设置 → 访问与安全 → 凭据轮换」中重新轮换数据库密码与各项令牌，见[轮换凭据](/reference/configuration#rotate-credentials)。

数据库迁移只能向前执行。目标修订的 felis-api 不认识数据库中已执行的迁移时，其初始化容器 `migrate` 失败，日志显示 `database schema is newer than this felis build`，felis-api 无法启动。此时以 `helm rollback` 回到最新的修订，或重新运行安装命令。升级前创建的 `pre-migrate` 备份包保存在卷 `felis-backups` 中，可在面板中恢复，见[恢复数据库](/operations/backup#restore-database)；恢复后 felis-api 启动时再次将数据库架构升级到当前版本。
