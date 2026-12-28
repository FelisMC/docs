---
title: Installation and platform problems
description: Causes and solutions by symptom for failed installations, an unreachable panel, players who cannot join, server faults, full disks and failed backups.
---

# Installation and platform problems {#troubleshooting}

Run the commands on this page on the host where Felis is installed. In a multi-node deployment, this is the controller. `<server>` stands for the ID of the server, which is fixed when the server is created, for example `survival`. Open the server in the panel: the ID is the part of the address after `/servers/`.

Two kinds of problems can be examined in the panel first: for messages shown by the Minecraft client, see [Cannot connect to a server](/en/guide/join-problems); for messages shown on the server page, see [Server does not start](/en/guide/server-problems).

## Problems by symptom {#quick-reference}

### Panel and sign-in {#index-panel}

| Symptom | Section |
| --- | --- |
| The install command stops partway | [The installer stops](#installer-stops) |
| The panel or the setup link does not open after installation | [The panel does not open](#panel-unreachable) |
| The panel used to open and no longer does, or does not come back after a restart of the host | [A platform service is down](#services-down) |
| The IP address of the host has changed | [The address of the host has changed](#host-address-changed) |
| The Owner forgot the password, or lost the passkey or authenticator | [Recovering Owner access](/en/operations/owner-recovery) |
| The sign-in page shows an error | [Sign-in fails](#sign-in-problems) |
| Verification code e-mails do not arrive | [E-mails do not arrive](#mail-problems) |
| An administration page shows "Administration is on the admin console" or "The current account is not authorized to perform this operation." | [An administration page refuses access](#admin-console-forbidden) |
| The panel shows "The service is currently unavailable" or an internal error | [Errors in the panel](#panel-errors) |

### Players and servers {#index-servers}

| Symptom | Section |
| --- | --- |
| No player can join | [Players cannot join](#players-cannot-join) |
| A server does not start when a player joins, and the game shows the reason | [The server cannot start automatically](/en/guide/join-problems#start-refused) |
| The state stays at **Starting** | [A server stays at Starting](#server-stuck-starting) |
| The state is **Failed to start** | [A server failed to start](#server-failed) |
| The panel shows "The server kept crashing and is no longer restarted" | [A server was stopped after crashes](#server-crash-stopped) |
| The panel shows "The required Java runtime is not ready yet" | [The Java runtime is unavailable](#runtime-unavailable) |
| A server cannot be stopped | [A server does not stop](#server-wont-stop) |
| A server keeps running with nobody online | [An idle server does not hibernate or stop](#idle-stop) |
| An idle server stops instead of hibernating | [An idle server stops instead of hibernating](#hibernate-fallback) |
| The panel shows "Resume is waiting for memory" or "Resume is waiting for CPU" | [Resume is waiting for memory or CPU](#wake-waiting-memory) |
| The panel shows "The world is undergoing restoration, backup, …" | [The world is in use](#world-busy) |
| The panel shows "The server was stopped by its disk quota" | [Disk full](/en/guide/server-resources#disk-full) |
| The login space or the lobby does not exist | [A system server is missing](#system-servers-missing) |

### Disk, backups and host {#index-host}

| Symptom | Section |
| --- | --- |
| The disk is almost full or full | [Freeing disk space](/en/operations/storage#free-space) |
| Services stopped after the disk filled up | [Services stop because the disk is full](#disk-full-symptoms) |
| A world is damaged and an earlier state is needed | [Restoring a backup](/en/guide/server-backups#restore) |
| A world backup failed | [A world backup fails](#backup-failures) |
| A backup download or world export failed | [A backup or world download fails](#download-failures) |
| The database backup shows **Overdue** or **Never backed up** | [The database backup is overdue](#database-backup-overdue) |
| The database does not start, and its log reports damaged files | [The platform database is damaged](#database-damaged) |
| The off-site copy shows **Needs attention** | [The off-site copy has stopped](#offsite-stopped) |
| The host is damaged or has to be replaced | [Off-site copies and moving hosts](/en/operations/offsite) |
| Alert about expiring k3s certificates | [k3s certificates are about to expire](#k3s-certificates) |
| Alert about the clock | [The system clock is not synchronised](#clock) |
| Alert about a failed world cleanup | [World cleanup fails](#world-cleanup-failed) |
| An upgrade failed | [If the upgrade fails](/en/operations/upgrade#failed-update) |

### Files, schedules and images {#index-files}

| Symptom | Section |
| --- | --- |
| A file cannot be changed, uploaded or extracted | [A file operation is refused](#file-manager-errors) |
| A schedule shows **Skipped**, **Missed** or **Failed** | [A schedule did not run](#schedule-errors) |
| Linking a Minecraft account or claiming a server fails | [Linking or claiming fails](#account-link-errors) |
| An image build failed | [Image builds fail](#build-failures) |
| A build stays queued | [Builds do not start](#build-pods-not-starting) |
| Images cannot be pushed or pulled | [Image registry errors](#registry-errors) |

## First checks {#first-steps}

The following commands only read the state and change nothing. They can be run at any time.

If `sudo: felis: command not found` appears, run the install command again, or use the full path `sudo /usr/local/bin/felis`; see [Command-line reference](/en/reference/cli#cli).

### Platform status {#check-status}

```bash
sudo felis status
```

`felis-api`, `felis-operator`, `felis-postgres`, `registry` and `felis-velocity` should all be `Running`. If a component is not running, see [A platform service is down](#services-down).

### Health check {#run-doctor}

```bash
sudo felis doctor
```

The command checks the platform item by item. Items marked `✗` or `!` include a hint on where to look. If the panel opens, the same check is available with **Run health check** under **Maintenance & Backups → Diagnostics → Health check**.

The command cannot run while the panel service (`felis-api`) is down. Start with `sudo felis status`; see [A platform service is down](#services-down).

### Logs {#logs}

| Component | Command |
| --- | --- |
| Panel | `sudo felis logs api` |
| Starting and stopping of servers (operator) | `sudo felis logs operator` |
| Database | `sudo felis logs postgres` |
| Image registry | `sudo felis logs registry` |
| Game proxy | `sudo felis logs velocity` |
| A game server | `sudo k3s kubectl -n minecraft logs <server>-0 --tail=200` |
| Login space, lobby | `sudo k3s kubectl -n minecraft logs login-0 --tail=200`, or `lobby-0` |
| Watchdog | `sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=watchdog` |
| k3s | `sudo journalctl -u k3s -n 200` |

`felis logs` keeps showing new log lines. Press Ctrl+C to end it.

### Status in the panel {#panel-diagnostics}

**Maintenance & Backups → Status** shows the state of the components, memory and disk, and the open **Watchdog alerts**. For details, see [Monitoring and alerts](/en/operations/monitoring).

### Information for support requests {#collect-info}

1. Open **Maintenance & Backups → Diagnostics**, select **Create support bundle** under **Support bundle**, and download it when it is ready. It contains the platform status, the results of the health check, the logs of the components, and the logs of jobs on worlds such as backups and restores. Keys and e-mail addresses have been removed. The logs of file manager jobs may contain file content and are never included.
2. State when the problem occurred (with the time zone), the complete message and the request ID shown in the panel, and what was changed before the problem appeared.
3. If the problem concerns a server, add the name of the server and its log.

If the panel does not open, provide the output of these commands:

```bash
sudo felis status
sudo felis doctor   # needs a running felis-api
sudo k3s kubectl get nodes -o wide
sudo k3s kubectl -n felis get events --sort-by=.lastTimestamp
sudo k3s kubectl -n felis logs deploy/felis-api --tail=500
sudo k3s kubectl -n felis logs deploy/felis-operator --tail=500
```

::: warning Check the content before publishing it
Server logs contain player names, IP addresses and chat messages. Do not share the output of `kubectl get secret`, `felis.toml` or database backups. They contain keys that give control of the whole platform.
:::

For the information that can be collected with access to the panel only, see [What to include when asking for help](/en/guide/console#ask-for-help).

## Installation and access {#install-problems}

### The installer stops {#installer-stops}

The install command can be run repeatedly. Look up the line that begins with `[felis] ERROR:` in the table below, solve the problem, then run the same command again.

| Message | What to do |
| --- | --- |
| `sudo: command not found`, `curl: command not found` | `sudo` or `curl` is not installed on the host; see [Installing `sudo` and `curl`](/en/guide/requirements#debian) |
| `curl: (6)`, `curl: (7)`, `curl: (28)`, `curl: (35)` | The host cannot reach GitHub, and the installation has not begun; see [Installing through a proxy](/en/guide/deployment#proxy) |
| `please run as root (e.g. via sudo)` | Add `sudo` before `bash` in the command |
| `Linux host required`, `unsupported architecture` | Use a Linux host with a 64-bit x86 or ARM processor |
| `this host (…) uses cgroup v1, on which k3s cannot start` | Use Rocky Linux 9, Debian 12, Ubuntu 22.04 or a later version. If one of these systems starts with cgroup v1, remove the kernel parameter `systemd.unified_cgroup_hierarchy=0` and restart the host |
| `the memory cgroup controller is off, and k3s needs it` | Add the kernel parameters and restart the host; see [Raspberry Pi](/en/guide/requirements#raspberry-pi) |
| `ufw is active and blocks the networks k3s uses` | Run the `sudo ufw` commands listed in the message, then run the install command again. The host has not been changed |
| `this host cannot reach registry-1.docker.io …` (or `ghcr.io`) | Check the network, or [install through a proxy](/en/guide/deployment#proxy). The host has not been changed |
| `could not read the latest release of …` | The host cannot reach GitHub. Check the network, or run the install command again [through a proxy](/en/guide/deployment#proxy) |
| `no stable Felis release found` | No stable release was found. Add `--dev` to install a development snapshot, or name a version with `--version`; see [Release channels](/en/guide/deployment#channels) |
| `failed to download …` | The host cannot reach the download address. Check the network and try again; see [Outbound access](/en/guide/requirements#outbound). If direct access is not possible, see [Installing through a proxy](/en/guide/deployment#proxy) |
| `SHA256 mismatch for …` | The downloaded file is incomplete or has been altered. Try again. If the message appears again, check for proxies or mirrors in the network |
| `… listens on port 30443/tcp …` (or 25565) | Another program uses the port. Stop that program or change its port |
| `… is Helm …; Felis needs Helm 3.14 or newer` | Upgrade or remove the Helm installed on the host |
| `this host is a k3s worker` | The host is a worker node of another cluster. Use another host, or run `sudo /usr/local/bin/k3s-agent-uninstall.sh` if you are sure that it is no longer needed |
| `this host runs a k3s server …, which a worker cannot share` | A k3s controller is installed on the host, so it cannot become a worker node. Use another host |
| `k3s … was not installed or did not start`, `k3s node did not become Ready in time`, `could not start k3s` | Run `sudo journalctl -u k3s -n 50` to see the reason. It is often a lack of memory, or a damaged k3s left on the host |
| `k3s runs on this host without /etc/rancher/k3s/k3s.yaml …` | The k3s already on the host has not written this file. If its kubeconfig is set to another path, run `sudo ln -s <actual path> /etc/rancher/k3s/k3s.yaml`; if the path was never changed, run `sudo systemctl restart k3s`. Then run the install command again |
| `this controller is cordoned …` | The controller accepts no new Pods. Run `sudo k3s kubectl uncordon <node name>`, then run the install command again |
| `the cluster already has a node named … on another host` | The cluster has another node with the same name. Change the name of this host with `sudo hostnamectl set-hostname <new name>` and run the command again with the same options |
| `could not pull the Felis chart` | The host cannot reach `ghcr.io`. Check the network and try again. If direct access is not possible, see [Installing through a proxy](/en/guide/deployment#proxy) |
| `Helm deployment of … failed` | Read the Helm error above this line. If an image could not be downloaded, it is listed above this line; see [Installing through a proxy](/en/guide/deployment#proxy) |
| `felis-api did not become Ready in time` | The installer waits up to 20 minutes. If images that could not be downloaded are listed above this line, the host cannot reach the image registry; see [Installing through a proxy](/en/guide/deployment#proxy). If `ufw` commands are listed, run them first. If neither is listed, run the install command again after a few minutes |
| `Felis is running, but the setup link could not be created` | The installation is complete. Solve the error above this line, then run `sudo felis setup-link` |
| `another run of the Felis installer or uninstaller is in progress on this host` | An installation or uninstallation is already running on the host. Wait until it has finished |
| `the maintenance window … has not opened yet` | The maintenance window set in the panel has not started. Wait for it, or upgrade with the command under [Maintenance window](/en/operations/upgrade#update-window) |
| `the running kernel … lacks the netfilter modules k3s needs` | This occurs on systems with dnf (Rocky, AlmaLinux, CentOS, RHEL). Run `sudo dnf install -y kernel-modules-extra && sudo reboot`, then run the install command again; see [Requirements](/en/guide/requirements#red-hat-family) |
| `the namespace … already holds what Felis did not create` | The namespace contains other software, and the installer has changed nothing in it. Add `FELIS_NAMESPACE=<another name>` after `sudo` in the command; see [Installer options](/en/guide/deployment#installer-variables) |
| `this cluster already has a namespace minecraft …` (or `felis-build`) | Felis needs this namespace. Move its content to another namespace and delete it |
| `Felis is installed in the namespace …` | Felis is already installed in another namespace. Add the `FELIS_NAMESPACE=…` shown in the message after `sudo` in the command |
| `Felis on this cluster was installed without --ha …` | Felis on this cluster was not installed with `--ha`, so no controller can be added. Run the two commands in the message in the given order to remove the host from the cluster. For an installation with several controllers, see [Controller high availability](/en/guide/distributed#controller-ha) |

The following `WARNING` messages mean that the firewall of the host must be configured manually; see [Ports](/en/guide/requirements#ports). The platform cannot start until the ranges `10.42.0.0/16` and `10.43.0.0/16` are allowed.

- `ufw is active …`: run each `sudo ufw allow …` command listed below the message.
- `the iptables or nftables rules of this host reject connections …`: allow the listed ports and ranges in the firewall rules of the host.

### The panel does not open {#panel-unreachable}

If the panel or the setup link does not open after installation, check the following in order:

1. **Address**: it must begin with `https://`. Without a reverse proxy or Cloudflare Tunnel, it must include the port `:30443`.
2. **Private address**: if you connect over the internet and the address in the link begins with `10.`, `172.16`–`172.31` or `192.168.`, replace it with the public IP address of the host. Leave the rest of the link unchanged. In the same local network as the host, keep the address. To use the public address in all later links, run the install command again with `--public-ip <public IP>`; see [Public address](/en/guide/requirements#public-address).
3. **Certificate warning**: it is normal that the browser reports an insecure connection. Choose **Advanced** and continue.
4. **Browser**: a link opened inside a chat app must be opened in the system browser instead.
5. **Ports**: allow 30443/tcp in the security group of the cloud provider and in the host firewall. The commands for the host firewall are:

   ::: code-group

   ```bash [firewalld (Rocky, CentOS, Fedora and others)]
   sudo firewall-cmd --permanent --add-port=30443/tcp
   sudo firewall-cmd --reload
   ```

   ```bash [ufw (Ubuntu, Debian)]
   sudo ufw allow 30443/tcp
   ```

   :::

   <span id="firewalld-zone"></span>The firewalld commands act on the default zone. If the network interface belongs to another zone, the port must be allowed in that zone: run `sudo firewall-cmd --get-zone-of-interface=<interface>` to see the zone, and add `--zone=<zone>` to the `--add-port` command.

6. **Service**: run this on the host:

   ```bash
   curl -k -o /dev/null -w '%{http_code}\n' https://127.0.0.1:30443/
   ```

   If a status code other than `000` is returned, the panel works, and the problem is the firewall, the security group or the address. If `000` is returned or the connection fails, see [A platform service is down](#services-down).

Other cases:

| Symptom | What to do |
| --- | --- |
| "The setup link is invalid or has already been used" | If the Owner has no sign-in method yet, run `sudo felis setup-link` to get a new link. Otherwise sign in directly; if that is not possible, see [Recovering Owner access](/en/operations/owner-recovery) |
| The command prints `Owner account is already configured` or `already has a sign-in method` | The Owner has already set a sign-in method. Sign in directly. If that is not possible, see [Recovering Owner access](/en/operations/owner-recovery) |
| "Owner account not initialized; sign-in unavailable" | Run `sudo felis setup-link` and open the link it prints |
| "Initialization failed to start" | Select **Retry**. If the link is then refused, run `sudo felis setup-link` to get a new link |
| "The platform has no domain yet, so its administration pages open only by IP address. …" | Replace the host name in the setup link with the IP address of the host, and open it again. The link has not been used yet |
| The panel opens by IP address but not by domain | The DNS record is wrong or not active yet; see [Domain](/en/guide/requirements#dns) |
| `:30443` no longer opens after switching to Cloudflare Tunnel | This access method closes port 30443. Use the domain. If the domain does not open either, check the two published applications and the Access application in Cloudflare; see [Cloudflare Tunnel](/en/operations/access#cloudflare) |

### A platform service is down {#services-down}

After the host restarts, the platform recovers by itself, usually within a few minutes. If it does not:

1. Make sure that k3s is running:

   ```bash
   sudo systemctl status k3s
   sudo systemctl start k3s
   ```

   If it does not start, run `sudo journalctl -u k3s -n 200` to see the reason.

2. See which component is not ready:

   ```bash
   sudo felis status
   ```

   If all components are ready and the panel still does not open, the IP address of the host may have changed. Find the current address of the host, which is the address after `src` in the output:

   ```bash
   ip -4 route get 1.1.1.1
   ```

   Without a domain and from the same local network, the address of the panel is `https://<current address>:30443`. If the address differs from the earlier one, see [The address of the host has changed](#host-address-changed).

3. Find the reason for that component:

   ```bash
   sudo k3s kubectl -n felis describe pod <Pod name>
   sudo k3s kubectl -n felis logs <Pod name> --previous
   ```

4. Use the content shown:

   | Content | What to do |
   | --- | --- |
   | `Evicted`, `DiskPressure` | [Services stop because the disk is full](#disk-full-symptoms) |
   | `ImagePullBackOff`, `ErrImagePull` | Restore the access of the host to `ghcr.io` and Docker Hub; see [Outbound access](/en/guide/requirements#outbound), or [install through a proxy](/en/guide/deployment#proxy) |
   | `Insufficient memory` | The host is short of memory. Stop other programs or add memory |
   | `felis-postgres` is not ready, or `felis-api` stays at `Init:` | [The database is unavailable](#database-unavailable) |
   | `CreateContainerConfigError` | A key is missing. Run the [install command](/en/operations/upgrade#update) again to create it |

Running the install command again also repairs the platform while the database is down. The only exception is an interrupted `felis db recover`: that command must be completed first; see [The platform database is damaged](#database-damaged).

### The address of the host has changed {#host-address-changed}

After the IP address of the host has changed, the node may show `NotReady`, or new servers may not start. The current address of the host is the address after `src` in the output of this command:

```bash
ip -4 route get 1.1.1.1
```

Without a domain, the panel now opens at `https://<new IP>:30443`.

Restoring the previous address is recommended. If that is not possible, switch to the new one. If only the public IP address of a cloud host has changed, the platform keeps running; follow steps 1 and 2 under **Switch to the new address** to update the links and the domain records.

**Restore the previous address**: set a DHCP reservation in the router or a static address on the host, then run:

```bash
sudo systemctl restart k3s
sudo k3s kubectl -n felis rollout restart deploy/felis-api deploy/felis-velocity
```

With [controller high availability](/en/guide/distributed#controller-ha), replace `deploy/felis-velocity` in the command with `daemonset/felis-velocity`.

**Switch to the new address**:

1. Run the install command again on the controller; see [Upgrade steps](/en/operations/upgrade#update). This may also upgrade Felis. If the host was installed with `--public-ip`, add `--public-ip <new public IP>` as well; otherwise links and extra ports keep showing the previous address.
2. Update the DNS records of the domain. If the root domain has the form `<old IP>.nip.io`, run:

   ```bash
   sudo felis domain set -yes <new IP>.nip.io
   ```

   For the effects of changing the root domain, see [Setting or changing the root domain](/en/operations/access#change-domain).
3. In a multi-node deployment, if the address of the controller has changed, allow the new address on every worker node that uses ufw, as described in the step [Open the ports](/en/guide/distributed#add-worker-steps). Then create a token on the controller:

   ```bash
   sudo felis node token
   ```

   Join each worker node again with the new address. After running the command, paste the token and press Enter:

   ```bash
   sudo felis node join --server https://<new controller IP>:6443 --token-file -
   ```

   The worker node keeps its previous name. The command prints the name, which must match the one shown by `sudo felis node list`. If the `felis` command on the worker node is older and prints no name, add `--name <node name>`; with a different name, the host is registered as a new node, and the servers of the original node cannot start.

4. If the address of a worker node has changed, allow the new address on the controller, as described in the step [Open the ports](/en/guide/distributed#add-worker-steps). Then run `sudo systemctl restart k3s-agent` on the worker node, and finally run the install command again on the controller.
5. Run `sudo felis doctor` and make sure that `node/<node name>/address` no longer appears.

## Sign-in and panel {#panel-problems}

### Sign-in fails {#sign-in-problems}

| Message | What to do |
| --- | --- |
| This staff account has a passkey, so email codes cannot sign it in. … | Admins and Owners with a passkey for the current domain cannot use e-mail codes. If the passkey is unavailable, use an authenticator, the owner password or **Operator sign-in**. If none of these is possible, see [Recovering Owner access](/en/operations/owner-recovery) for the Owner; for an admin, the Owner creates a sign-in link on the **Users** page; see [Handling user accounts](/en/guide/administration#user-details) |
| This Minecraft account belongs to the platform Owner or an administrator and cannot sign in with a binding code. … | Select **Back to sign-in options** and use the passkey, authenticator or owner password of that account. For an admin without a sign-in method, the Owner creates a sign-in link; see [Handling user accounts](/en/guide/administration#user-details) |
| The code is incorrect. Enter the 6-digit code your authenticator app shows now. … | Codes are refused if the clock of the phone or the server is wrong. Turn on automatic time on the phone; for the server, see [The system clock is not synchronised](#clock) |
| The code does not match the key on this page. … | This appears while an authenticator is being set up. Use the Felis entry that was added to the authenticator last, or select **Generate a new key** and scan again |
| Too many requests. Try again shortly. | Wait one minute and try again. If this affects all users at once, see [All users are rate-limited at once](#sign-in-rate-limited) |
| Mail delivery is not configured, so verification codes cannot be sent. | Sign in with another method, then [set up the mail service](/en/guide/platform-settings#mail-relay) |
| The verification email could not be delivered | [E-mails do not arrive](#mail-problems) |
| Too many incorrect attempts, please request a new verification code. | Request a new code |
| Too many wrong codes in 24 hours — email codes for this account are paused and work again in …. | [E-mail codes are locked](#email-code-locked) |
| This account has had too many wrong attempts, so this sign-in method is paused in new browsers. | [TOTP and password sign-in is paused](#factor-sign-in-paused) |
| Waiting for in-game approval… | [Operator sign-in waits for approval](#operator-sign-in) |
| Local sign-in is disabled in this deployment. | Run `sudo felis break-glass`; see [Recovering Owner access](/en/operations/owner-recovery#break-glass) |
| The sign-in service is currently unavailable. | [The database is unavailable](#database-unavailable) |

After the panel domain has been changed, passkeys registered under the old domain stop working and must be registered again. If the mail service is configured and the e-mail address of the account is verified, an e-mail code can be used to sign in first. For other cases, see [Locked out after changing the domain](/en/operations/access#locked-out-after-change).

### All users are rate-limited at once {#sign-in-rate-limited}

If the panel is behind a reverse proxy or Cloudflare while the access method is still **Direct access**, all users appear to have the same address and share one limit.

1. Open **Platform settings → Access and security → Access and domain** and change the access method to the one actually in use; see [Access methods](/en/operations/access#access-methods).
2. If your own reverse proxy runs on another machine or behind a CDN, enter its outgoing addresses or CIDR ranges under **Additional trusted proxy addresses** on the same page.

To see which address the limit is based on:

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'sign-in rate limit keys on'
```

Each address can make 20 sign-in requests per minute, and one sign-in takes two to three. Users behind the same public address also share one allowance for sign-in code e-mails, which rises with the **Hourly mail cap**. Against large numbers of sign-in requests, a rate limiting rule for `/api/v1/auth/` can be added in Cloudflare.

### E-mail codes are locked {#email-code-locked}

After 10 wrong e-mail codes for the same account within 24 hours, sign-in with e-mail codes is paused until 24 hours after the first wrong code. Other sign-in methods are not affected.

- Sign in with a passkey or TOTP, or use a browser that has been signed in to this account before.
- After confirming that the wrong codes were entered by the account holder, the pause can be ended early on the host:

  ```bash
  sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c \
    "DELETE FROM otp_failure_windows WHERE user_id = (SELECT id FROM users WHERE username = '<username>');"
  ```

### TOTP and password sign-in is paused {#factor-sign-in-paused}

After 5 attempts with TOTP or a password within 24 hours, from browsers that have not been signed in to the account before, this method is paused in new browsers until 24 hours after the first attempt.

- Sign in with a passkey, or use a browser that has been signed in to this account before.
- For regular users and admins, the Owner creates a sign-in link on the **Users** page; see [Handling user accounts](/en/guide/administration#user-details).
- For the Owner, end the pause on the host. Enter the sign-in name in lower case:

  ```bash
  sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c \
    "DELETE FROM auth_factor_attempts WHERE bucket_key IN ('totp-login:anon:<sign-in name>', 'pw-login:anon:<sign-in name>');"
  ```

### Operator sign-in waits for approval {#operator-sign-in}

**Operator sign-in** must be approved in the game. Any admin or the Owner can approve it, including the person who is signing in. The Minecraft account of the approver must have been confirmed in the game with `/link`:

1. The approver runs `/felis web op approve <code shown on the page>` in the game, and sees the account that made the request and a confirmation code.
2. If both are correct, the approver runs `/felis web op approve <code> <account name> <confirmation code>`.

If no code arrives, or the approver is told that no sign-in is waiting, select **Start over** and check the e-mail address.

If approval in the game is not possible, sign in with a passkey, TOTP or a password. If no administrator can sign in at all, see [Recovering Owner access](/en/operations/owner-recovery).

### Finding failed sign-ins {#sign-in-audit}

Enter `auth.` under **Action** in **Platform → Audit log** to see refused sign-ins with their reason and source address. If the panel does not open, query the records of the last hour on the host:

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c "
  SELECT created_at, action, actor, client_ip, payload->>'reason' AS reason
  FROM audit_logs
  WHERE action LIKE 'auth.%' AND created_at > now() - interval '1 hour'
  ORDER BY created_at DESC LIMIT 50;"
```

### An administration page refuses access {#admin-console-forbidden}

Administration functions can be used only in the admin console. If an administration page is opened from another address, the panel shows "Administration is on the admin console" and the address of the admin console. Select **Open the admin console** and sign in again. Without a domain, this address is the IP address of the host.

If an Owner or admin sees "The current account is not authorized to perform this operation." or "The current account lacks platform administration permissions and cannot access this page.":

1. Check the address bar of the browser. The domain must be the same as **Admin console hostname** under **Platform settings → Access and security**. The default is `op.console.<root domain>`, or `op-console.<root domain>` with Cloudflare Tunnel.
2. If no domain has been set yet, administration works only when the panel is opened by the IP address of the host. Replace the host name in the address bar with the IP address.
3. If the admin console hostname does not resolve yet, add the line `<public IP> <admin console hostname>` to the hosts file of your computer, and open the panel with this hostname. `sudo felis setup-link` and `sudo felis break-glass` print this line.
4. Access to `127.0.0.1` through an SSH tunnel is refused as well. Point the admin console hostname to the tunnel address in the hosts file of your computer, and open the panel with this hostname.

If the admin console answers `access_denied` with `operator console requests require the configured edge access path`, the request did not pass through the configured Cloudflare Access or reverse proxy. The log of the panel gives the reason, at most once every 30 seconds:

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep 'admin console request refused'
```

| Log | What to do |
| --- | --- |
| `… which is no trusted proxy` | The request did not come through a trusted proxy. Use the domain. The address of your own reverse proxy must be entered under **Additional trusted proxy addresses**; see [Choosing an access method](/en/operations/access#access-methods) |
| `the request carries no Cloudflare Access assertion` | The request did not pass through Cloudflare Access. Check that the Access application covers the admin console hostname |
| Any other text | The credentials of Access could not be verified. Check that the application audience (AUD) tag matches the panel settings, and that the host can reach Cloudflare to download the signing keys |

### Errors in the panel {#panel-errors}

| Message | What to do |
| --- | --- |
| The session has expired. Sign in again. | Sign in again. A session ends after 12 hours without use |
| The current account is not authorized to perform this operation. | Use an account with the required permission, or see [An administration page refuses access](#admin-console-forbidden) |
| Unable to connect to Felis. Check the network. | Reload the page and sign in again. If you use Cloudflare Access, sign in to Access again |
| The service is currently unavailable. Retry later. | The panel is restarting, or a component has stopped. If the message persists, see [A platform service is down](#services-down) |
| The sign-in service is currently unavailable. | [The database is unavailable](#database-unavailable) |
| Part of the platform is not responding at the moment… | Try again after a few seconds. If a change had been submitted, first check whether it took effect. If the message persists, see [A platform service is down](#services-down) |
| Another platform task is running; try again once it has finished. … | Wait until the current platform task has finished. Its progress is shown on the page where it was started |
| The operation failed because of an internal platform error. … Request ID: … | Find the request in the log, as shown below |

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep '<request ID>'
```

With [Felis-nano](/en/guide/nano), run `sudo docker compose logs felis-nano` in the deployment directory.

## Players and connections {#player-problems}

### Players cannot join {#players-cannot-join}

If only some players cannot join, look up the message shown by the client; see [Cannot connect to a server](/en/guide/join-problems). If no player can join:

1. **Check the port**: allow 25565/tcp in the security group and the host firewall; see [Ports](/en/guide/requirements#ports). The commands for the host firewall are:

   ::: code-group

   ```bash [firewalld (Rocky, CentOS, Fedora and others)]
   sudo firewall-cmd --permanent --add-port=25565/tcp
   sudo firewall-cmd --reload
   ```

   ```bash [ufw (Ubuntu, Debian)]
   sudo ufw allow 25565/tcp
   ```

   :::

   With firewalld, add `--zone=<zone>` if the network interface does not belong to the default zone; see [The panel does not open](#firewalld-zone).

2. **Check the address**: the domain must point to the public IP address of the host, and must not be proxied by Cloudflare (orange cloud). To join by IP address when a root domain is set and there are several servers, first [choose a default server](/en/guide/player-entry#single-server); without a root domain, the connection enters the server that was created first.
3. **Check the game proxy**:

   ```bash
   sudo k3s kubectl -n felis get pods -l app.kubernetes.io/component=velocity -o wide
   sudo felis logs velocity --tail=200
   ```

   | Symptom | What to do |
   | --- | --- |
   | The Pod is `Pending` and reports a port conflict | Another program uses port 25565. Stop that program |
   | The log shows `OutOfMemoryError` | Increase the memory under **Platform settings → Access and security → Game proxy**. The proxy restarts and disconnects all players |
   | The log shows `server list refresh failed` | The proxy cannot reach the panel; see [Internal interface errors](#internal-api-errors) |
   | The log shows no errors, but players still cannot connect | Run `sudo k3s kubectl -n felis rollout restart deploy/felis-velocity`. With [controller high availability](/en/guide/distributed#controller-ha), the target is `daemonset/felis-velocity` |

4. **Check the login space and the lobby**: open **Admin → Login & lobby** (called **Login space** if the lobby is not enabled). The login space should be **Running**; if the lobby is enabled, it should be **Running** too. If the page shows that one of them does not exist, see [A system server is missing](#system-servers-missing).
5. **Check the entry policy** under **Platform settings → Player entry**; see [Options of the player entry policy](/en/guide/player-entry#entry-policy). Changes take effect within 15 seconds.

### A server is not started when a player joins {#wake-refused}

When a player connects to a server that is not running and the server does not start, the game shows the reason. For what to do about each message, see [The server cannot start automatically](/en/guide/join-problems#start-refused).

"« X » was started not long ago" means that the start cooldown of the server has not ended. The player stays in the queue, and the server starts by itself after the cooldown. No action is needed.

### <span id="account-linking"></span>Linking or claiming fails {#account-link-errors}

| Message in the panel | What to do |
| --- | --- |
| The code is invalid or has expired. Obtain a new one. | Run `/link` in the game again and enter the new code on the **Account** page within 10 minutes |
| That Minecraft account is already linked to another panel account. … | Entering a binding code on the sign-in page creates an account whose username is the UUID of the Minecraft account. You can sign in with that account. To link the Minecraft account to a different panel account, the Owner opens that account under **Users** and selects **Unlink**; then run `/link` in the game again. If that account owns servers, transfer them first; see [Handling user accounts](/en/guide/administration#user-details) |
| Link your Minecraft account before claiming | [Link the account](/en/guide/account#account-linking) first, then claim the server |
| This exceeds the quota. Memory: … GiB in use, … GiB after this change, limit … GiB. …<br>This exceeds the quota (servers, CPU, memory or storage). … | The Owner raises the [quota](/en/guide/administration#quotas) of the account that owns the server |
| This server has been claimed by another account. | Reload the list of servers |
| The server is pending release or deletion at the next reclaim run. | Select **Cancel request** in the panel |

If `/link` has no effect in the game, see [Internal interface errors](#internal-api-errors).

### <span id="internal-api"></span>Internal interface errors {#internal-api-errors}

The game proxy and the login space communicate with the panel through an interface inside the cluster. If this communication is interrupted, players see "Login verification is temporarily unavailable. Please wait and try again.", and the proxy log shows `server list refresh failed`.

1. Make sure that the panel is running; see [A platform service is down](#services-down).
2. Make sure that the internal interface exists:

   ```bash
   sudo k3s kubectl -n felis get svc felis-api-internal
   ```

   If it does not exist, run the [install command](/en/operations/upgrade#update) again.
3. If the log shows `401`, the two sides use different tokens. Restart both, so that they read the same token. This disconnects all players:

   ```bash
   sudo k3s kubectl -n felis rollout restart deploy/felis-api deploy/felis-velocity
   sudo k3s kubectl -n minecraft delete pod login-0
   ```

   With [controller high availability](/en/guide/distributed#controller-ha), replace `deploy/felis-velocity` in the command with `daemonset/felis-velocity`.

| Log | Meaning |
| --- | --- |
| `FELIS_…_TOKEN unset` | The token is missing. Run the install command again |
| `403 wrong_caller` | A token is used for the wrong component. Check any Secrets that were changed manually |
| `the X and Y tokens are the same value` | Two components have the same token. Delete one of the two Secrets and run the install command again |

For a description of the tokens, see [Secrets](/en/reference/configuration#secrets).

## Servers {#server-problems}

### A server stays at Starting {#server-stuck-starting}

A server usually starts within 5 minutes. The first start and large modpacks take longer.

1. Open the **Console** tab of the server and read the current stage, the **Technical details** and the installation output.
2. Find the reason on the host:

   ```bash
   sudo k3s kubectl -n minecraft describe pod <server>-0
   sudo k3s kubectl -n minecraft logs <server>-0 --tail=200
   ```

3. Use the content shown:

   | Content | What to do |
   | --- | --- |
   | `Insufficient memory`, "Insufficient schedulable memory" | Reduce the memory of the server, or stop other servers |
   | `Insufficient cpu` | Stop other servers, or add CPU cores to the host |
   | The platform is holding back this start | The network isolation rules are missing or do not include the current address of the host yet. Run the [install command](/en/operations/upgrade#update) again on the controller; the server then continues to start by itself |
   | The server software could not be installed | [The server software cannot be installed](#software-install) |
   | `ImagePullBackOff`, `ErrImagePull`, "The host could not get the Java runtime from the platform registry" | [Image registry errors](#registry-errors) |
   | Errors from plugins, mods or configuration files in the log | See [Repeated crashes](/en/guide/server-problems#crash) |
   | `Permission denied`, `AccessDeniedException` | The custom image writes files outside `/data`. Change the image |
   | A volume is `Pending` | Check the disk space and the storage class of the host: `sudo k3s kubectl -n minecraft get pvc` |

4. If there is no obvious error, read the reason recorded by the platform:

   ```bash
   sudo k3s kubectl -n minecraft get minecraftserver <server> -o jsonpath='{.status.conditions}'
   ```

   | Reason | Meaning and what to do |
   | --- | --- |
   | `PodNotReady` | The game has not opened its port yet. Read the log as in step 3 |
   | `RconNotReachable` | The game has started, but RCON cannot be reached. Check whether the RCON settings in `server.properties` have been changed. Custom images must support RCON and listen on port 25575 |
   | `RconSecretUnavailable` | The RCON password is missing. The message names the missing Secret |
   | `NodeAddressReachable` | The address of the host has changed and has not been updated; see [The address of the host has changed](#host-address-changed). Alternatively, a range in the Helm value `networkPolicies.serverEgressAllowCIDRs` contains the address of a Felis host or worker node; see [Helm values](/en/reference/configuration#helm-values) |
   | `NodeUnavailable` | The node of the server is offline; see [Failover](/en/guide/distributed#failover) |
   | `NetworkPolicyMissing`, `EgressGateUnavailable` | Network isolation is not in effect. Run the [install command](/en/operations/upgrade#update) again |
   | `MaintenanceInProgress` | [The world is in use](#world-busy) |

If nothing changes for a long time, run `sudo felis logs operator` and make sure that the operator is working.

### A server failed to start {#server-failed}

**Failed to start** means that the server did not start within the time limit and all 3 automatic retries have been used.

1. Open the **Console** tab of the server, then find and solve the cause with the log and [A server stays at Starting](#server-stuck-starting).
2. Select **Retry start** on the **Console** tab.

If the server works but needs more time to start, raise the [Start time limit](/en/guide/server-settings#change-settings) in the settings of the server. The current start continues after saving, and **Retry start** is not needed. The limit is 5 minutes by default and 60 minutes at most.

To read the complete reason recorded by the platform, run this on the host:

```bash
sudo k3s kubectl -n minecraft describe minecraftserver <server>
```

If the reason is `InvalidSpec`, a setting of the server is invalid. The message names the field.

### A server was stopped after crashes {#server-crash-stopped}

After more crashes in a row than the set limit, the platform no longer restarts the server, and players who join do not start it. The limit is 3 by default and is changed under **Restart after a crash** in the server settings. The count starts again after one hour without a crash.

1. Read **Last output before the process exited** on the **Console** tab.
2. If it shows "Out of memory; the process was killed", increase the memory under **Settings → Resources**.
3. For other causes, see [Repeated crashes](/en/guide/server-problems#crash).
4. Select **Wake**. The crashes are then counted from zero.

### The server software cannot be installed {#software-install}

"The host could not read version information from the server software's official download site (…)" means that the host could not reach the address in brackets. Try again later. If the message persists, allow this address in the network; see [Offline environments](/en/guide/deployment#offline-install).

The server files are downloaded and verified before the server starts. The output of the installation is shown on the **Console** tab of the server. To see the whole output, or if the panel is unavailable, read it on the host:

```bash
sudo k3s kubectl -n minecraft logs <server>-0 -c install-server
```

| Log | What to do |
| --- | --- |
| `HTTP 403`, `HTTP 5xx` or a timeout | The download site is temporarily unavailable, or the host cannot reach the internet. Try again later |
| `content does not match its published digest` | The downloaded file is damaged. Retry the start |
| `the custom jar … is not in the server's files yet` | Upload the jar under **Files**, or correct its path under **Settings → Server software** |
| `the forge installer failed` (or `neoforge`) | Read the output of the installer. The cause is often a lack of memory, or that a Maven repository cannot be reached |
| `a forwarding mod … not found` | No forwarding component is available for this game version. Use another game version |

Servers that have been installed do not need to download anything when they start again.

### The Java runtime is unavailable {#runtime-unavailable}

The Java runtimes used by servers are copied from Docker Hub automatically after Felis has been installed, and are updated daily. Java 25, 21, 17 and 8 are copied in this order. The first copy usually takes a few minutes, and servers that use a version can be created as soon as that version has been copied.

If the panel shows "The required Java runtime is not ready yet", try again after a few minutes. If the message persists:

1. Check the progress of the copy:

   ```bash
   sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=build-tools --tail=50
   ```

2. If the log shows `timeout`, `connection reset` or `connection refused`, the host cannot reach Docker Hub. Run the install command again as described in [Install through a proxy](/en/guide/deployment#proxy), or push `mirror/eclipse-temurin` manually as described in [Hosts without internet access](#offline-build-tools).
3. Run the copy again. When it has finished, create the server or save its software settings again:

   ```bash
   sudo felis mirror-build-tools
   ```

### A server does not stop {#server-wont-stop}

If players are online, the server first notifies them, waits 30 seconds, during which the stop can be [cancelled](/en/guide/server-power#stop), and then saves the world. This takes several minutes if the world is large or is being backed up. If the server still does not stop:

1. Select **Force stop** under **Settings → Danger zone** of the server; see [Force stop](/en/guide/server-power#force-stop). Changes made since the last save may be lost.
2. If this has no effect, the platform Owner selects **Emergency stop** in the same place. The world is not deleted, but recent changes that have not been saved may be lost.
3. If the panel is unavailable, run this on the host:

   ```bash
   sudo k3s kubectl patch minecraftserver <server> -n minecraft --type=merge -p '{"spec":{"desiredState":"Stopped"}}'
   sudo k3s kubectl scale statefulset <server> -n minecraft --replicas=0
   sudo k3s kubectl get pods -n minecraft -l felis.lolicon.best/server=<server>
   ```

If the state is **Status unavailable**, the panel cannot read the state of the server at the moment, and what it shows may be outdated. The panel tries again automatically. If this persists, see [A platform service is down](#services-down).

::: danger Do not force-delete Pods or volumes
After a forced deletion, the game process may still be running and writing to the world, which damages the world.
:::

### An idle server does not hibernate or stop {#idle-stop}

By default, a server hibernates after 10 minutes with nobody online. If it does not hibernate or stop, check the following:

| Cause | What to do |
| --- | --- |
| **Idle handling** is off | Turn it on in the **Settings** of the server; see [Idle handling](/en/guide/server-power#idle) |
| The panel shows "The online player count could not be read. Idle handling is paused" | A plugin changes the output of the `/list` command. Restore its default format, or replace the plugin |
| The number of players is always 0 and the console does not respond | RCON is not enabled on the server; see [Completing the settings of older servers](#system-server-fields) |
| A backup is running, or the server started less than 3 minutes ago | Wait |

The following forms of the `/list` output are recognised: `There are 3 of a max of 20 players online`, `There are 3/20 players online` and `There are 3 out of maximum 20 players online`.

### An idle server stops instead of hibernating {#hibernate-fallback}

When a server hibernates, its memory is moved to the swap space of the host. If there is not enough swap space, the kernel of the host does not support it, or the world cannot be saved, the platform stops the server normally instead. The world is not affected.

1. Find the reason:

   ```bash
   sudo k3s kubectl -n minecraft get events --field-selector involvedObject.name=<server> | grep -i hibernat
   ```

   Show the swap space of the host:

   ```bash
   sudo swapon --show
   ```

2. Use the reason shown:

   | Reason | What to do |
   | --- | --- |
   | `insufficient_swap` | [Add swap space](/en/guide/requirements#manual-swap) of at least the total memory of all hibernated servers |
   | `unsupported_kernel` | The kernel of the host cannot move the memory of a server to swap on request, and more swap space does not help. Upgrade to Linux 5.19 or later |
   | `HibernateSkipped` | The world cannot be saved. Make sure that RCON is enabled on the server; see [An idle server does not hibernate or stop](#idle-stop) |
   | `incomplete` | The swap space cannot hold all of the memory. Add swap space |

### Resume is waiting for memory or CPU {#wake-waiting-memory}

While the server was hibernated, its memory and CPU were given to other servers. Once other servers have been stopped, it resumes automatically without any further action. If the server is waiting for memory and its running state does not have to be kept, it can also be stopped and started again, which requests resources with the current settings. The world has already been saved.

### The world is in use {#world-busy}

During a backup, a restore, a file change or a download, the server cannot be started and no other operation can use the world. If the panel shows "Stop the server completely before performing this operation.", the server is still shutting down.

1. Check for running operations under **Recent operations** on the **Backups** tab of the server and on its **Files** tab, and wait until they have finished. For a download, wait until the browser has received the whole file, or select **End download** under **Recent operations**. After a failed migration to another node, an admin has to [retry or abandon it](/en/guide/distributed#migrate-server); the steps below do not apply.
2. If an operation does not finish, look at the jobs on the host:

   ```bash
   sudo k3s kubectl -n minecraft get jobs -l felis.lolicon.best/server=<server>
   ```

3. After confirming that a job is stuck, delete it. Anything it was writing is lost. If it was a restore, [restore a backup](/en/operations/backup#restore-worlds) again before the server can start:

   ```bash
   sudo k3s kubectl -n minecraft delete job <job name>
   ```

4. If there is no job and the world is still reported as in use, wait two minutes and try again. If that does not help, remove the marker:

   ```bash
   sudo k3s kubectl -n minecraft annotate minecraftserver <server> felis.lolicon.best/maintenance-
   ```

### A system server is missing {#system-servers-missing}

The login space and the lobby are created during installation. If the **Login & lobby** (or **Login space**) page shows that one of them does not exist, the platform Owner selects **Create again**. It starts automatically afterwards.

If the page shows "This installation has no login space or lobby image configured", the Helm value `velocity.enabled` is `false`, and the game proxy is not enabled on this platform.

### <span id="configuration"></span>Completing the settings of older servers {#system-server-fields}

On platforms upgraded from early versions, some servers may have no idle handling or no RCON. They keep running with nobody online, always show 0 players, or have a console that does not respond.

Open **Platform settings → Access and security → System server completion**:

1. Select **Run completion** to set the default for servers without idle settings (hibernate after 10 minutes with nobody online). Existing settings are not changed.
2. If RCON is needed, turn on **Enable RCON on older user servers** and select **Run completion** again. The setting takes effect the next time each server starts.

A server with a custom image that does not support RCON can no longer start once RCON is enabled. Check this beforehand.

### Creating a server or changing its image is refused {#game-images}

The following errors occur only with servers that use custom images:

| Error code | What to do |
| --- | --- |
| `image_not_in_registry` | The image does not exist or has been removed. Build or push it again |
| `registry_unavailable` | [Image registry errors](#registry-errors) |
| `the registry no longer holds build …` | The build has been removed. Choose the image again in **Settings**. Images that must be kept should be added to the whitelist |
| `image_change_unconfirmed` | Back up the world, then select **The world is backed up. Change the image** |

After a change to a newer Minecraft version, older versions can no longer open the world. [Create a backup](/en/guide/server-backups#back-up-now) before the change.

### The world is still there after a server was deleted {#world-volume-kept}

When a server is deleted in the panel, the cleanup job archives its world and then removes all volumes that belong to the server. If a server is deleted directly with `kubectl`, the world stays and keeps its name in use, and creating a server with the same name fails with `world_volume_exists`. The steps below apply only to the second case.

Once the server no longer exists, neither the panel nor **Back up worlds now** can back up its world. Handle it on the host:

1. Find the volume of the world and note the values in the columns `NAME` and `VOLUME`:

   ```bash
   sudo k3s kubectl -n minecraft get pvc -l felis.lolicon.best/server=<server>
   ```

2. To keep the world, pack it. The second command should list the `level.dat` of each world directory. In a multi-node deployment, run this on the node where the server was:

   ```bash
   sudo tar -czf /root/<server>.tar.gz -C /var/lib/rancher/k3s/storage/<VOLUME>_minecraft_<NAME> .
   sudo tar -tzf /root/<server>.tar.gz | grep 'level\.dat$'
   ```

3. Delete the volume:

   ```bash
   sudo k3s kubectl -n minecraft delete pvc <NAME>
   ```

   ::: danger This cannot be undone
   A world that was not packed is lost permanently.
   :::

4. If the panel still shows the server, delete it there. Then create a server with the same name.
5. Put the archive back on the new server as described in [Restoring from a downloaded backup](/en/guide/server-backups#restore-download).

## Disk and host {#host-problems}

### Services stop because the disk is full {#disk-full-symptoms}

When the disk is full, the system stops some components to protect the host. Typical signs are that the panel does not open, servers stop, backups fail with "Not enough disk space", and components show the state `Evicted`.

1. Check the free space:

   ```bash
   df -h / /var/lib/rancher/k3s
   ```

2. Free space as described in [Freeing disk space](/en/operations/storage#free-space).
3. Wait about 5 minutes for the components to recover, and check with `sudo felis status`. Until then, file operations on this node and changes to the whitelist and ban list of stopped servers are answered with `node_disk_full`.
4. If a component stays at `ImagePullBackOff`, see [If images are not restored automatically](/en/operations/storage#disk-full-images).

### k3s certificates are about to expire {#k3s-certificates}

The internal certificates of k3s are valid for one year and are renewed when k3s restarts. After you receive the alert, restart k3s:

```bash
sudo systemctl restart k3s
sudo k3s certificate check --output table
```

Servers and players are not affected, and the panel is available again after about one minute. In a multi-node deployment, run `sudo systemctl restart k3s-agent` on the worker nodes.

Certificates are renewed only when less than 120 days remain. The CA certificates are valid for ten years; to replace them, see the [k3s documentation](https://docs.k3s.io/cli/certificate). For the certificate of the panel itself, see [Using a custom certificate](/en/operations/access#own-certificate).

### The system clock is not synchronised {#clock}

If the clock is wrong, codes are not accepted, sign-in behaves unexpectedly, and the off-site copy fails.

1. Turn on time synchronisation:

   ```bash
   sudo timedatectl set-ntp true
   timedatectl
   ```

   The output should contain `System clock synchronized: yes`.
2. If the clock is still not synchronised, allow outbound 123/udp in the firewall.

In a multi-node deployment, a difference of 90 seconds or more between the clocks of the nodes raises an alert. Follow the steps above on the node whose clock is wrong.

If the clock was ahead for a time, the last run of scheduled jobs such as the daily backup and the world cleanup may be dated in the future, and such a job does not run again before that date. Once the clock is right, the panel corrects the date within 5 minutes. If the panel is not running, correct it manually:

```bash
sudo k3s kubectl get cronjobs -A
sudo k3s kubectl -n <namespace> patch cronjob <name> --subresource=status --type=merge \
  -p '{"status":{"lastScheduleTime":null,"lastSuccessfulTime":null}}'
```

## Backups and database {#backups-database}

### A world backup fails {#backup-failures}

Read the reason under **Recent operations** on the **Backups** tab of the server. Move the pointer over the reason to see the original text of the log.

| Message, original text or error code | What to do |
| --- | --- |
| Not enough disk space: the world is …<br>Stopped because …<br>`not enough free disk` | [Freeing disk space](/en/operations/storage#free-space). A running server needs more space, so you can also stop it before the backup; see [Space required](/en/operations/backup#backup-contents) |
| Not enough disk space, so the restore did not start and the world was left as it was: …<br>`not enough free disk to restore` | [Free disk space](/en/operations/storage#free-space) and try again |
| Copying the world took longer than 5 minutes. No backup was made. | Stop the server, then back it up |
| The server stopped or restarted before the copy of its world was confirmed. No backup was made. | Create the backup again |
| It could not be confirmed that saving stayed off while the world was being copied. No backup was made. | Create the backup again |
| The last restore did not finish and the world may be incomplete, so it cannot be backed up. …<br>`the last restore into … did not finish` | The world may be part old and part new. Restore a backup again. To keep the current world instead, delete `.felis-restore-incomplete` under **Files** |
| `backup_store_full` | The total size of the backups has reached the cap. Delete backups you do not need, or raise the [backup store cap](/en/guide/platform-settings#retention) |
| `backup_cooldown` | The last manual backup was too recent. Wait and try again |
| `live_backup_console` | The running game cannot be reached. Try again later, or stop the server and back it up |
| `not_stopped` | The server is starting or stopping. Try again later |
| `maintenance_in_progress` | [The world is in use](#world-busy) |
| The server holds more than … files and folders and cannot be backed up. …<br>`more than 2000000 files and folders` | The world directory holds more than two million files and folders. Delete files that are not needed, then back up again |
| The backup archive failed verification, so the task did not finish. | Create the backup again, or restore another backup. If this happens repeatedly, check whether the disk works correctly |
| The task ran out of memory and was stopped by the system. | Stop servers that are not needed and try again |
| The task ran past its time limit and was stopped by the system. | If the task failed after about 30 minutes and has no log, it could not start. Run `sudo k3s kubectl -n minecraft describe pod <Pod name>` to see the reason. Common causes are a missing image, an unavailable volume or a node that is offline |
| `restore_in_progress` | An unfinished restore, migration or failover needs the backup. Delete it when that has ended |
| The backup is marked **Corrupt** | It cannot be restored. Create a new backup |
| The task failed without leaving a reason. …<br>`Job has reached the specified backoff limit` | Try again. If it fails repeatedly, read the log of the job as shown below |

Jobs are kept for 24 hours after they have ended. To read the log of a job:

```bash
sudo k3s kubectl -n minecraft get jobs -l felis.lolicon.best/server=<server>
sudo k3s kubectl -n minecraft logs job/<job name>
```

### A backup or world download fails {#download-failures}

| Message or error code | What to do |
| --- | --- |
| `export_busy` | Too many downloads are running. Each user can run one at a time and twelve per hour, and the whole platform can run four at a time. Try again later |
| `export_expired`, `this export has expired` | The download was not opened soon enough after it had been prepared. Download again, and allow the browser to download files |
| `the download ended before the archive did` | The download was cancelled, interrupted or too slow. Download again, and keep the page open until it has finished |
| `backup_corrupt` | The backup is damaged. Choose another one |
| `no such export` | The panel restarted during the download. Download again |

If an interrupted file download still keeps the world in use, select **End download** under **Recent operations** on the **Backups** tab. If the panel is unavailable, release the world on the host:

```bash
sudo k3s kubectl -n minecraft delete job -l app.kubernetes.io/managed-by=felis-export,felis.lolicon.best/server=<server>
```

### World cleanup fails {#world-cleanup-failed}

No worlds are lost when a cleanup fails, and the job runs again after 15 minutes. Look for the error in the log:

```bash
sudo k3s kubectl -n minecraft get jobs | grep felis-reaper
sudo k3s kubectl -n minecraft logs job/<job name>
```

The summary at the end of the log counts the results:

| Count | Meaning and what to do |
| --- | --- |
| `skipped` | Servers that could not be processed. The reason is in the log above |
| `corrupt` | Damaged backups, marked **Corrupt**. Create new backups |
| `verify_failed`, `expire_failed` | Backups that could not be read or deleted. They are tried again in the next run. Check whether the disk works correctly |
| `store_full` | The backup store is full, and the worlds are kept for now. Free space or raise the cap |
| `awaiting_stop` | Servers that are waiting to be stopped. If this lasts for days, check whether such a server is started again and again |
| `awaiting_node` | Servers whose world is on a lost node. The world is kept until the node returns or the Owner confirms the loss on the server page. This count does not make the job fail |

If the `[archive]` section of `felis.toml` is invalid, or the retention policy set in the panel cannot be read, the job removes no world and keeps failing until the problem is solved. Correct the configuration, or save the retention settings again under **Platform settings → Notifications and retention**.

If a world that is in use is treated as idle, check whether joins are reported correctly; see [Internal interface errors](#internal-api-errors).

### The database backup is overdue {#database-backup-overdue}

**Overdue** or **Never backed up** in red in **Control-plane database backup** means that the daily backup has not succeeded for more than 26 hours. **Never backed up** in grey means that the platform was installed less than 26 hours ago and the first daily backup has not run yet; no action is needed. If an upgrade reports `pre-upgrade hooks failed`, the cause is the same.

1. Find the reason:

   ```bash
   sudo k3s kubectl -n felis get cronjob felis-db-backup
   sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=db-backup --tail=50
   ```

2. Use the reason shown:

   | Reason | What to do |
   | --- | --- |
   | `connection refused` | [The database is unavailable](#database-unavailable) |
   | The disk is full | [Freeing disk space](/en/operations/storage#free-space) |
   | `SUSPEND` is `True` | Run `sudo k3s kubectl -n felis patch cronjob felis-db-backup -p '{"spec":{"suspend":false}}'` |

3. Run a daily backup immediately. The alert ends when it succeeds. **Back up now** in the panel does not end this alert:

   ```bash
   sudo k3s kubectl -n felis create job felis-db-backup-$(date +%s) --from=cronjob/felis-db-backup
   ```

### The database is unavailable {#database-unavailable}

Without the database, sign-in, the panel and server management do not work. Running servers are not affected. The panel answers requests with 503 and `platform_unavailable`. After a short interruption, try again after a few seconds and check whether changes submitted just before took effect. Audit entries of that time are kept in memory (up to 5000) and written once the database answers.

1. Check the state and the logs:

   ```bash
   sudo k3s kubectl -n felis get pods -l app.kubernetes.io/component=postgres
   sudo k3s kubectl -n felis describe deploy/felis-postgres | tail -n 30
   sudo k3s kubectl -n felis logs deploy/felis-postgres --tail=60
   sudo k3s kubectl -n felis logs deploy/felis-postgres -c upgrade-restore --tail=20
   sudo k3s kubectl -n felis logs deploy/felis-api -c migrate
   ```

2. Use the content shown:

   | Content | What to do |
   | --- | --- |
   | `Evicted`, `No space left on device` | [Services stop because the disk is full](#disk-full-symptoms) |
   | `ImagePullBackOff`, `ErrImagePull` | Restore the access of the host to Docker Hub |
   | `Insufficient memory` | Free memory on the host |
   | `CreateContainerConfigError` | [Recreate the database keys](#recreate-db-secrets) |
   | `database files are incompatible with server` | [PostgreSQL major versions](/en/operations/upgrade#postgresql-major) |
   | `database schema is newer than this felis build` | The current version is older than the version of the database. Run the [install command](/en/operations/upgrade#update) again |
   | A volume is `Pending` | The cluster has no default storage class. Check with `sudo k3s kubectl get storageclass` and [make one of the classes the default](https://kubernetes.io/docs/tasks/administer-cluster/change-default-storage-class/) |
   | `… holds files and no PG_VERSION …` | The database directory is incomplete, and the platform has not changed its content. See [The platform database is damaged](#database-damaged) |
   | `invalid page in block`, `could not locate a valid checkpoint record`, `PANIC` | The database files are damaged. See [The platform database is damaged](#database-damaged) |
   | `canceling statement due to statement timeout` | A query is too slow. Use the command below to see it |

   If none of these applies, run the [install command](/en/operations/upgrade#update) again to repair the platform. This also works while the database is down, except after an interrupted `felis db recover`, which must be completed first.

To see the running queries:

```bash
sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- psql -U postgres felis -c \
  "SELECT pid, state, wait_event, left(query, 120) AS query FROM pg_stat_activity;"
```

If the database runs but its data is wrong, [restore a database backup](/en/operations/backup#restore-database).

#### Recreate the database keys {#recreate-db-secrets}

- **`felis-postgres-superuser` or `felis-db-jobs` is missing**: run the install command again to create it.
- **`felis-db-password` is missing**: create it again with the original password, then run the install command again. First look up the database address in `felis.toml`, which has the form `postgres://felis:<password>@felis-postgres…`:

  ```bash
  sudo k3s kubectl -n felis get secret felis-config -o jsonpath='{.data.felis\.toml}' | base64 -d | grep 'postgres://'
  ```

  Save the password from the address in a file that contains only the password, without a line break at the end. Then run this command and delete the file:

  ```bash
  sudo k3s kubectl -n felis create secret generic felis-db-password --from-file=password=<file> \
    --dry-run=client -o yaml | sudo k3s kubectl apply -f -
  ```

### The platform database is damaged {#database-damaged}

A power failure or a disk fault can damage the files of the database so that it no longer starts. The restore function of the panel is then unavailable. `felis db recover` creates a new database from a local database backup and keeps the damaged files.

::: warning Use this only if the database is really damaged
If the database does not start because the disk is full, an image is missing or a key is missing, follow [The database is unavailable](#database-unavailable) first; no data is lost in these cases. A recovery loses the accounts, ownership changes and settings recorded after the backup. World files are not affected.
:::

Run the following on the controller:

1. List the available backups and the steps. This changes nothing:

   ```bash
   sudo felis db recover
   ```

2. Start the recovery with the name of a listed backup:

   ```bash
   sudo felis db recover -yes felis-db-<time>-<suffix>.tar
   ```

   The command verifies the backup, stops the panel, the operator and the database, restores the backup and starts the platform again. Running servers are not affected.

3. If the command is interrupted, run it again with the same backup or another one. Until it succeeds, do not start the components of the platform manually and do not run the install command.
4. Sign in again and check the servers:

   - All users have to sign in again.
   - Servers created after the backup still exist. They have **Protected server** turned on and no owner; [assign them](/en/guide/administration#assign-server) again.
   - World backups created after the database backup do not appear in the list.

5. The damaged files are kept in the directory `pgdata-damaged-<time>` on the database volume and take as much space as the previous database. After confirming that the platform works, delete them:

   ```bash
   sudo k3s kubectl -n felis exec deploy/felis-postgres -c postgres -- \
     sh -c 'rm -r /var/lib/postgresql/data/pgdata-damaged-*'
   ```

An older `felis` command on the controller does not have this function; run the [install command](/en/operations/upgrade#update) again once to update it. If the host has no usable backup, [rebuild from the off-site copy](/en/operations/offsite#rebuild).

### The off-site copy has stopped {#offsite-stopped}

Read the message under **Maintenance & Backups → Off-site copy**:

| Message | What to do |
| --- | --- |
| `endpoint unreachable or credentials rejected` | The endpoint or the access key is wrong. Select **Change bucket**, correct it, and select **Save and check** |
| `bucket … does not exist` | Create the bucket at the storage service |
| `the credentials cannot write to the bucket`, `the credentials cannot delete … from the bucket` | The access key lacks permissions. Grant it read, write and delete permission at the storage service |
| The bucket's objects are sealed with a different key than this host's. | See [Encryption key](/en/operations/offsite#offsite-key) |
| This host stands by and does not copy. | This host was rebuilt from the bucket. If it is to replace the original host, select **Take over the bucket** |
| Host … has taken this bucket over. | Another host writes to the bucket. If that host was only a rehearsal, select **Take over the bucket** on this host |
| **Last successful copy** is **Never**, and there is no log | The copy job is suspended. Check `sudo k3s kubectl -n felis get cronjob felis-offsite` |

Then select **Copy now**. The alert ends when the state changes to **Copying normally**. To read the log:

```bash
sudo k3s kubectl -n felis logs -l app.kubernetes.io/component=offsite --tail=100
```

## Mail and alerts {#mail-alerts}

### E-mails do not arrive {#mail-problems}

1. Open **Platform settings → Notifications and retention → Mail delivery** and make sure that it shows **Panel settings**. If it shows **Not configured**, set up the [mail service](/en/guide/platform-settings#mail-relay) first.
2. Select **Send test message**, then check the inbox and the spam folder.
3. Use the message shown:

   | Message or error code | What to do |
   | --- | --- |
   | `smtp_unreachable`, `smtp_tls`, `smtp_auth`, `smtp_auth_unencrypted`, `smtp_sender_refused`, `smtp_recipient_refused`, `smtp_failed` | See the error codes under [Mail relay](/en/operations/monitoring#mail-relay) |
   | `mail_rate_limited` | The hourly limit has been reached (120 by default), or one kind of mail has used up its share. The limit counts all mail, including account and server notices. Sign-in codes and server notices can each use only a part of it, and a small part is reserved for account notices. Try again later, or raise the **Hourly mail cap** |
   | `mail_undeliverable` | The mail server refused the message. Look for the reason in the log |
   | `mail_settings_changed` | Someone else has changed the settings. Reload the page and enter them again |

4. If the test message arrives but alerts do not, make sure that the Owner has verified their e-mail address under **Account → Email Verification**. Alerts are sent only to the Owner.
5. If the test message arrives but sign-in codes do not, make sure that the address has been verified in the account. Sign-in codes are sent only to verified addresses, and the sign-in page shows the same message for every address. For the first sign-in, or if no address has been added yet, sign in with a [binding code from the game](/en/guide/account#account-linking).

To see the answer of the mail server:

```bash
sudo k3s kubectl -n felis logs deploy/felis-api | grep -i smtp
```

## Files and schedules {#files-schedules}

### A file operation is refused {#file-manager-errors}

| Error code | What to do |
| --- | --- |
| `server_transitioning`, `not_stopped` | The server is starting or stopping. Try again later |
| `maintenance_in_progress` | [The world is in use](#world-busy) |
| `file_changed` | Someone else or the server has changed the file. Select **Load latest** and edit it again, or select **Overwrite anyway** |
| `file_exists` | A file with this name exists. Use another name, or select **Replace** |
| `volume_full` | The server has reached its disk quota, or the disk of the host is short of space. First check the disk usage under **Monitoring**. If it is close to the quota, delete files or increase the storage; see [Disk full](/en/guide/server-resources#disk-full). If it is well below the quota, free space on the host; see [Freeing disk space](/en/operations/storage#free-space) |
| `upload_staging_full` | Less than 10% of the disk of the host is free; see [Freeing disk space](/en/operations/storage#free-space) |
| `node_disk_full` | The disk of the server's node is full, or was full a few minutes ago. [Free space on that disk](/en/operations/storage#free-space), and try again about 5 minutes later |
| `too_large` | Files larger than 5 MiB cannot be edited in the panel. Download the file, change it and upload it again |
| `path_protected` | `server.properties`, `config` and `config/paper-global.yml` are managed by the platform and cannot be moved or renamed |
| `bad_path` | The path is invalid, or the file cannot be read, for example `config/paper-global.yml` |
| `archive_unsafe`, `archive_symlink` | The archive contains links or files that point outside the directory. Extract it on your computer and pack it again |
| `archive_invalid` | The archive is damaged. Pack it again |
| `archive_encrypted` | The archive is protected with a password. Pack it again without a password and upload it |
| `type_conflict` | A file and a directory have the same name. Delete or rename one of them first |
| `bad_url`, `download_failed` | The address is not a public HTTP(S) address, or the download failed. Check the address |
| `source_is_page` | The address returned a web page, and nothing was downloaded. Use the direct download address of the file |
| `proxy_dns` | The DNS of the host resolves the name to a placeholder address of proxy software (`198.18.0.0/15`). Turn off the fake-IP mode of that software, or give the host a regular DNS server |
| `too_many_file_ops` | Too many file operations are running. Wait until one has finished and try again |
| `too_many_uploads` | More than 4 large uploads are in progress. Wait until one has finished |
| `upload_not_found` | The upload was cancelled or interrupted for more than 6 hours. Upload again |
| `export_busy` | Too many downloads are running. Each user can run 4 at a time and 120 per hour, and the whole platform can run 8 at a time |
| `files_timeout` | The operation may still be running. Wait about two minutes and select **Refresh** to see the result |
| `files_interrupted` | The operation ended early and may be only partly done. Select **Refresh**, check the result, and try again |
| `files_no_room` | The host is short of memory or CPU. Try again later, or stop other servers |
| `rollback_incomplete` | Extracting or copying was interrupted, and the original content is in the directory named in the message. Check this directory before you try again |

Large uploads and archives are processed in the background for up to 2 hours, and continue after you close the page. To read the log of a job:

```bash
sudo k3s kubectl -n minecraft get jobs -l felis.lolicon.best/server=<server>,app.kubernetes.io/managed-by=felis-files
sudo k3s kubectl -n minecraft logs job/<job name>
```

### A schedule did not run {#schedule-errors}

The **Schedules** tab shows the latest result and its details:

| Result | Details | What to do |
| --- | --- | --- |
| Skipped | "The server was not running. Console commands and restarts were not run.", "The server was hibernating. Console commands and restarts were not run during that time.", "The server was already stopped.", "The server was already running.", "The server has no world save." | The server was not in the required state at that time. No action is needed. To run commands while the server hibernates or is stopped, add a start step before the command; see [Scheduled tasks](/en/guide/schedules) |
| Partly run | "The server was hibernating. Console commands and restarts were not run during that time." | The other steps have been run. See the row above |
| Skipped | "The server owner has changed and the task was disabled automatically. …", "The account that last saved this task can no longer manage the server, and the task was disabled automatically. …" | The current owner or an account with access checks the schedule and saves it again |
| Missed | "The platform service was not running at the scheduled time.", "The task could not be started within 10 minutes of its scheduled time." | The next run takes place as planned. Schedules that run only once must be set again |
| Failed | "The platform service stopped in the middle of this run." | The panel restarted during the run. Check the state of the server |
| Failed | "The server did not stop within 15 minutes." | [A server does not stop](#server-wont-stop) |
| Failed | "Another operation kept the world busy for 15 minutes.", "The server or its node was busy or not ready for 2 hours. The step was not run." | [The world is in use](#world-busy). If the node is offline, see [Failover](/en/guide/distributed#failover) |
| Failed | "The backup failed: …", "The backup did not finish within the waiting limit.", "The backup store is full. Ask an administrator to free space." | [A world backup fails](#backup-failures) |
| Failed | "The server owner's share of the backup store is used up. …" | Delete older backups of this owner, or raise the [backup store cap](/en/guide/platform-settings#retention) |
| Failed | "The server could not be started: …", "The server was not ready within the waiting limit.", "The server failed to start." | [A server failed to start](#server-failed) |
| Failed | "The backup Job was removed before its result could be read. …" | Check the list of backups on the **Backups** tab for a new backup |
| Failed | "The backup finished, but the server stopped for it is not running again: …" | The backup can be used. Solve the reason shown in the message, then start the server manually |
| Failed | "The server console could not be reached." | RCON is not enabled on the server; see [Completing the settings of older servers](#system-server-fields). Alternatively, the server did not respond for a time; read the console log |
| Failed | "The server could not run a console command. Check the command.", "The command failed: …" | Run the command on the **Console** tab and correct it according to the answer of the server |
| Failed | "The server did not answer the command in time, and the command may have executed. …" | Check the result in the console log before running the command again |

If a schedule runs at an unexpected time, check its time zone; see [Scheduled tasks](/en/guide/schedules).

## Custom images and builds {#builds-images}

This section applies only to platforms on which [custom container images](/en/guide/platform-settings#runtime-mode) are turned on.

### Image builds fail {#build-failures}

Open the failed build under **Build pipeline** and select **Scan & logs** to see the reason:

| Reason | What to do |
| --- | --- |
| `the scan blocked the image` | The image contains a critical vulnerability or a leaked key. Update the component and build again. If you accept the finding, add its ID to `[registry] scan_accept` |
| The base image or packages cannot be downloaded | Builds have no access to the internet. The Dockerfile must be based on an image in the internal registry, for example `mirror/eclipse-temurin:21-jre`, and contain all required files |
| `it changed after approval`, `context_changed` | The submission was changed after its review. Download it, review it and approve it again |
| `uploads_full`, `submission_quota_exceeded` | Delete submissions you do not need, or raise the [upload limits](/en/operations/storage#upload-limits) |
| `must target the internal registry` | The image name must point to the internal registry |
| `push` returns `403` | The target is under the reserved `felis/` or `mirror/`. Use another name |
| `push` returns `401` | Run the install command again to create the push credentials |
| `the node stopped the build pod: …` | If the message names `build_disk_limit`, the build used more disk space than this value (12Gi by default); raise it, and make sure that the host has enough space. Otherwise, [free disk space on the host](/en/operations/storage#free-space) |
| `… ran out of memory (build_mem_limit = …)` | The build used more memory than `build_mem_limit`. Raise the value in `[registry]` |
| `the build ran past its … deadline; …`, `no node could take the pod: …` | The text after the semicolon or colon gives the reason. `ImagePullBackOff` means that the build tools are missing; run `sudo felis mirror-build-tools` |
| `NetworkPolicy is not enforced` | The cluster does not enforce network policies. Check whether k3s was started with `--disable-network-policy` |

To read the complete log of each step:

```bash
sudo k3s kubectl -n felis-build get jobs,pods
sudo k3s kubectl -n felis-build logs job/<build job> --all-containers --prefix
```

For how to change `[registry]` settings, see [Editing by hand](/en/reference/configuration#manual-edit). Once an image has passed the scan, it is not scanned again. To scan it again, run `sudo felis mirror-build-tools` to update the vulnerability database, then build it again.

### Builds do not start {#build-pods-not-starting}

| Symptom | What to do |
| --- | --- |
| The build stays at **Queued** | The limit of builds at the same time has been reached (2 by default). Wait until other builds have finished. After the panel has restarted, builds also wait for the result of the user namespace check, which is repeated every minute; `sudo felis logs api` shows why it has not passed |
| `build_not_started` | The submission is approved, but its build was not started. Import the submission in the build form of the **Build Pipeline** and start the build there |
| `mirror/buildkit` or `mirror/trivy` shows `ImagePullBackOff` | The build tools have not been copied to the image registry yet. Make sure that the host can reach the internet, and run `sudo felis mirror-build-tools` |
| `failed to download vulnerability DB`, or an alert that the vulnerability database is out of date | Run `sudo felis mirror-build-tools` |
| `rootlesskit` errors, for example `operation not permitted` | The host does not let regular users create user namespaces; see below |
| Builds fail after setting `build_user_namespaces = "on"` | The host does not support this feature. Change the value to `"auto"` |

To let regular users create user namespaces, run the commands for the system of the host. The setting applies to all programs on the host:

::: code-group

```bash [Rocky, CentOS, RHEL, Fedora]
echo 'user.max_user_namespaces = 28633' | sudo tee /etc/sysctl.d/99-zz-felis-build.conf
sudo sysctl --system
```

```bash [Ubuntu 23.10 and later]
echo 'kernel.apparmor_restrict_unprivileged_userns = 0' | sudo tee /etc/sysctl.d/60-felis-build.conf
sudo sysctl --system
```

:::

- Rocky Linux, CentOS, RHEL and Fedora allow this by default. They need the setting only if `sudo sysctl user.max_user_namespaces` shows 0.
- Ubuntu 24.04 and later usually do not need this setting. Keep `build_user_namespaces = "auto"`.

#### Hosts without internet access {#offline-build-tools}

Get the following images on a computer with internet access, then push them to the internal image registry. If custom container images are not turned on, only `eclipse-temurin` is needed. The images must match the processor architecture of the host. Mirrors set for `docker.io` in `registries.yaml` are used only when k3s pulls images; the automatic copy connects to the source addresses directly.

| Internal name | Source |
| --- | --- |
| `mirror/buildkit:v0.35.2` | `docker.io/moby/buildkit:v0.35.2` |
| `mirror/buildkit:v0.35.2-rootless` | `docker.io/moby/buildkit:v0.35.2-rootless` |
| `mirror/trivy:0.77.0` | `ghcr.io/aquasecurity/trivy:0.77.0` |
| `mirror/trivy-db:2` | `mirror.gcr.io/aquasec/trivy-db:2` |
| `mirror/trivy-java-db:1` | `mirror.gcr.io/aquasec/trivy-java-db:1` |
| `mirror/eclipse-temurin:<8, 17, 21 or 25>-jre` | `docker.io/library/eclipse-temurin:<version>-jre` |

Then, on the controller:

1. Look up the password of the user `platform`:

   ```bash
   sudo k3s kubectl -n felis get secret felis-registry-auth -o jsonpath='{.data.platform}' | base64 -d
   ```

2. Forward the port of the image registry, and keep this command running until everything has been pushed:

   ```bash
   sudo k3s kubectl -n felis port-forward svc/registry 5000:5000
   ```

3. In another terminal, push the images to `localhost:5000/<internal name>` as the user `platform`.

The two vulnerability databases must be pushed again regularly.

### Image registry errors {#registry-errors}

1. Check whether the image registry is running and whether the host uses the correct address:

   ```bash
   sudo k3s kubectl -n felis get pods -l app.kubernetes.io/component=registry
   sudo k3s kubectl -n felis get svc registry -o jsonpath='{.spec.clusterIP}{"\n"}'
   sudo cat /etc/rancher/k3s/registries.yaml
   ```

2. Use the symptom:

   | Symptom | What to do |
   | --- | --- |
   | The name cannot be resolved when pulling `registry.felis.svc:5000/…`, or the address in `registries.yaml` differs from the address above | Run the install command again to update the file. If the file contains other entries of your own, see [Adding the registry address manually](#registries-yaml). For a worker node, run the [install command for worker nodes](/en/guide/distributed#add-worker-steps) again on that node; no new token is needed |
   | A push returns `401` | Run the install command again, then run `sudo k3s kubectl -n felis rollout restart deploy/registry deploy/felis-api` |
   | A push of a large image is interrupted | The registry is short of memory (limit 2Gi). Make the individual layers smaller |
   | All images are gone | Run `sudo felis mirror-build-tools` to restore the Java runtimes and build tools, then build the images of users again from their submissions |
   | A volume is `Pending` | The cluster has no default storage class. Check with `sudo k3s kubectl get storageclass` and [make one of the classes the default](https://kubernetes.io/docs/tasks/administer-cluster/change-default-storage-class/) |

#### Adding the registry address manually {#registries-yaml}

If `/etc/rancher/k3s/registries.yaml` contains other mirrors, the installer leaves the file unchanged. Edit the file and add the following entry under the existing `mirrors:`. `<address>` is the IP address shown by the command above:

```yaml
mirrors:
  "registry.felis.svc:5000":
    endpoint:
      - "http://<address>:5000"
```

Save the file and restart k3s. Running servers are not affected:

```bash
sudo systemctl restart k3s
```

On a worker node, the service is `k3s-agent`.
