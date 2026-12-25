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

Large files are uploaded in parts and can be continued after an interruption. Compress a folder with many small files to a `.zip` file on your computer first, then upload it and [extract](#archives) it on the server.

If a file has a public download URL, select **Download from URL**. The path to save it to is relative to the root directory of the server files, for example `plugins/example.jar`. If the path ends with `/`, the file keeps its name from the URL.

## Downloading files {#download}

Select the download button in the row of the file. A folder, or a selection of several items, is downloaded as a `.zip` file.

To download a complete world, [Export world](/en/guide/server-backups#download) is recommended.

## Extracting and compressing {#archives}

- **Extracting**: select the extract icon in the row of the archive. The content is extracted to the current directory. Supported formats are `.zip`, `.tar`, `.tar.gz` and `.tgz`. If existing files would be overwritten, the panel lists them for confirmation.
- **Compressing**: select several items and then **Archive selected**. A `.zip` file is created on the server.

`.rar`, `.7z` and `.mrpack` files must first be converted to `.zip` on a computer. Password-protected archives cannot be extracted and must be created again without a password.

## Editing, moving and deleting {#edit}

- **Editing**: select a text file to edit it in the browser. The limit is 5 MiB. Common configuration files can also be [changed with a form](/en/guide/game-settings#server-properties). If another user or the server has changed the file since it was opened, the edit is not saved; choose **Load latest** or **Overwrite anyway**.
- **Copying and moving**: select the items, choose **Copy** or **Cut**, go to the target directory and paste them.
- **Searching**: the search looks for file names in the current directory and its subdirectories, shows up to 500 results and skips the directories with chunk data.
- **Deleting**: files are permanently deleted after confirmation. [Back up](/en/guide/server-backups#back-up-now) important content first.

The "…" menu to the right of a file can also be opened with a right-click, or with a long press on mobile devices.

## Changing files while the server is running {#while-running}

- Changes to plugins and configuration usually take effect after a restart.
- The running game rewrites `server.properties`, for example after the console command `whitelist on`, and changes in the file may then return to their old values. Stop the server before changing this file.
- A running server may overwrite changes to world files, so the panel asks for an additional confirmation. Stop the server before changing a world.
- If files are uploaded or downloaded while the server is stopped, it can start only after the transfer has finished. To start it immediately, select **End download** under **Recent operations** on the **Backups** tab. This interrupts all file downloads of the server, including those started by other users.
- File operations are not available during a backup, restore or migration.

Copying, moving, compressing, extracting and downloading from a URL run in the background and continue after the page is closed. Their progress is shown under **Background operations**. If an operation could not be fully undone, **Background operations** lists the directory that holds the remaining content (`move-recovery-*` or `file-recovery-*`). Check its content before deleting it.

A file downloaded from a URL is written to the server after it has been received completely. If a backup, restore, migration or another file operation is running on the server at that time, writing waits for up to 10 minutes and then fails. If the sign-in session or API key that started the download has ended by then, or the platform services restart, the file is not written and must be downloaded again. To stop the download, select **Cancel download** under **Background operations** before writing starts; the file is then not written.

## Limits {#limits}

| Item | Limit |
| --- | --- |
| Size of an uploaded file | Half of the platform's upload space, at least 2 GiB. The upload must also fit into the [disk quota](/en/guide/server-resources#disk-quota) of the server |
| Large files (over 64 MiB) uploaded at the same time | 4 per account. When the limit is reached, uploads without progress for more than 15 minutes are cancelled automatically. Uploads without progress for 6 hours, or older than 24 hours, are cancelled |
| Download from URL | Public HTTP and HTTPS URLs only; receiving the file may take up to 30 minutes. If the remote server does not state the file size, the limit is 512 MiB |
| Downloads | 4 at a time and 120 per hour per account; 8 at a time for the whole platform |
| File operations at the same time | Immediate operations such as creating, saving, renaming and deleting: 2 per server, 4 for the whole platform. Background operations: 1 per server, 4 for the whole platform |
| Background operations | Up to 2 hours each |
| Directory listing | The first 2,000 entries, folders first and sorted by name. Use the search to find the others |
| Image preview | PNG, JPG, GIF and WebP up to 5 MiB |

In file names that are not encoded in UTF-8, each unreadable byte is shown as `�` followed by two hexadecimal digits. Such files can be renamed, downloaded and deleted as usual.

The following files are protected:

- `config/paper-global.yml` contains the forwarding secret of the proxy. Its text cannot be viewed or downloaded; it can only be changed through the form.
- Credentials in `server.properties` are hidden when the file is downloaded or copied.
- `server.properties`, `config` and `config/paper-global.yml` cannot be renamed or moved.

If an operation fails, see [A file operation is refused](/en/operations/troubleshooting#file-manager-errors).
