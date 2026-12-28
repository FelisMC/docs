---
title: 多机部署与高可用
description: 接入第二台机器运行游戏服务器、在机器之间迁移服务器、处理失联的节点，以及安装多台主控。
---

# 多机部署与高可用 {#distributed}

Felis 默认安装在一台主机上。单台主机的资源不足时，可以接入其他 Linux 机器运行游戏服务器；需要在主控停止后继续提供服务时，可以安装多台主控。以下内容要求熟悉 Linux 与网络配置。

::: warning 实验性功能
多机部署、故障切换与主控高可用均为实验性功能，启用前请在测试环境中完成[上线验收](#acceptance)，并备份数据。
:::

## 概述 {#overview}

安装 Felis 的主机称为**主控**（控制节点），后续接入的机器称为**工作节点**（面板中显示为 Worker）。玩家始终连接主控，服务器可以运行在任意一台机器上。

- 每台服务器的世界保存在其所在机器的磁盘上，不会自动移动。
- 工作节点失联时，该节点上的服务器停止，其他服务器不受影响。
- 只有一台主控时，主控停止后整个平台不可用。

### 架构 {#architecture}

| 角色 | 运行的组件 |
| --- | --- |
| 主控 | 面板、数据库、镜像仓库、归档服务、游戏代理、登录空间与正式大厅，也可以运行游戏服务器 |
| 工作节点 | 游戏服务器及其备份、文件等任务 |

组件布局见[系统架构](/reference/architecture#multi-node)。

## 节点管理 {#node-operations}

所有者在「平台设置 → 分布式」中管理节点：

- 「集群节点」显示各节点的状态与其上的服务器，提供「批准」与「故障切换」。
- 「故障切换」设置自动故障切换与世界副本，见[自动故障切换](#automatic-failover)。

管理员创建服务器时，在「执行位置」中选择节点。普通用户创建的服务器由平台决定位置。

## 接入工作节点 {#add-workers}

### 准备 {#requirements}

- 工作节点为 64 位 Linux，CPU 架构与主控相同，尚未安装 k3s。
- 主控与工作节点均使用固定地址，见[固定地址](/guide/requirements#static-address)。
- k3s 版本须与主控相同，使用下方的命令安装即可满足。

::: warning 接入过程会重新运行安装命令
第 6 步在主控上重新运行安装命令。有新版本时，该命令同时升级 Felis，并断开全部玩家。请选择空闲时间执行，或按该步骤的说明固定版本。
:::

### 步骤 {#add-worker-steps}

1. **开放端口。** 端口只对另一台机器开放，不要对互联网开放：

   | 位置 | 端口 | 允许的来源 |
   | --- | --- | --- |
   | 主控 | 6443/tcp、8472/udp | 工作节点 |
   | 工作节点 | 8472/udp | 主控 |

   在主控上，按主控的防火墙执行：

   ::: code-group

   ```bash [firewalld（Rocky、CentOS、Fedora 等）]
   sudo felis node allow-peer <工作节点地址>
   ```

   ```bash [ufw（Ubuntu、Debian）]
   sudo ufw allow from <工作节点地址> to any port 6443 proto tcp
   sudo ufw allow from <工作节点地址> to any port 8472 proto udp
   ```

   :::

   工作节点使用 firewalld 时，由第 3、4 步自动设置，无需操作。使用 ufw 时，在工作节点上执行：

   ::: code-group

   ```bash [仅限 Ubuntu、Debian（ufw）]
   sudo ufw allow from <主控地址> to any port 8472 proto udp
   sudo ufw allow from 10.42.0.0/16
   sudo ufw allow from 10.43.0.0/16
   ```

   :::

   云服务商设有安全组时，在安全组中同样按上表放行。

2. **创建接入令牌。** 在主控上执行。令牌只能使用一次，10 分钟内有效，可以通过 `--ttl` 延长至 1 小时：

   ```bash
   sudo felis node token --ttl 30m --out /root/worker.token
   ```

   通过 SCP 将 `/root/worker.token` 传输到工作节点。同时接入多个节点时，为每个节点各创建一个令牌；新加入并就绪的节点数量达到有效令牌的数量后，这些令牌自动撤销。

3. **安装工作节点。** 在工作节点上执行第 2 步输出的安装命令，其版本与主控一致。主控为开发快照时，该命令为：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --worker --dev
   ```

   安装器按 `[1/4]` 至 `[4/4]` 显示进度，最后一项为「安装 felis 命令」。主机没有交换空间时，该命令同时创建[交换文件](/guide/requirements#swap)。

4. **加入集群。** 在工作节点上执行：

   ```bash
   sudo felis node join --server https://<主控地址>:6443 --token-file /root/worker.token
   ```

   附加 `--name` 可以指定节点名称，省略时使用主机名；已加入的节点保持加入时的名称，更改主机名不影响节点。命令等待节点加入，最长 2 分钟；未能加入时显示原因，处理后重新执行同一条命令。完成后，在主控与工作节点上删除 `/root/worker.token`；该文件存在时，无法再次以同一路径创建令牌。

5. **确认节点已加入。** 在主控上执行 `sudo felis node list`，列表中应出现新节点。

6. **启用多机模式。** 在主控上重新运行安装命令。主控为开发快照时：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev
   ```

   主控为发布版本时，使用当前版本可以避免升级。先执行 `sudo felis version` 查看版本，再执行：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/vX.Y.Z/deploy/install.sh | sudo bash -s -- --version vX.Y.Z
   ```

   每次接入新节点后都须执行该步骤，它同时阻止游戏服务器访问新节点的地址。

7. **批准节点。** 打开「平台设置 → 分布式」，在「集群节点」中选择该节点的「批准」。「节点操作」随即填入该节点的名称，打开其中的确认开关，再选择「执行操作」。任务完成后，节点显示为「已批准」。

原有服务器继续运行在原来的机器上。需要移动时，使用[停服迁移](#migrate-server)。

工作节点上的服务器使用[额外端口](/guide/server-settings#extra-ports)时，还须在该工作节点的安全组与防火墙中放行面板显示的外部端口（30000–32767）。

在已加入的工作节点上重新运行第 3 步的命令，可以更新该节点的 k3s。节点保持已加入与已批准的状态，无需新的令牌，见[升级 k3s](/operations/upgrade#k3s)。

### 批准被拒绝 {#node-approval}

节点批准前不会运行游戏服务器。批准时，平台检查节点是否在线，以及 CPU 架构与 k3s 版本是否与主控一致。

| 提示 | 处理方法 |
| --- | --- |
| `candidate node … kubelet version … does not match controller …` | k3s 版本不同。先在主控上重新运行安装命令，再在工作节点上重新运行[第 3 步](#add-worker-steps)的命令，然后再次批准 |
| `candidate node … architecture … does not match controller …` | CPU 架构不同。更换为与主控架构相同的机器 |
| 节点失联 | 检查 8472/udp 与 6443/tcp，在工作节点上执行 `sudo journalctl -u k3s-agent -n 100` |

### 令牌与放行规则 {#node-tokens}

以下命令均在主控上执行。列出接入令牌：

```bash
sudo felis node token list
```

撤销未使用的令牌：

```bash
sudo felis node token revoke <令牌 ID>
```

工作节点不再使用时，按主控的防火墙移除为它添加的放行规则：

::: code-group

```bash [firewalld（Rocky、CentOS、Fedora 等）]
sudo felis node revoke-peer <工作节点地址>
```

```bash [ufw（Ubuntu、Debian）]
sudo ufw delete allow from <工作节点地址> to any port 6443 proto tcp
sudo ufw delete allow from <工作节点地址> to any port 8472 proto udp
```

:::

移除工作节点的完整步骤见[卸载工作节点](/operations/uninstall#uninstall-worker)。

## 停服迁移 {#migrate-server}

将服务器连同世界移动到另一个节点：

1. 由管理员停止服务器，等待状态变为「已停止」。
2. 在「服务器」列表中，选择该服务器右侧的「停服迁移」，选择目标节点，再选择「开始迁移」。
3. 等待显示「迁移完成，等待手动启动」。关闭页面不影响迁移。
4. 启动服务器并检查世界。

从未启动过的服务器尚无世界，须先启动一次，停止后再迁移。

服务器的地址与所有者保持不变。原节点上的世界保留 7 天，在服务器已从新节点启动并产生更新的完好备份后自动移除。

迁移期间，原节点或目标节点离线不超过 5 分钟时，迁移等待其恢复后继续；超过 5 分钟时，迁移失败。世界归档完成后，迁移不再需要原节点。

迁移失败时，服务器保持停止，在重试成功或放弃迁移之前不能启动。原世界不受影响：

- 排除原因（通常为目标节点磁盘不足或失联）后，选择「重试」。世界存档损坏时，重试会重新归档原世界，须原节点在线。
- 目标节点无法恢复时，选择「放弃迁移」，无须目标节点在线。服务器留在原节点并恢复可用。

## 故障切换 {#failover}

工作节点失联后，可以使用每台服务器最新的备份，在另一个节点上恢复。该备份之后的进度会丢失，丢失的时长由[世界副本](#world-replicas)的间隔决定。

### 手动故障切换 {#manual-failover}

1. 打开「平台设置 → 分布式」，在「集群节点」中找到失联的节点，选择「故障切换」。
2. 核对列出的服务器与备份时间。以下服务器留在原节点：没有完好备份的服务器、仅剩早于最近一次恢复的备份的服务器，以及正在等待放弃或删除的服务器。
3. 在「恢复到」中选择目标节点。
4. 输入节点名称，选择「开始故障切换」。

平台先隔离失联节点，再逐台恢复服务器。切换前运行中的服务器在恢复后自动启动。节点在隔离完成前恢复上线时，切换取消，服务器留在原节点，并恢复切换前的运行状态。节点已从集群中删除时，列表显示「已从集群移除」，处理步骤相同。

切换失败的服务器保持停止，对话框中显示原因。排除原因后，对该节点重复以上步骤。备份已损坏时，再次切换使用其余备份中最新的完好备份。放弃失败的切换后，服务器留在失联节点；自动故障切换不再处理该服务器，仍可手动切换。

没有完好备份的服务器无法切换。确认其世界无法找回后，可以删除该服务器，步骤见[放弃或删除服务器](/guide/delete-server#give-up-or-delete)。

正在等待放弃或删除的服务器在节点恢复后归档并移除。需要切换时，先在服务器页面选择「撤销」。

失联的工作节点上没有需要切换的服务器，且不再使用该节点时，在主控上将其移除，步骤见[卸载工作节点](/operations/uninstall#uninstall-worker)：

```bash
sudo k3s kubectl delete node <节点名称>
```

### 自动故障切换 {#automatic-failover}

在「平台设置 → 分布式 → 故障切换」中设置：

| 设置 | 取值 | 默认值 |
| --- | --- | --- |
| 自动故障切换 | 开或关 | 关 |
| 自动切换前的失联时长（分钟） | 10–1440 | 15 |
| 世界副本间隔（分钟） | 0（关闭）或 15–1440 | 60 |

启用后，平台在以下条件全部满足时自动切换：

- 节点的失联时间超过设定的时长，且没有其他节点在其失联前后一小时内失联。
- 主控在线。

服务器恢复到用户服务器最少的在线节点。多个节点在一小时内先后失联时，原因通常为主控的网络故障，平台等待所有者处理。失联更早的节点与已从集群中删除的节点不影响该判断；已删除节点上的服务器同样自动切换。因目标节点暂时不可用等原因未能开始切换的服务器，每 5 分钟重试一次；切换开始后失败的服务器保持停止，不会自动重试。

失联时长设置得过短时，短暂的网络中断也会触发切换。

### 世界副本 {#world-replicas}

平台按设定的间隔，为运行在工作节点上的服务器创建备份，用于故障切换。启用主控高可用后，运行在主控上的服务器同样创建副本。副本在备份列表中显示为「故障切换副本」。

- 每台服务器保留最新的 2 份，最长 48 小时，不占用其他备份的份数。副本是服务器最新的备份时，保留至产生更新的备份。
- 运行中的服务器在创建时继续运行，短暂停止存档，并须启用 RCON。
- 已停止或休眠的服务器，仅在世界有变化或当前所有者尚无该世界的备份时创建副本。

### 失联节点恢复上线 {#fenced-nodes}

节点恢复后保持隔离，不会运行服务器。重新使用的方法取决于节点类型：

- **工作节点**：在「集群节点」中选择该节点的「批准」，打开确认开关，再选择「执行操作」。
- **主控**：在「集群节点」中选择该主控的「恢复使用」。

已经切换的服务器保留在新节点上。原世界不会自动清理，保留至管理员移除或服务器被删除。

## 主控高可用 {#controller-ha}

三台或更多主控共同运行平台，任意一台失联时，面板、数据库与玩家入口在其他主控上继续运行：

- 在线的主控须超过半数，平台才能运行。三台主控可以容忍一台失联。
- 数据库、备份、镜像仓库、登录空间与正式大厅的数据在三台主控上各保存一份。
- 主控断电或断网后，其上的组件在另一台主控上重新启动，通常需要约三分钟，最长约四分钟。主机仍有响应而 k3s 已停止时，需要约 15 分钟。
- 主控仅与其他主控断开、自身仍在运行时，断开期间通过该主控作出的更改会丢失。
- 每台主控都开放游戏端口 25565。域名解析到哪些主控由管理员决定，例如添加多条 A 记录或使用外部负载均衡。通过不同主控进入的玩家之间不能使用 `/invite`。
- 通过 IP 地址直接访问面板时，只有正在运行面板接口的主控响应 30443 端口，主控切换后响应的地址随之改变。需要固定的访问地址时，在全部主控之前使用对 30443 端口进行健康检查的负载均衡，或使用 [Cloudflare Tunnel](/operations/access)。
- 用户服务器的世界仍只保存在其所在的机器上，通过[故障切换](#failover)恢复。

::: warning 只能在全新安装时启用
未以 `--ha` 安装的平台不能直接转换，也不能加入新主控。须先配置[异地副本](/operations/offsite#offsite-configure)，按本节安装新的主控，再[从异地副本重建](/operations/offsite#rebuild)。
:::

### 环境要求 {#controller-ha-requirements}

- 安装包含主控高可用的版本。v0.1.0 不包含该功能，须附加 `--dev` 安装开发快照；版本不符合要求时，安装器在更改系统前停止。
- 至少三台主控，CPU 架构相同，使用固定地址，主机名互不相同，相互之间的网络延迟低。
- 以下端口只对其他主控开放：6443/tcp、2379–2380/tcp、10250/tcp 与 8472/udp。
- 每台主控的磁盘不小于 126 GiB，可用空间不小于 88 GiB，且超过磁盘容量的 25%。每台主控保存一份完整的平台数据，默认合计约 88 GiB。不满足时，安装器在更改系统前停止。

磁盘容量接近最低要求时，安装器不创建[交换文件](/guide/requirements#swap)。主机没有交换空间时，空闲的服务器停止，不进入休眠。

安装器按 `[1/6]` 至 `[6/6]` 显示进度，其中 `[4/6]`「准备多副本存储 (Longhorn)」自动安装用于复制数据的 Longhorn 与 iSCSI 组件。

### 安装主控 {#controller-ha-install}

::: warning 接入过程会重新运行安装命令
第 4 步在新主控上运行完整的安装命令。有新版本时，该命令同时升级 Felis，并断开全部玩家。请选择空闲时间执行，或按该步骤的说明固定版本。
:::

1. **安装第一台主控。** 执行安装命令，并附加 `--ha`：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- --dev --ha
   ```

   完成后按[完成初始化](/guide/deployment#setup-wizard)创建所有者。

2. **复制服务器令牌。** 通过 SCP，将第一台主控的 `/var/lib/rancher/k3s/server/token` 复制到新主控，保存为 `/root/server.token`。

   ::: danger 妥善保管该令牌
   服务器令牌可以控制整个集群，且不会过期。传输时须使用 SSH 或 SCP，并确认文件仅 root 可读。
   :::

3. **开放端口。** 在每台已有的主控上，按该主控的防火墙执行：

   ::: code-group

   ```bash [firewalld（Rocky、CentOS、Fedora 等）]
   sudo felis node allow-controller <新主控地址>
   ```

   ```bash [ufw（Ubuntu、Debian）]
   sudo ufw allow from <新主控地址> to any port 6443,2379:2380,10250 proto tcp
   sudo ufw allow from <新主控地址> to any port 8472 proto udp
   ```

   :::

   新主控使用 firewalld 时，由第 4 步自动设置，无需操作。使用 ufw 时，先在新主控上添加[主机防火墙](/guide/requirements#firewall)中的规则，再为每台已有的主控执行一次：

   ::: code-group

   ```bash [仅限 Ubuntu、Debian（ufw）]
   sudo ufw allow from <已有主控地址> to any port 6443,2379:2380,10250 proto tcp
   sudo ufw allow from <已有主控地址> to any port 8472 proto udp
   ```

   :::

   云服务商设有安全组时，在安全组中同样放行[环境要求](#controller-ha-requirements)中的端口。

4. **加入新主控。** 在新主控上执行。新主控使用 firewalld 时，为每台已有的主控附加一个 `--peer`，其他情况可以省略：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- \
     --dev --join-controller --server https://<已有主控地址>:6443 --token-file /root/server.token \
     --peer <已有主控地址>
   ```

   已有主控为发布版本时，使用当前版本可以避免升级。先在已有主控上执行 `sudo felis version` 查看版本，再在新主控上执行：

   ```bash
   curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/vX.Y.Z/deploy/install.sh | sudo bash -s -- \
     --version vX.Y.Z --join-controller --server https://<已有主控地址>:6443 --token-file /root/server.token \
     --peer <已有主控地址>
   ```

   完成后删除 `/root/server.token`。

5. **在已有的工作节点上放行新主控。** 没有工作节点时跳过。工作节点使用 firewalld 时，附加 `--peer <新主控地址>` 重新运行其安装命令；使用 ufw 时，在工作节点上执行：

   ::: code-group

   ```bash [仅限 Ubuntu、Debian（ufw）]
   sudo ufw allow from <新主控地址> to any port 8472 proto udp
   ```

   :::

6. 重复第 2 至 5 步，直到至少有三台主控。

升级时，在每台主控上依次运行[安装命令](/operations/upgrade#update)，无需附加 `--ha`。安装命令只升级所在主机的 k3s，一台完成后再处理下一台。

### 为多台主控接入工作节点 {#controller-ha-workers}

步骤与[接入工作节点](#add-workers)相同，并有以下区别：

- 在每台主控上放行工作节点的地址，命令见[接入工作节点](#add-worker-steps)的第 1 步。
- 工作节点使用 firewalld 时，安装时为每台主控附加一个 `--peer`：

  ```bash
  curl -fsSL https://raw.githubusercontent.com/FelisMC/Felis/main/deploy/install.sh | sudo bash -s -- \
    --worker --dev --peer <主控 1 地址> --peer <主控 2 地址> --peer <主控 3 地址>
  ```

- 工作节点使用 ufw 时，`--peer` 不起作用。在工作节点上放行内部网段，并为每台主控放行一次 8472/udp：

  ::: code-group

  ```bash [仅限 Ubuntu、Debian（ufw）]
  sudo ufw allow from 10.42.0.0/16
  sudo ufw allow from 10.43.0.0/16
  sudo ufw allow from <主控 1 地址> to any port 8472 proto udp
  sudo ufw allow from <主控 2 地址> to any port 8472 proto udp
  sudo ufw allow from <主控 3 地址> to any port 8472 proto udp
  ```

  :::

### 移除主控 {#controller-ha-remove}

每次只移除一台，并在移除下一台之前删除其节点。移除后仍在线的主控须超过半数，否则卸载脚本拒绝执行。存在永久离线的主控时，先按第 2 步删除该节点。

1. 将该主控上的用户服务器[迁移](#migrate-server)到其他节点，然后在该主控上停止 k3s，或[卸载 k3s](/operations/uninstall#uninstall-ha)。
2. 在其余任意一台主控上删除该节点：

   ```bash
   sudo k3s kubectl delete node <节点名称>
   ```

3. 在其余每台主控上，按该主控的防火墙移除放行规则：

   ::: code-group

   ```bash [firewalld（Rocky、CentOS、Fedora 等）]
   sudo felis node revoke-controller <已移除主控的地址>
   ```

   ```bash [ufw（Ubuntu、Debian）]
   sudo ufw delete allow from <已移除主控的地址> to any port 6443,2379:2380,10250 proto tcp
   sudo ufw delete allow from <已移除主控的地址> to any port 8472 proto udp
   ```

   :::

移除后，主控数量不应少于三台。

## 网络与隔离 {#isolation}

- 游戏服务器不能访问任何节点的地址与局域网。加入新节点后重新运行安装命令，使该限制覆盖新节点。
- 游戏进程以非 root 用户运行，不能访问集群的管理接口。
- 节点的地址或防火墙发生变化后，先停止其上的服务器，再按[失联节点恢复上线](#fenced-nodes)中工作节点的方法重新批准该节点。

跨公网连接节点的方法见 [k3s 文档](https://docs.k3s.io/networking/distributed-multicloud)。

## 上线验收 {#acceptance}

正式使用前，在测试环境中使用至少三台机器完成以下检查：

- 玩家可以进入运行在工作节点上的服务器，休眠、唤醒、备份与恢复均正常。
- 将服务器从一个工作节点迁移到另一个，世界完整，地址与所有者不变。
- 关闭一个工作节点，按面板提示完成故障切换，丢失的进度与备份时间一致。
- 该节点重新启动后，批准之前不运行任何服务器。
- 启用自动故障切换时，单个节点失联触发切换，两个节点在一小时内先后失联不触发切换。
- 使用主控高可用时，切断其中一台主控的电源，面板与玩家入口在约四分钟内恢复，数据没有丢失。
