---
title: Images and modpack submissions
description: Submit modpacks with their own runtime environment, review them and build them into images, and maintain the images available to servers.
---

# Images and modpack submissions {#images-and-submissions}

Besides [server software](/en/guide/software), servers can run from custom container images. Images are meant for servers that need special system dependencies, and for complete runtime environments that regular users submit and an admin reviews. Common server software and [modpacks](/en/guide/plugins#modpacks) do not need an image.

This feature is off by default. The Owner must first turn on **Custom container images** under **Platform settings → General → Runtime mode and optional components**; see [Optional components](/en/guide/platform-settings#optional-components).

## Submitting a modpack {#submit-modpack}

Before regular users can submit, the Owner must also turn on **Allow member submissions** under **Admin → Images & builds → Submissions**. Admins and the Owner can always submit.

1. Prepare a `.tar.gz` archive with the `Dockerfile` at its top level and every file the build needs. The archive must not contain symbolic links, hard links or other special files. An archive that does not meet these requirements is refused at the end of the upload.
2. Open **My Submissions**. Under **Submit New Modpack**, enter a **Display Name** and choose the archive.
3. Select **Submit**. If the upload is interrupted, select **Continue upload** to resume it. A submission marked **File not uploaded** in the list can be completed with **Continue upload** as well.

Builds have no internet access, so `RUN` instructions in the `Dockerfile` cannot download packages or files. The base image must come from the internal registry. The platform provides these Java runtime images:

| Java version | Base image |
| --- | --- |
| 8 | `registry.felis.svc:5000/mirror/eclipse-temurin:8-jre` |
| 17 | `registry.felis.svc:5000/mirror/eclipse-temurin:17-jre` |
| 21 | `registry.felis.svc:5000/mirror/eclipse-temurin:21-jre` |
| 25 | `registry.felis.svc:5000/mirror/eclipse-temurin:25-jre` |

The submission then waits for review by an admin. After approval it is built automatically. Until it has been reviewed, a submission can be withdrawn with **Withdraw**, which deletes the uploaded file.

Only admins can select the finished image, either when they create a server or in the settings of an existing server; self-service creation cannot select it. The submitter can send the **Image Reference** to an admin.

### Submission limits {#submission-limits}

| Limit | Default |
| --- | --- |
| Submissions waiting for review, per user | 5 |
| Size of one archive | 1 GiB |
| Contents of one archive after extraction | 4 GiB, 200,000 files and folders |
| Total uploads per user | 2 GiB |
| Total uploads of all users | 4 GiB |

The limits for one archive and for all users can be changed in the `[registry]` section of `felis.toml`; see the [configuration reference](/en/reference/configuration#felis-toml).

## <span id="submissions"></span>Reviewing submissions {#review}

1. As an admin, open **Admin → Images & builds** and choose a pending submission under **Submissions**.
2. Select **Download context** and check the `Dockerfile` and the other files.
3. Select **Approve** to build the image and scan it for vulnerabilities, or select **Reject** and enter a reason, which is shown to the submitter.

If the submitter uploads the file again during the review, **Approve** is refused. Reload the page and review the new version. To make sure that the downloaded file is the one shown on the page, compare the output of `sha256sum` with **Context SHA-256**.

When a build fails, **Submissions** and **My Submissions** show **Build failed** beside the review status, with the cause. **How to fix this** opens the troubleshooting page.

- If the archive is at fault, the submitter corrects it and creates a new submission.
- For any other cause, once it is resolved, an admin selects **Trigger New Image Build** under **Build pipeline** and imports the submission to rebuild it.

Deleting a submission also deletes its uploaded file. Images already built are kept, but they can no longer be rebuilt from it.

## Viewing and cancelling builds {#build-pipeline}

**Admin → Images & builds → Build pipeline** lists all builds:

- **See the progress or the reason for a failure**: select **Scan & logs**. For common reasons, see [Image builds fail](/en/operations/troubleshooting#build-failures).
- **Stop a build**: select **Cancel**. If the image has already been pushed to the registry, the build is recorded as succeeded, the image is added to the whitelist, and the panel reports that the build has already finished.
- **Download the scan results**: download the **Trivy report** or the **SBOM** under **Scan & logs**.

An image that was built successfully and passed the scan is added to the whitelist automatically. An image is blocked if the scan finds a vulnerability of severity CRITICAL for which a fixed version exists.

By default, at most two builds run at the same time, and further builds wait. A build also waits while the cluster cannot create its job, and starts automatically once this is resolved. The number of parallel builds and the scan rules are set in the `[registry]` section of `felis.toml`:

| Key | Description |
| --- | --- |
| `max_concurrent_builds` | Number of builds that run at the same time, 1–6 |
| `scan_fail_on` | Severities that block an image |
| `scan_fail_unfixed` | When on, vulnerabilities without a fixed version block an image as well |
| `scan_accept` | IDs of accepted vulnerabilities, which no longer block an image |

### Starting a build manually {#manual-build}

A manual build is meant for urgent debugging. It does not change the review status of the submission:

1. Under **Trigger New Image Build**, select **Import parameters from submission**, or fill in **Image Reference**, **Context Reference** and **Dockerfile Content**. **Base Image** is optional.
2. Select **Start Build**.

The build uses the `Dockerfile` in the archive. The **Dockerfile Content** field is only stored as a record.

## Managing the image whitelist {#images}

Servers that use an image can only choose enabled images from the whitelist. Manage it under **Admin → Images & builds → Whitelist**:

- **Add an external image**: select **Add Image** and enter the image reference including the registry host, for example `ghcr.io/example/server:1.21`. A tag, the wildcard `:*` or an image digest can be used. A server can use an image by digest only if the whitelist contains the same digest reference or a tag that currently points to this digest. An entry that ends in `:*` allows any tag, and the **Image tag** must be entered when a server is created.
- **Remove an image**: select the delete icon to the right of the image, then **Remove image**. New servers can no longer choose it.

The sources in the list have the following meanings:

| Source | Meaning |
| --- | --- |
| Platform build | Created by the build pipeline |
| External | Added by an admin |

For the requirements that an image must meet, see [Using images](/en/guide/create-server#images-versions).
