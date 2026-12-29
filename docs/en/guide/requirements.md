---
title: Requirements
description: Host sizing, required ports, and the requirements for the system, disk, swap space, domain and clock.
---

# Requirements {#requirements}

Before installing Felis, prepare a host as follows:

| Item | Minimum | Notes |
| --- | --- | --- |
| System | 64-bit Linux with systemd | Ubuntu 24.04 LTS is recommended; see [Supported systems](#supported-hosts) |
| CPU | 2 cores | See [Sizing](#sizing) |
| Memory | 4 GB | Below 3.5 GiB, game servers cannot be created |
| Swap space | 2 GB | Created by the installer if the host has none; see [Swap space](#swap) |
| Disk | 40 GB | 60 GB or more with many worlds; see [Disk](#disk) |
| Address | A static IPv4 address | See [Static address](#static-address) |
| Inbound ports | 25565/tcp, 30443/tcp | See [Ports](#ports) |

A domain is optional. Without one, use the IP address of the host to open the panel and join the game.

## Sizing {#sizing}

### Recommended sizes {#recommendations}

| Players online at the same time | Game servers running | CPU | Memory | Game proxy heap |
| --- | --- | --- | --- | --- |
| Up to 20 | 1–2 small ones | 2 vCPU | 4 GB + 2 GB swap | 512M (default) |
| Up to 100 | 3–5 | 4 vCPU | 8–16 GB | 1G |
| Up to 300 | 5–10 | 8 vCPU | 16–32 GB | 2G |
| Over 300 | More | 8 vCPU or more | 32 GB or more | 3G–4G |

These are estimates. Actual usage depends on view distance, redstone and mods. To calculate the memory needed, take about 1.2 GB for the platform itself (about 2 GB with the lobby enabled), add the memory of all servers that run at the same time, and add a quarter.

If one host is not enough, more machines can be added; see [Multi-node and high availability](/en/guide/distributed).

### Hosts with little memory {#small-hosts}

On a host with less than 3.5 GiB of memory, the panel refuses to create game servers (error code `host_too_small`). Existing servers are not affected. A cloud server sold as "2 GB" can run the panel, but the remaining memory is not enough for a Paper server. After memory has been added to the host, servers can be created without reinstalling.

### Resources used by the platform {#platform-usage}

| Component | Memory when idle |
| --- | --- |
| k3s (API server, controllers, scheduler, kubelet) | About 370 MiB |
| containerd of k3s and Pod shims | About 170 MiB |
| CoreDNS and the local-path storage provisioner | About 105 MiB |
| Velocity, the game proxy (grows with players) | About 175 MiB |
| felis-api and felis-operator | About 85 MiB together |
| Image registry | About 25 MiB |
| PostgreSQL | About 40 MiB, plus page cache |
| **Total** | **About 1 GB** |
| Login space (Limbo) | About 0.16 GB more |
| Lobby (optional, off by default) | About 0.7–0.85 GB more |

## Ports and firewall {#network}

### Ports {#ports}

Allow the following ports from the internet, both in the security group of the cloud provider and in the firewall of the host:

| How the panel is reached | Ports to allow |
| --- | --- |
| Direct access (default) | 25565/tcp, 30443/tcp |
| Own reverse proxy | 25565/tcp, 80/tcp, 443/tcp |
| Cloudflare Tunnel | 25565/tcp |

Players connect to the game through 25565/tcp, and browsers open the panel through 30443/tcp. The access methods are compared in [Access methods](/en/operations/access#access-methods).

If you add [extra ports](/en/guide/server-settings#extra-ports) to a server, for example for voice chat, also allow the external ports shown in the panel. They are between 30000 and 32767.

The following ports must not be open to the internet:

| Port | Purpose | Allowed from |
| --- | --- | --- |
| 6443/tcp | Kubernetes API (k3s) | The host itself; other nodes in a multi-node deployment |
| 8472/udp | Network traffic between k3s nodes | Other nodes in a multi-node deployment |
| 10250/tcp | Kubelet, from which the CPU and memory data of servers is read | The host itself; controllers in a multi-node deployment |
| 2379–2380/tcp | etcd | The host itself; other controllers in a deployment with controller high availability |
| 6444/tcp, 10248–10249/tcp, 10256–10259/tcp | Internal components of k3s | The host itself only |

### Host firewall {#firewall}

- **firewalld** (Rocky Linux, AlmaLinux, CentOS, RHEL, Fedora): the installer allows 25565/tcp and 30443/tcp and trusts the internal networks of k3s. No manual steps are needed. The rules are added to the zone of the network interface that leads to the internet. For a reverse proxy of your own, open 80/tcp and 443/tcp yourself; see [Getting a certificate with a reverse proxy](/en/operations/access#reverse-proxy).
- **ufw** (Ubuntu, Debian): if ufw is active, the installer allows the same ports and internal networks and prints each rule that it adds. No manual steps are needed. These rules carry the comment `Felis`, which `sudo ufw status` shows. Existing rules are left unchanged; if a rule that allows or denies one of these ports already exists, the installer adds none for that port. If ufw is enabled only after the installation, run the install command again to add the rules. For a reverse proxy of your own, open 80/tcp and 443/tcp yourself here as well.
- **iptables or nftables rules that reject connections they do not name** (system images of some cloud providers): the installer does not change these rules and prints the ports and networks to allow.
- **No firewall enabled**: nothing to do on the host, but the ports must still be allowed in the security group of the cloud provider. The ports 6443/tcp, 8472/udp and 10250/tcp mentioned by the installer matter only for multi-node deployments.

Before a worker node joins, 6443/tcp, 8472/udp and 10250/tcp must be allowed between the controller and that node; see [Adding worker nodes](/en/guide/distributed#add-workers).

k3s uses the internal networks `10.42.0.0/16` and `10.43.0.0/16`. The address of the host, Docker networks and VPN routes must not overlap with them. Otherwise the host cannot reach the components of the platform.

### Public address {#public-address}

The network interface of a cloud server usually has only a private address, and the cloud provider forwards the public IP address to it. On hosts of Alibaba Cloud, Tencent Cloud, AWS, Google Cloud and Azure, the installer reads the public IP address and uses it in the setup link and the panel address. With other providers, add `--public-ip <public IP>` to the install command; see [Installer options](/en/guide/deployment#installer-variables). If the installer cannot read the public IP address, the setup link shows a private address; rerun the install command with `--public-ip <public IP>`, then run `sudo felis setup-link` to get a new link. With [highly available controllers](/en/guide/distributed#controller-ha), the installer does not read the public IP address; add `--public-ip` or set a domain.

For a host in a home or office network that is to be reached from the internet, forward 25565/tcp and 30443/tcp to the host in the router, and [confirm that the internet connection has a public IPv4 address](/en/guide/faq#no-public-ip).

### Static address {#static-address}

Before installing, give the host a static address or a DHCP reservation. k3s and the network isolation rules use the address the host had at installation. After the address has changed, the install command must be run again; see [The address of the host has changed](/en/operations/troubleshooting#host-address-changed). Changing the hostname after installation does not affect Felis.

### Outbound access {#outbound}

The host must be able to reach the download sources over HTTPS. The addresses are listed in [Offline environments](/en/guide/deployment#offline-install). If GitHub or Docker Hub cannot be reached directly, see [Install through a proxy](/en/guide/deployment#proxy). After installation, internet access is still needed to create servers, copy Java runtimes and check for updates. Time synchronisation needs outbound UDP 123.

## Disk {#disk}

Provide at least 40 GB. Worlds, backups, the database and container images are all stored under `/var/lib/rancher/k3s` on the same file system.

- Provide 60 GB or more for many worlds, long backup retention or custom images.
- To keep the data apart from the system disk, mount a separate disk at `/var/lib/rancher/k3s` before installing, or [move the data](/en/operations/storage#move-data) later.

For the space used by each part and ways to add space, see [Storage and disks](/en/operations/storage#disk-layout).

## Swap space {#swap}

Swap space has two purposes: it keeps the host responsive when memory is short, and it holds the memory of hibernated servers (hibernation is the default [idle action](/en/guide/server-power#idle)). If there is not enough swap space, idle servers are stopped instead.

Hibernation also needs a kernel of Linux 5.19 or later; the kernel that comes with RHEL 9 and the distributions derived from it supports it as well. The kernel of Debian 11 and the standard kernel of Ubuntu 22.04 are older, so idle servers are stopped on them; on Ubuntu 22.04, the HWE kernel can be used instead. `uname -r` shows the current kernel version.

If the host has no swap space, or only zram, which compresses memory (the default on Fedora), the installer creates the swap file `/var/lib/felis/swap/swapfile` and enables it at every boot. It is as large as the memory of the host, but takes at most half of the free disk space. In addition, one fifth of the disk and at least 10 GiB stay free. If there is no room for a swap file of 2 GiB, the installer skips this step and prints a warning.

A swap partition or swap file that already exists is left unchanged. The option `--no-swap` turns this off, and later upgrades do not create a swap file either.

### Adding swap space manually {#manual-swap}

For a different size or another disk, add the swap space before installing. The size must be at least the total memory of the servers that may be hibernated at the same time, and no less than 2 GB:

| Host | Servers that hibernate | Recommended size |
| --- | --- | --- |
| 4 GB of memory | One server with 2 GB | 4 GB |
| 8 GB of memory | Two servers with 3 GB each | 8 GB |
| Any | Hibernation is not used | 2 GB |

Check the existing swap space first:

```bash
sudo swapon --show
```

If nothing is printed, or only devices that start with `/dev/zram`, create a swap file. The commands depend on the file system of the root directory, which this command shows:

```bash
stat -f -c %T /
```

If it prints `btrfs`, use the commands under **btrfs**; otherwise use those under **ext4, XFS**. Both create a swap file of 4 GB and enable it at every boot. For another size, change `4G` or `4g`:

::: code-group

```bash [ext4, XFS]
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

```bash [btrfs]
sudo btrfs subvolume create /swap
sudo btrfs filesystem mkswapfile --size 4g /swap/swapfile
sudo swapon /swap/swapfile
echo '/swap/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

:::

The commands for btrfs need btrfs-progs 6.1 or later.

Some cloud providers set `vm.swappiness` to 0 in their system images, which prevents swap from being used. The installer restores the default of the kernel, 60. After an installation with `--no-swap`, check the value:

```bash
sudo sysctl vm.swappiness
```

If it is 0, run:

```bash
echo 'vm.swappiness = 60' | sudo tee /etc/sysctl.d/99-zz-swappiness.conf
sudo sysctl -p /etc/sysctl.d/99-zz-swappiness.conf
```

## Domain (optional) {#dns}

To use your own domain, add the following DNS records at the DNS provider. All of them point to the public IP address of the host:

| Type | Host | Value | Purpose |
| --- | --- | --- | --- |
| A | `@` | Public IP address of the host | `<root domain>`: game address when no server is specified; leads to the [default server](/en/guide/player-entry#single-server) |
| A | `*` | Public IP address of the host | `*.<root domain>`: address of each server, for example `survival.example.com` |
| A | `console` | Public IP address of the host | `console.<root domain>`: panel |
| A | `op.console` | Public IP address of the host | `op.console.<root domain>`: admin console. Once the `console` record exists, the wildcard no longer covers this level, so this record must be added separately. |

If the root domain is a subdomain such as `mc.example.com`, the hosts to add in `example.com` are `mc`, `*.mc`, `console.mc` and `op.console.mc`.

The domain is set in the setup wizard or later in the panel; see [Setting or changing the root domain](/en/operations/access#change-domain). With a cloud server in mainland China, the domain needs an ICP filing first; see [Access methods](/en/operations/access#access-methods).

With the DNS of Cloudflare, set the proxy status of these records to **DNS only**. `console` and `op.console` may go through the Cloudflare proxy only with Cloudflare Tunnel or a reverse proxy on port 443. If the panel is served through Cloudflare Tunnel, only `<root domain>` and `*.<root domain>` point to the host. While the tunnel is being connected, `op.console.<root domain>` is needed as well; see [Connecting the tunnel](/en/operations/access#cloudflare-panel).

## Time synchronisation {#time-sync}

Sign-in codes, sessions and certificates depend on accurate time. Run `timedatectl`, which should show `System clock synchronized: yes`. If it does not, turn on the time synchronisation of the system:

```bash
sudo timedatectl set-ntp true
```

If the firewall restricts outbound traffic, allow UDP 123. If the clock is not synchronised, the installer shows a warning and continues.

## Supported systems {#supported-hosts}

The host must have:

- a 64-bit x86 (`x86_64`) or ARM (`aarch64`) processor;
- systemd as its init system;
- cgroup v2 with the memory controller enabled: `stat -f -c %T /sys/fs/cgroup` should print `cgroup2fs`;
- root access;
- `curl`, `tar` and `sha256sum`.

The installer checks cgroup v2 and the memory controller before it changes the host; if they are missing, it stops and explains what to do. If memory or disk space is below the minimum, it shows a warning and continues.

Ubuntu 22.04, Debian 11, Rocky Linux 9, AlmaLinux 9, CentOS Stream 9, RHEL 9 and later versions of each use cgroup v2 by default. Version 8 of the Red Hat family, such as Rocky Linux 8, uses cgroup v1 by default, on which k3s cannot start; upgrade the system first.

Ubuntu 24.04 LTS (x86_64) and CentOS Stream 9 (aarch64, with firewalld and SELinux enabled) are the reference platforms. The installer does not check the version of the distribution, and other recent distributions usually work as well. On hosts of the Red Hat or SUSE family with SELinux enabled, the k3s install script also installs k3s-selinux.

If k3s, Helm, Docker or similar software is already installed, see [Hosts with existing software](/en/guide/deployment#existing-software).

### Rocky Linux, AlmaLinux, CentOS and RHEL {#red-hat-family}

A minimal installation of these systems may lack `tar`. Before installing Felis, run:

```bash
sudo dnf install -y tar
```

Version 10 keeps some of the kernel modules that k3s needs in a separate package. Install it as well and restart the host:

```bash
sudo dnf install -y kernel-modules-extra
sudo reboot
```

If the running kernel lacks these modules, the installer stops before it changes the host and prints these commands. This also applies to worker nodes.

### Debian and Ubuntu {#debian}

On Debian with root login, `sudo` or `curl` may not be installed, and the install command reports `command not found`. Before installing Felis, run as root:

```bash
apt update && apt install -y sudo curl
```

Ubuntu Desktop may lack `curl`. Install it with:

```bash
sudo apt update && sudo apt install -y curl
```

### Raspberry Pi {#raspberry-pi}

On Ubuntu or Raspberry Pi OS (based on Debian 12 or later), edit `/boot/firmware/cmdline.txt`, add `cgroup_memory=1 cgroup_enable=memory` to the end of its only line, and restart.

## Game proxy memory {#proxy-heap}

The heap of the game proxy (Velocity) is limited to 512M by default. Raise the limit for a large number of players, or if `OutOfMemoryError` appears in the proxy log (`sudo felis logs velocity`):

1. Open **Platform settings → Access and security** and find **Game proxy**.
2. Enter the **Heap ceiling** as `<n>M` or `<n>G`, from 256M to 4G, and select **Apply**.

::: warning Caution
Changing the limit restarts the game proxy and disconnects all online players.
:::

The setting in the panel takes precedence over the Helm value `velocity.xmx` and is kept after upgrades.
