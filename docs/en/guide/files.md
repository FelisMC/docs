---
title: File manager
description: Upload, download, edit, compress and extract server files in the panel, with the limits on size and number.
---

# File manager {#files}

The **Files** tab manages all files of a server, including worlds, plugins, mods and configuration. Felis does not provide SFTP or FTP.

The tab works while the server is running or stopped. A hibernated server must be resumed or stopped first. Files can also be uploaded to a new server before its first start. Collaborators at the **Operator** level cannot access files.

## Common directories {#folders}

| Location | Content |
| --- | --- |
| `world` | The world. With Paper and Purpur, the Nether and the End may be in `world_nether` and `world_the_end` |
| `plugins` | Plugins and their configuration (Paper, Purpur) |
| `mods`, `config` | Mods and their configuration (Fabric, Quilt, Forge, NeoForge) |
| `server.properties` | Game settings; see [server.properties](/en/guide/game-settings) |
| `logs`, `crash-reports` | Older logs and crash reports |

## Uploading files {#upload}

1. Open the **Files** tab and go to the target directory.
2. Select **Upload** or **Upload folder**, or drag files or folders into the list.
3. If a file with the same name exists, choose **Replace** or **Skip**.

Large files are uploaded in parts and can be continued after an interruption. If a file has a public download URL, select **Download from URL** and enter the path to save it to, for example `plugins/example.jar`.

## Downloading files {#download}

Select the download button in the row of the file. A folder, or a selection of several items, is downloaded as a `.zip` file.

To download a complete world, [Export world](/en/guide/server-backups#download) is recommended.

## Extracting and compressing {#archives}

- **Extracting**: select the extract icon in the row of the archive. The content is extracted to the current directory. Supported formats are `.zip`, `.tar`, `.tar.gz` and `.tgz`. If existing files would be overwritten, the panel lists them for confirmation.
- **Compressing**: select several items and then **Archive selected**. A `.zip` file is created on the server.

`.rar`, `.7z` and `.mrpack` files must first be converted to `.zip` on a computer.

## Editing, moving and deleting {#edit}

- **Editing**: select a text file to edit it in the browser. The limit is 5 MiB. Common configuration files can also be [changed with a form](/en/guide/game-settings#server-properties).
- **Copying and moving**: select the items, choose **Copy** or **Cut**, go to the target directory and paste them.
- **Searching**: the search looks for file names in the current directory and its subdirectories, shows up to 500 results and skips the directories with chunk data.
- **Deleting**: files are permanently deleted after confirmation. [Back up](/en/guide/server-backups#back-up-now) important content first.

The "…" menu to the right of a file can also be opened with a right-click, or with a long press on mobile devices.

## Changing files while the server is running {#while-running}

- Changes to plugins and configuration usually take effect after a restart.
- A running server may overwrite changes to world files, so the panel asks for an additional confirmation. Stop the server before changing a world.
- If files are uploaded or downloaded while the server is stopped, it can start only after the transfer has finished.
- File operations are not available during a backup, restore or migration.

Copying, moving, compressing and extracting run in the background and continue after the page is closed. Their progress is shown under **Background operations**. If an operation could not be fully undone, **Background operations** lists the directory that holds the remaining content (`move-recovery-*` or `file-recovery-*`). Check its content before deleting it.

## Limits {#limits}

| Item | Limit |
| --- | --- |
| Size of an uploaded file | Half of the platform's upload space, at least 2 GiB. The upload must also fit into the [disk quota](/en/guide/server-resources#disk-quota) of the server |
| Large files (over 64 MiB) uploaded at the same time | 4 per account. Uploads without progress for 6 hours are cancelled |
| Download from URL | Public HTTP and HTTPS URLs only. If the remote server does not state the file size, the limit is 512 MiB |
| Downloads | 4 at a time and 120 per hour per account; 8 at a time for the whole platform |
| Background operations | Up to 2 hours each |
| Image preview | PNG, JPG, GIF and WebP up to 5 MiB |

The following files are protected:

- `config/paper-global.yml` contains the forwarding secret of the proxy. Its text cannot be viewed or downloaded; it can only be changed through the form.
- Credentials in `server.properties` are hidden when the file is downloaded or copied.
- `server.properties`, `config` and `config/paper-global.yml` cannot be renamed or moved.

If an operation fails, see [A file operation is refused](/en/operations/troubleshooting#file-manager-errors).
