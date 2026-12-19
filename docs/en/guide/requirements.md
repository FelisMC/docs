---
title: Requirements
description: Supported operating systems, hardware sizing, disk, network, DNS and time requirements of a Felis host.
---

# Requirements {#requirements}

This page is for operators planning a Felis host. It lists the supported operating systems, how much CPU, memory and disk to provide, the ports, network ranges and DNS records Felis uses, and the address and clock requirements. Installation itself is described in [Installation](/en/guide/deployment#install).

## Supported hosts {#supported-hosts}

Felis installs on a single Linux host by default. Spreading game servers over several machines is optional and described in [Multi-node deployment](/en/guide/distributed#overview).

The host needs:

- a 64-bit x86 (`x86_64`) or ARM (`aarch64`) processor. 32-bit hosts are not supported;
- systemd as the init system, with the memory cgroup controller k3s needs enabled;
- root access;
- `curl`, `tar` and `sha256sum`.

The installer downloads and installs only k3s, Helm and the `felis` command, and every other component runs as a container in k3s, so the distribution's package manager does not matter. Ubuntu 24.04 LTS (x86_64) and CentOS Stream 9 (aarch64, with firewalld active and SELinux enforcing) are the reference platforms. On an SELinux host of the Red Hat or SUSE family, k3s's install script also installs k3s-selinux.

PostgreSQL runs inside k3s as the `felis-postgres` Deployment, with its data on a persistent volume. A k3s server already installed on the host is reused, and Felis adds its namespaces to that cluster. To enable the memory cgroup controller on a Raspberry Pi, add `cgroup_memory=1 cgroup_enable=memory` to `/boot/firmware/cmdline.txt` and reboot.

## Sizing {#sizing}

### What the platform uses {#platform-usage}

Approximate memory use of an idle platform:

| Component | Memory |
| --- | --- |
| k3s (API server, controllers, scheduler, kubelet) | about 370 MiB |
| k3s's containerd and the pods' shims | about 170 MiB |
| CoreDNS and the local-path volume provisioner | about 105 MiB |
| Velocity, the game proxy (idle; grows with players) | about 175 MiB |
| felis-api, felis-operator | about 85 MiB together |
| Image registry | about 25 MiB |
| PostgreSQL | about 40 MiB, plus page cache |
| **Infrastructure total** | **about 1 GB** |

The system servers come on top: the login space (Limbo, about 0.16 GB in use) and the optional lobby (Paper, about 0.7–0.85 GB in use when enabled). Installing with `--accept-eula` accepts the Minecraft EULA and starts the lobby; otherwise the lobby stays off and can be turned on or off at any time after installation under [Player entry policy](/en/guide/players#entry-policy). Every game server adds the memory its owner assigned to it: the pod's limit equals its request, and the Java heap is derived from it. Quotas cap the memory per user ([Quotas](/en/guide/administration#quotas)).

### Recommendations {#recommendations}

| Concurrent players | Game servers running | CPU | RAM | Game proxy heap |
| --- | --- | --- | --- | --- |
| up to 20 | 1–2 small | 2 vCPU | 4 GB + 2 GB swap | 512M (default) |
| up to 100 | 3–5 | 4 vCPU | 8–16 GB | 1G |
| up to 300 | 5–10 | 8 vCPU | 16–32 GB | 2G |
| over 300 | more | 8+ vCPU | 32 GB or more | 3G–4G |

The player counts are planning figures: a Minecraft server's cost depends mostly on what its players do (view distance, redstone, mods). Size RAM as follows: about 1 GB for the infrastructure, about 0.2 GB for the login space (about 1 GB together with the lobby when enabled), plus the sum of the servers expected to run at the same time, then add a quarter for the page cache and PostgreSQL.

Some cloud images set `vm.swappiness` to 0, which keeps the kernel from swapping until memory runs out, so the host stalls reclaiming its page cache. A host with swap enabled should keep the kernel default of 60.

### Small hosts {#small-hosts}

On a "2 GB" cloud host that reports about 1.6 GiB, the memory left after the idle platform is too little for a Paper server: starting one keeps the host paging, and the platform stops responding. A single-node installation whose host has less than 3.5 GiB of memory therefore runs only the platform: the panel and the API refuse new game servers (error code `host_too_small`), and existing servers are unaffected. Game servers need a host with at least 4 GB of memory (see [Recommendations](#recommendations)), or a worker node in a [multi-node deployment](/en/guide/distributed). The check uses the host's actual memory, so the host can create servers once it has more memory.

### Game proxy memory {#proxy-heap}

The game proxy (Velocity) needs little memory per player. Its heap ceiling defaults to `512M`. Raise it when the proxy's log (`sudo k3s kubectl -n felis logs deploy/felis-velocity`) shows long garbage-collection pauses or `OutOfMemoryError`.

The Owner changes the ceiling under **Game proxy** on **Platform settings → Access and security**, written as `<n>M` or `<n>G` from 256M to 4G. The change is recorded in the audit log as `platform.host.host-settings`. A value set in the panel takes precedence over the Helm value `velocity.xmx` (see [Helm values](/en/reference/configuration#helm-values)) and is kept across upgrades and installer reruns.

::: warning
Changing the heap ceiling restarts the game proxy, which disconnects every player online. Make the change at a quiet hour.
:::

## Disk {#disk}

Provide at least **40 GB** of disk, and 60 GB or more once worlds and custom images accumulate. The worlds, world archives, database, registry, uploads and container images are stored under `/var/lib/rancher/k3s` and share one filesystem; the requested volume sizes are not enforced. To keep this data off the system disk, put `/var/lib/rancher/k3s` on a disk of its own ([Move the data to its own disk](/en/operations/storage#move-data)).

The space each part takes, and how to grow the disk later, are described in [Storage and disks](/en/operations/storage#disk-layout).

## Network {#network}

### Ports {#ports}

| Port | Protocol | Purpose | Reached from |
| --- | --- | --- | --- |
| 25565 | TCP | the game proxy; players connect here | players |
| 30443 | TCP | the panel and API over HTTPS | panel users, or the reverse proxy in front of the panel; closed to the public when a Cloudflare Tunnel serves the panel |
| 6443 | TCP | the Kubernetes API (k3s) | the host and its pods; worker nodes in a multi-node deployment |
| 8472 | UDP | VXLAN traffic between k3s nodes | the other nodes in a multi-node deployment |
| 6444, 10248–10259 | TCP | k3s's supervisor, kubelet, kube-proxy, controller manager and scheduler | the host itself |

How the panel is reached (directly, through your own reverse proxy, or through Cloudflare Tunnel) is described in [Access methods](/en/operations/access#access-methods). Network requirements between nodes are described in [Isolation and network requirements](/en/guide/distributed#isolation).

### Firewall and network ranges {#firewall}

On a host with firewalld active, the installer adds rules that open the panel port 30443/tcp and the game port 25565/tcp, and puts k3s's pod and service ranges in the trusted zone. 6443/tcp and 8472/udp stay closed to the public; before adding a remote worker node, open them with `sudo felis node allow-peer <worker address>`. Without firewalld, the installer prints a warning, and the same traffic must be admitted in the firewall by hand; any other firewall in front of the host must admit it too.

k3s uses `10.42.0.0/16` for pods and `10.43.0.0/16` for services. The host's address and the networks it routes to must lie outside these ranges; a Docker network inside them is the usual conflict. A wider route that covers them, such as a `10.0.0.0/8` VPN, makes addresses in those ranges unreachable from the host.

### Outbound access {#outbound}

The host needs outbound HTTPS, directly or through `https_proxy`, to the download sources of the installation, listed under [Offline environments](/en/guide/deployment#offline-install). After installation, these tasks still need the internet:

| Task | What it reaches |
| --- | --- |
| Build tool sync (`felis-build-tools`) | The Java runtimes servers need and the vulnerability scan database |
| Version check (`felis-update-check`) | Felis release information on GitHub |
| Creating or updating a server | The download source of the server software and the chosen version |

Allow outbound UDP 123 for time synchronization ([Time synchronization](#time-sync)).

## DNS {#dns}

Felis serves everything under one root domain, set in the **Access method** step of the setup wizard and changeable later in the panel ([Changing the root domain](/en/operations/access#change-domain)). Without a root domain, the panel and the game are reached at the host's address.

| Name | Used for |
| --- | --- |
| `<name>.<root>` | each game server, as players address it |
| `console.<root>` | the panel |
| `op.console.<root>` | the admin console |

With a domain of your own, create records that lead to the host for `<root>`, `*.<root>`, `console.<root>` and `op.console.<root>`. The wildcard does not cover `op.console.<root>`, a third-level name, so give it its own record. When a Cloudflare Tunnel serves the panel, only `<root>` and `*.<root>` need to point at the host. How players join is described in [Player access](/en/guide/players#joining).

## Static address {#static-address}

An installation is bound to the host's address: the k3s node uses the address it was installed with, and the installer writes every address of the host and of each node into the game servers' egress deny list, so game servers cannot reach the host. Give the host a static address or a DHCP reservation before installing. After the host's address changes, run the install command again so the deny list includes the new address. The installer pins the k3s node name to the hostname at installation (`/etc/rancher/k3s/config.yaml.d/05-node-name.yaml`), so a later hostname change does not affect the node. When the hostname changed before the node name was pinned and k3s registered a node under the new name, run the install command again: an installation with a single controller returns to its original node name and removes the node registered under the new name. The installer goes by the node name k3s actually runs as, so this holds even if the hostname has since changed back.

## Public address {#public-address}

Players and browsers reach the host at its public IPv4 address. On a cloud host, the host's own address is usually private (in `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` or `100.64.0.0/10`), and the provider forwards a public address to it; a host on a home or office network is reached through port forwarding on its router. Forward the game port 25565 and the panel port 30443 in the provider's security group or the router, and use the public address in the DNS records.

## Time synchronization {#time-sync}

The host's clock must be kept by NTP. Sign-in codes and sessions expire by it, and certificate checks fail on a clock far off.

- Enable the distribution's time synchronization service, for example with `timedatectl set-ntp true` or chrony.
- Allow outbound UDP 123; a firewall that drops it keeps the clock unsynchronized.
- Check the state with `timedatectl` (expect `System clock synchronized: yes` and `NTP service: active`).
