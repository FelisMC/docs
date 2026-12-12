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
| 服务器使用的 Java 运行时、kaniko 与 Trivy | 由 CronJob `felis-build-tools` 每天复制到集群内镜像仓库，安装器在安装结束前另外运行一次。 |
| k3s、Helm | 已安装时保持现有版本。升级 k3s 见 [k3s 文档](https://docs.k3s.io/upgrades/manual)。 |

## 升级 Felis {#update}

在主控主机上重新运行安装命令即可升级。安装命令可以重复执行，已生成的密钥、数据卷与面板中保存的设置继续沿用。

1. 在「组件版本」卡片中确认目标版本。
2. 选择玩家较少的时段。升级会重建游戏代理，所有在线玩家断开，见[升级期间的重启](#restarts)。
3. 曾通过 `helm upgrade` 修改过 Helm 参数时，先记下当前参数。安装器重新运行时，除其自身传入的参数外，其余参数恢复为默认值：

   ```bash
   sudo KUBECONFIG=/etc/rancher/k3s/k3s.yaml helm get values felis -n felis
   ```

4. 以安装时使用的通道运行安装命令。开发快照：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
   ```

   指定发布版本时，将 `--dev` 换成 `--version vX.Y.Z`。不带通道参数时，安装器安装最新的稳定发布版本。

5. 如果第 3 步记下了自定义参数，按[Helm 参数](/reference/configuration#helm-values)中的方法以 `--reuse-values` 重新设置这些参数。
6. 确认控制面已运行新版本：

   ```bash
   sudo felis status
   sudo felis version
   ```

安装器依次执行以下步骤，任一步失败即停止，处理方法见[升级失败时](#failed-update)：

1. 下载目标版本的 chart，以 `helm upgrade --install` 部署。安装发布版本时，chart 须指向该版本并按摘要固定镜像，否则安装器拒绝安装。
2. Helm 在修改任何资源之前运行 Job `felis-db-backup-pre-upgrade`，创建标签为 `pre-migrate` 的数据库备份包，见[数据库备份](/operations/backup#bundle-schedule)。备份失败时升级停止，集群保持原状。
3. Helm 更新各项资源。felis-api 的新 Pod 先由初始化容器 `migrate` 执行数据库迁移，迁移完成后才启动。
4. 安装器等待 felis-api 就绪，最长约 5 分钟，期间打印 Pod 状态；Pod 出现 `CrashLoopBackOff` 或镜像拉取失败时，打印 felis-api 的最近日志。
5. 安装器立即运行一次 `felis-build-tools`、`felis-db-backup` 与 `felis-update-check`。

工作节点无需单独升级：工作节点上的 Pod 使用 chart 指定的镜像，工作节点上的 `felis` 命令只用于加入集群。

### 升级期间的重启 {#restarts}

| 组件 | 升级时的行为 |
| --- | --- |
| felis-api | 镜像或配置变化时重建。启用上传卷（默认）时先停止旧 Pod 再启动新 Pod，面板与 API 在数据库迁移和启动期间不可用。 |
| felis-operator | 镜像变化时重建。重建期间，服务器的启动、停止等操作推迟到新 Pod 就绪后执行。 |
| 游戏代理 `felis-velocity` | 每个版本使用不同的代理镜像，升级时重建，所有在线玩家断开。 |
| 登录空间与大厅 | felis-api 启动后将二者切换到新版本的镜像，operator 随即重建这两个 Pod。 |
| felis-postgres、镜像仓库 | 仅在 chart 更换其镜像时重建。felis-postgres 重建期间，API 请求失败。 |
| 用户的游戏服务器 | 运行中的服务器不因平台升级而重启，下次启动时使用新版本的平台组件。新版本以其他方式修改了游戏 Pod 时，运行中的服务器重启一次。 |

### 开发快照 {#dev-channel}

`main` 分支的每次构建发布一个版本号为 `0.0.0-main.<UTC 时间>` 的 chart，并按摘要固定该次构建的镜像。以 `--dev` 运行安装命令时，安装器安装其中最新的一个；不带 `--dev` 运行时，安装器改为安装最新的稳定发布版本。

## PostgreSQL 大版本 {#postgresql-major}

数据库数据保存在卷 `felis-postgres-data` 中，只能由创建它的 PostgreSQL 大版本读取。chart 当前固定 PostgreSQL 18。若目标版本的 chart 更换了 PostgreSQL 大版本，升级后 felis-postgres 无法启动，日志显示 `database files are incompatible with server`。此时数据库文件未被修改，按[回滚](#rollback)回到上一个修订即可恢复运行。集群安装目前没有跨 PostgreSQL 大版本迁移数据的步骤。

## 升级失败时 {#failed-update}

升级失败时，Helm 将该次发布标记为失败，已经启动的组件继续运行。排除原因后重新运行同一条安装命令，安装器在失败的发布上继续升级。上一次运行在 Helm 执行期间被中断时，安装器下次运行时先处理中断的发布：未完成的首次安装被清除后重新安装，未完成的升级或回滚先退回上一个修订，再继续升级。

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

回滚恢复该修订的 chart、镜像与 Helm 参数，数据卷保持不变。回滚同时将 Secret `felis-config` 恢复为该修订部署时的内容，此后在面板中更改的根域名、访问方式或上传存储可能随之恢复，回滚后须在面板中核对这些设置。

数据库迁移只能向前执行。目标修订的 felis-api 不认识数据库中已执行的迁移时，其初始化容器 `migrate` 失败，日志显示 `database schema is newer than this felis build`，felis-api 无法启动。此时以 `helm rollback` 回到最新的修订，或重新运行安装命令。升级前创建的 `pre-migrate` 备份包保存在卷 `felis-backups` 中；集群安装目前没有从备份包恢复数据库的命令，见[恢复数据库](/operations/backup#restore-database)。
