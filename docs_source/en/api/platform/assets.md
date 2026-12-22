---
pageClass: api-page
title: Asset Library API
head:
  - - meta
    - name: description
      content: Use a personal Management API key to check storage, upload and manage files, and use approved assets in Seedance videos.
---

# Asset Library API

Use the Asset Library API to find and upload files, rename or favorite them, and sync assets to Seedance. Start by checking your available storage.

For the console workflow, see [Using the Asset Library](/guide/studio/asset-library). It covers managing files, configuring Studio auto-save, and binding a Seedance account.

::: warning Access requirements
Access is limited to owners of personal accounts with the Asset Library API enabled. Create a personal Management API key in the [ZenMux console](https://zenmux.ai/platform/management). Organization keys, inference keys, and OAuth tokens cannot access these endpoints.
:::

Store the key in the server-side environment variable `ZENMUX_MANAGEMENT_API_KEY`. All `/assets` paths below are relative to `https://zenmux.ai/api/v1/management`. Use `Content-Type: application/json` for request bodies, except for the file upload form described below.

```bash
curl -sS https://zenmux.ai/api/v1/management/assets/storage \
  -H "Authorization: Bearer $ZENMUX_MANAGEMENT_API_KEY"
```

## Storage and limits

```http
GET /assets/storage
GET /assets/limits
```

`GET /assets/storage` returns usage and automatic save settings for the account. An example response follows.

```json
{
  "success": true,
  "data": {
    "enabled": true,
    "state": "normal",
    "limit_bytes": 5368709120,
    "used_bytes": 1048576,
    "reserved_bytes": 0,
    "remaining_bytes": 5367660544,
    "overage_bytes": 0,
    "overage_started_at": null,
    "cleanup_deadline": null,
    "trash_retention_seconds": 604800,
    "auto_save": {
      "uploads_enabled": false,
      "outputs_enabled": true,
      "chat": { "enabled": true, "folder_id": "" },
      "image": { "enabled": true, "folder_id": "" },
      "video": { "enabled": true, "folder_id": "" }
    }
  }
}
```

- `state` can be `normal`, `full`, `overage_grace`, `cleanup_pending`, or `cleanup_execution`. `remaining_bytes` never drops below zero. Check `overage_bytes` for the excess.
- `auto_save.uploads_enabled` and `auto_save.outputs_enabled` control automatic saving of submitted Studio attachments and model outputs, respectively. The legacy `chat`, `image`, and `video` fields all reflect the same output setting.

`GET /assets/limits` returns the current limits. Check both `max_file_bytes` and `remaining_bytes` before uploading.

| Field | Meaning |
| --- | --- |
| `max_file_bytes` | Maximum size of one file in bytes |
| `max_page_size` | Up to 100 files per page |
| `upload_session_seconds` | Upload reservation lifetime, currently 900 seconds. The signed form may expire sooner |
| `access_session_seconds` | Access session lifetime, currently 900 seconds |
| `trash_retention_seconds` | Trash retention, currently 604800 seconds (7 days) |

## List and inspect assets

```http
GET /assets
GET /assets/{asset_id}
```

The list contains files only. This request finds images with `cover` in the filename, newest first.

```bash
curl -sS -G https://zenmux.ai/api/v1/management/assets \
  -H "Authorization: Bearer $ZENMUX_MANAGEMENT_API_KEY" \
  --data-urlencode "type=image" \
  --data-urlencode "q=cover" \
  --data-urlencode "limit=20"
```

| Optional parameter | Values |
| --- | --- |
| `type` | `image`, `video`, `audio`, `file` |
| `status` | `processing`, `ready` (default), `trashed` |
| `source` | `local_upload`, `studio_chat`, `studio_image`, `studio_video`, `copy` |
| `favorite` | `true` or `false` |
| `q` | Text to match within filenames, 1–128 characters after trimming |
| `sort` | `created_at`, `-created_at` (default), `name`, `-name`, `size_bytes`, `-size_bytes` |
| `limit` | 1–100, default 20 |
| `cursor` | `data.next_cursor` from the previous page. Omit on the first request |

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "fileA123",
        "name": "cover.png",
        "type": "image",
        "mime_type": "image/png",
        "size_bytes": 1048576,
        "status": "ready",
        "favorite": true,
        "source": "studio_image",
        "folder_id": null,
        "created_at": "2026-10-28T02:00:00.000Z",
        "updated_at": "2026-10-28T02:00:00.000Z",
        "trash_expires_at": null,
        "metadata": {
          "source_studio": "image",
          "model": "example/model",
          "aspect_ratio": "1:1",
          "resolution": "1024x1024",
          "width": 1024,
          "height": 1024,
          "duration_ms": null
        }
      }
    ],
    "next_cursor": null,
    "has_more": false
  }
}
```

When `has_more` is `true`, pass `next_cursor` unchanged as the next request’s `cursor`. Start over without a cursor if you change the filters or sort order.

Use `items[].id` in `GET /assets/{asset_id}` to retrieve a file. The response’s `data` has the same shape as one list item. Files in the root folder have a null `folder_id`. Missing media metadata fields are null.

## Upload a file {#upload}

```http
POST /assets/uploads/initialize
POST /assets/uploads/{upload_id}/complete
```

1. Send the file metadata to `initialize` to obtain `data.upload_id` and `data.upload`.
2. Copy every field from `upload.fields` into a `multipart/form-data` form. Append the whole file last under `file` and POST the form to `upload.url`. **Send the Management API key only to ZenMux.** Never forward the Authorization header to storage or log the signed form.
3. After the upload succeeds, call `complete` with the `upload_id` and no request body. Use the returned `data.asset_id` to manage the file in your library.

| Initialization field | Requirements |
| --- | --- |
| `name` | Filename, up to 255 characters. Exclude path separators and control characters. `.` and `..` are invalid |
| `file_size` | Exact file size in bytes, a positive integer |
| `mime_type` | Media type, such as `image/png` |
| `sha256` | SHA-256 of the file contents as 64 lowercase hexadecimal characters |
| `client_request_id` | Unique operation ID, 1–80 characters matching `[A-Za-z0-9_-]` |
| `folder_id` | Optional. Omit to upload to the root folder |

This example uses Python 3.11+ and `requests`. Place `reference.png` in the current directory and set `UPLOAD_REQUEST_ID`. Reuse that ID when retrying the same upload. Choose a new ID for a different file.

```python
import hashlib
import os
from pathlib import Path

import requests

base = "https://zenmux.ai/api/v1/management/assets"
headers = {"Authorization": "Bearer " + os.environ["ZENMUX_MANAGEMENT_API_KEY"]}
path = Path("reference.png")


def post(endpoint, **kwargs):
    response = requests.post(base + endpoint, headers=headers, timeout=30, **kwargs)
    response.raise_for_status()
    return response.json()["data"]


with path.open("rb") as file:
    digest = hashlib.file_digest(file, "sha256").hexdigest()

session = post("/uploads/initialize", json={
    "name": path.name,
    "file_size": path.stat().st_size,
    "mime_type": "image/png",
    "sha256": digest,
    "client_request_id": os.environ["UPLOAD_REQUEST_ID"],
})
form = session["upload"]
if form is not None:
    with path.open("rb") as file:
        uploaded = requests.post(
            form["url"], data=form["fields"],
            files={"file": (path.name, file, "image/png")}, timeout=120,
        )
        uploaded.raise_for_status()

asset = post(f"/uploads/{session['upload_id']}/complete")
print(asset["asset_id"])
```

If storage accepted the file but confirmation failed, retry `complete` directly. If the file is already stored, initialization can return `upload: null`. Skip the form POST and call `complete` to get the asset ID. A size mismatch can fail during transfer or return `material_upload_metadata_mismatch` at confirmation, releasing the reservation.

If the form signature expires before you upload the file, retry `initialize` with the same parameters and `client_request_id`. You will receive a new form if the storage reservation is still valid. If you receive `material_upload_expired`, start a new upload with a new `client_request_id`.

## Rename or favorite a file

```http
PATCH /assets/{asset_id}
```

```json
{"name": "reference.png", "favorite": true}
```

Supply at least one field. The upload filename rules apply to `name`. Set `favorite` to `false` to remove a favorite. The response’s `data` contains the updated file.

## Trash, restore, or permanently delete a file

```http
POST /assets/{asset_id}/lifecycle
```

```json
{"operation": "trash", "client_request_id": "trash-fileA123-01"}
```

| `operation` | Effect |
| --- | --- |
| `trash` | Move a ready file to the trash. It still counts toward storage |
| `restore` | Restore the file before it expires. If its folder is also in the trash, restore the folder in the console first |
| `delete` | Permanently delete a trashed file and release storage. This cannot be undone |

On success, `data` contains `id`, `operation`, and `count`. Use the request ID format described under uploads. Use a new ID for each operation and reuse it for retries. Replays return the original receipt. Fetch the file details for its current state.

::: warning Linked Seedance assets
If you receive `material_volc_delete_confirmation_required`, review the impact of removing the link. To proceed, send `trash` or `delete` with a new request ID and `"confirm_volc_delete": true`. Removing the last link triggers upstream deletion. Sync the file again after restoring it.
:::

## Sync to Seedance {#seedance}

Link your Seedance account in ZenMux and wait for the asset group to be ready. Submit an image, video, or audio file from the library. Poll with **the same library asset ID**. Replace `fileA123` with the actual file ID.

```bash
BASE=https://zenmux.ai/api/v1/management/assets
ASSET_ID=fileA123
curl -sS -X POST "$BASE/$ASSET_ID/seedance" \
  -H "Authorization: Bearer $ZENMUX_MANAGEMENT_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"client_request_id":"sync-fileA123-01"}'

curl -sS "$BASE/$ASSET_ID/seedance" \
  -H "Authorization: Bearer $ZENMUX_MANAGEMENT_API_KEY"
```

The body of `POST /assets/{asset_id}/seedance` accepts only `client_request_id`. Reuse it for retries. `GET /assets/{asset_id}/seedance` returns the current status in the same format.

```json
{
  "success": true,
  "data": {
    "asset_id": "seedB456",
    "status": "active",
    "review_status": "approved",
    "asset_uri": "asset://seedB456"
  }
}
```

- `status` tracks synchronization. Poll again later for `queued`, `submitting`, or `processing`. Stop polling on `failed`.
- `review_status` tracks review and can be `not_submitted`, `in_review`, `approved`, `review_failed`, or `unknown`.
- Here, `data.asset_id` identifies the Seedance asset. `asset_uri` is available only when `status` is `active` and `review_status` is `approved`. Otherwise it is null.

Use an **inference key** from the same account for the [native video generation API](/api/zenmux/generate-videos-native). Pass the returned `asset_uri` unchanged in the `content` array for a compatible Seedance model. This item uses an approved image as the first frame.

```json
{"type": "image_url", "role": "first_frame", "image_url": {"url": "asset://seedB456"}}
```

## Common errors

For an Asset Library error, check the `message` in the JSON response. For example, a `400` response can contain `{"success":false,"message":"material_management_invalid_cursor","data":null}`.

| HTTP | What to check |
| --- | --- |
| `400` | Check the request fields, cursor, and `client_request_id`. Drop the old cursor when filters change |
| `401` / `403` | Verify the Bearer key is valid, belongs to a personal account, and has Asset Library API access |
| `404` | Use a file ID from the current account. Folders, permanently deleted files, and files in other accounts are unavailable through the detail endpoint |
| `429` | Reduce the request rate and back off between retries |

| `message` | Next step |
| --- | --- |
| `material_idempotency_conflict` | The request ID was used with different parameters. Keep the parameters unchanged when retrying the same operation. Use a new ID for a new operation |
| `material_volc_group_not_ready` | [Bind a Seedance account in the console](/guide/studio/asset-library#seedance) and wait for the asset group to become ready before submitting |
| `material_volc_link_exists` | The file is already linked. Call `GET /assets/{asset_id}/seedance` with the original library file ID to check its status |
