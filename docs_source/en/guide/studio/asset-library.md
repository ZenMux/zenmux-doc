---
title: Using the Asset Library
description: Upload, find, and reuse files in ZenMux, configure Studio auto-save, and add reference files to Seedance.
---

# Using the Asset Library

Use your account’s [Asset Library](https://zenmux.ai/platform/asset-library) to keep uploaded files and Studio outputs for future projects. Access is rolling out to selected accounts.

## Upload and find files

1. Open **All Materials**. To upload into a particular folder, open it first. Click **Upload** at the top right and choose files from your device.
2. Once the upload finishes, search for a filename in the current folder or filter by file type. Open a file to preview it. Use its actions menu to rename it or add it to your favorites.
3. To reuse a file in Video Studio, click **+** in the input area, choose **Asset Library**, and select a reference file. The model and generation mode determine which file types and how many references you can use.

![Asset Library showing account storage, the Upload button, and the All Materials file grid](/asset-library/library-en.png)

To recover a file, open the file status filter in **All Materials**, select **Trash · 7 days**, and choose **Restore** for the file. Files in the trash still count toward storage. Permanently deleted files cannot be restored.

## Automatically save Studio inputs and outputs

Click **More Asset Library Settings** in the Account Storage card, or open [auto-save settings](https://zenmux.ai/platform/settings#automatic-transfer) directly. Under **Auto-Save**, choose what to keep. Each switch applies independently across all Studios in the current account.

| Setting | What it saves |
| --- | --- |
| **Save Uploaded Assets** | Files attached to a message you send or a generation task you submit |
| **Save Model Outputs** | Images, videos, audio, and artifacts created in Studio |

![Auto-Save settings with separate Save Uploaded Assets and Save Model Outputs switches](/asset-library/auto-save-en.png)

To find a saved file, open `studio` under **All Materials**, then choose `chat`, `image`, or `video`. Look in `uploaded` for attachments and `generated` for outputs. For example, Video Studio saves new videos to `studio/video/generated`. Existing files stay in their original folders.

If the library is full, an automatic save can fail. After freeing up space, use **Save to Asset Library** on the generated result if that action is available.

## Use reference files with Seedance {#seedance}

1. Open [Seedance Assets](https://zenmux.ai/platform/asset-library?tab=seedance). On your first visit, click **Bind Seedance Account**, choose an available account, review the instructions, and confirm.
2. Once the asset group is ready, click **Add Material**. Select existing images, videos, or audio files and confirm to submit them for review. The originals stay in **All Materials**.
3. Check each file’s status in **Seedance Assets**. Once it’s **Available**, you can select it for a compatible Seedance model in the same account.

To upload files programmatically, check review status, or get an `asset_uri` for an inference request, see the [Asset Library API](/api/platform/assets).
