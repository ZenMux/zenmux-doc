---
pageClass: api-page
title: 素材库 API
head:
  - - meta
    - name: description
      content: 使用个人 Management API Key 查询素材库容量、上传和管理文件，并将审核通过的素材用于 Seedance 视频生成。
---

# 素材库 API

用素材库 API 查找和上传文件、修改名称和收藏状态，或将已有素材同步到 Seedance。首次调用可以先查询剩余容量。

要通过控制台管理文件、设置 Studio 自动保存或绑定 Seedance 账户，请参阅[素材库使用指南](/zh/guide/studio/asset-library)。

::: warning 访问条件
仅已开通素材库 API 的个人账户所有者可用。请在 [ZenMux 控制台](https://zenmux.ai/platform/management) 创建个人 Management API Key。组织管理密钥、普通推理密钥和 OAuth 令牌均无法调用这些接口。
:::

将密钥保存在服务端环境变量 `ZENMUX_MANAGEMENT_API_KEY` 中。下文所有 `/assets` 路径都相对于 `https://zenmux.ai/api/v1/management`。有请求体时使用 `Content-Type: application/json`，直传文件时按下文的表单步骤操作。

```bash
curl -sS https://zenmux.ai/api/v1/management/assets/storage \
  -H "Authorization: Bearer $ZENMUX_MANAGEMENT_API_KEY"
```

## 容量与限额

```http
GET /assets/storage
GET /assets/limits
```

`GET /assets/storage` 返回账户用量和自动保存设置。以下为示例响应。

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

- `state` 可能为 `normal`、`full`、`overage_grace`、`cleanup_pending` 或 `cleanup_execution`。`remaining_bytes` 最小为 0，超额大小请看 `overage_bytes`。
- `auto_save.uploads_enabled` 和 `auto_save.outputs_enabled` 分别表示是否自动保存 Studio 中提交的附件和模型输出。`chat`、`image`、`video` 是兼容字段，均反映同一个输出开关。

`GET /assets/limits` 返回当前生效的限制。上传前请同时检查 `max_file_bytes` 和 `remaining_bytes`。

| 字段 | 含义 |
| --- | --- |
| `max_file_bytes` | 单文件大小上限，单位为字节 |
| `max_page_size` | 每页最多 100 个文件 |
| `upload_session_seconds` | 上传预留时间，当前为 900 秒。表单签名可能更早过期 |
| `access_session_seconds` | 访问会话有效期，当前为 900 秒 |
| `trash_retention_seconds` | 回收站保留时间，当前为 604800 秒（7 天） |

## 查询素材

```http
GET /assets
GET /assets/{asset_id}
```

列表只返回文件。下面的请求查找名称中含 `cover` 的图片，按创建时间从新到旧排序。

```bash
curl -sS -G https://zenmux.ai/api/v1/management/assets \
  -H "Authorization: Bearer $ZENMUX_MANAGEMENT_API_KEY" \
  --data-urlencode "type=image" \
  --data-urlencode "q=cover" \
  --data-urlencode "limit=20"
```

| 可选参数 | 取值 |
| --- | --- |
| `type` | `image`, `video`, `audio`, `file` |
| `status` | `processing`, `ready`（默认）, `trashed` |
| `source` | `local_upload`, `studio_chat`, `studio_image`, `studio_video`, `copy` |
| `favorite` | `true` 或 `false` |
| `q` | 文件名包含的文本，去除首尾空白后 1–128 个字符 |
| `sort` | `created_at`, `-created_at`（默认）, `name`, `-name`, `size_bytes`, `-size_bytes` |
| `limit` | 1–100，默认 20 |
| `cursor` | 上一页的 `data.next_cursor`。首次请求省略 |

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

当 `has_more` 为 `true` 时，将 `next_cursor` 原样作为下一次查询的 `cursor`。更改筛选条件或排序后，去掉游标重新查询。

将 `items[].id` 代入 `GET /assets/{asset_id}` 可查询单个文件。响应的 `data` 与列表中的单项结构相同。根目录文件的 `folder_id` 为 `null`。媒体元数据缺失时，相应字段为 `null`。

## 上传文件 {#upload}

```http
POST /assets/uploads/initialize
POST /assets/uploads/{upload_id}/complete
```

1. 向 `initialize` 发送文件信息，获取 `data.upload_id` 和 `data.upload`。
2. 将 `upload.fields` 中的所有字段原样放入 `multipart/form-data` 表单，最后添加 `file` 字段，将完整文件一次性 POST 到 `upload.url`。**只向 ZenMux 发送管理密钥**。不要向存储服务转发 Authorization 头，也不要记录签名表单。
3. 上传成功后，以 `upload_id` 调用 `complete`，无需请求体。返回的 `data.asset_id` 是后续管理文件使用的素材库 ID。

| 申请上传的 JSON 字段 | 要求 |
| --- | --- |
| `name` | 文件名，最多 255 个字符，不能包含路径分隔符或控制字符，不能为 `.` 或 `..` |
| `file_size` | 文件的实际字节数，必须为正整数 |
| `mime_type` | 媒体类型，如 `image/png` |
| `sha256` | 文件内容的 SHA-256 摘要，64 位小写十六进制 |
| `client_request_id` | 本次操作的唯一标识，1–80 个字符，只能使用 `[A-Za-z0-9_-]` |
| `folder_id` | 可选，省略时上传到根目录 |

以下示例使用 Python 3.11+ 和 `requests`。在当前目录放入 `reference.png`，设置 `UPLOAD_REQUEST_ID`。同一次上传重试时沿用原 ID，更换文件时使用新 ID。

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

如果存储服务已接收文件，只有确认请求失败，直接重试 `complete`。如果文件已入库，申请时可能返回 `upload: null`，此时跳过表单直传，直接调用 `complete` 获取素材 ID。文件大小与声明不符时可能在直传阶段被拒绝，或在确认时返回 `material_upload_metadata_mismatch` 并释放预留容量。

如果文件尚未上传，且仅表单签名过期，可用原参数和原 `client_request_id` 重试 `initialize`。上传预留仍有效时，接口会返回新表单。若收到 `material_upload_expired`，原上传会话已失效，请换一个新的 `client_request_id`，从申请开始重传。

## 重命名与收藏

```http
PATCH /assets/{asset_id}
```

```json
{"name": "reference.png", "favorite": true}
```

至少提供一个字段。`name` 遵循上传时的命名规则，`favorite: false` 取消收藏。成功后 `data` 返回更新后的文件详情。

## 回收、恢复与永久删除

```http
POST /assets/{asset_id}/lifecycle
```

```json
{"operation": "trash", "client_request_id": "trash-fileA123-01"}
```

| `operation` | 效果 |
| --- | --- |
| `trash` | 将正常文件移入回收站。保留期内仍占用容量 |
| `restore` | 在过期前恢复到原目录。原目录如果也在回收站，请先在控制台恢复目录 |
| `delete` | 永久删除回收站中的文件，释放容量。此操作不可撤销 |

成功后 `data` 包含 `id`、`operation` 和 `count`。使用与上传相同的请求 ID 格式。每个新操作使用新 ID，重试相同操作时沿用原 ID。重复请求返回原操作的回执，查询当前状态请使用文件详情接口。

::: warning 关联的 Seedance 素材
收到 `material_volc_delete_confirmation_required` 时，请先确认移除关联的影响。确认后用新请求 ID，在 `trash` 或 `delete` 请求里加上 `"confirm_volc_delete": true`。解除最后一个关联会触发上游删除。恢复文件后需要重新同步。
:::

## 同步到 Seedance {#seedance}

先在 ZenMux 中绑定 Seedance 账户并等待素材组就绪。用素材库中的图片、视频或音频 ID 提交同步，再用**同一个素材库 ID** 查询进度。将示例中的 `fileA123` 替换为文件的实际 ID。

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

`POST /assets/{asset_id}/seedance` 的请求体只包含 `client_request_id`。重试请复用该值。`GET /assets/{asset_id}/seedance` 返回相同结构的当前状态。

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

- `status` 表示同步进度。`queued`、`submitting`、`processing` 时可稍后再查。`failed` 表示同步失败。
- `review_status` 表示审核阶段，取值包括 `not_submitted`、`in_review`、`approved`、`review_failed`、`unknown`。
- 这里的 `data.asset_id` 是 Seedance 素材 ID。只有 `status` 为 `active` 且 `review_status` 为 `approved` 时，`asset_uri` 才有值。其他情况下该字段为 `null`。

使用同一账户的**推理密钥**调用 [原生视频生成 API](/zh/api/zenmux/generate-videos-native)，将返回的 `asset_uri` 原样填入支持该素材的 Seedance 模型的 `content` 数组。例如，以下内容项将已审核的图片用作首帧。

```json
{"type": "image_url", "role": "first_frame", "image_url": {"url": "asset://seedB456"}}
```

## 常见错误

素材库返回业务错误时，查看 JSON 中的 `message`。例如，`400` 可以返回 `{"success":false,"message":"material_management_invalid_cursor","data":null}`。

| HTTP | 处理建议 |
| --- | --- |
| `400` | 检查请求字段、游标和 `client_request_id`。更换筛选条件时移除旧游标 |
| `401` / `403` | 检查 Bearer 密钥是否有效、是否属于个人账户，以及该账户是否有素材库 API 权限 |
| `404` | 确认使用当前账户的文件 ID。目录、已永久删除的文件和其他账户的文件无法通过详情接口获取 |
| `429` | 降低请求频率，逐步延长重试间隔 |

| `message` | 下一步 |
| --- | --- |
| `material_idempotency_conflict` | 请求 ID 已被另一组参数使用。重试原操作时保持参数一致，新操作使用新 ID |
| `material_volc_group_not_ready` | 在[控制台绑定 Seedance 账户](/zh/guide/studio/asset-library#seedance)，等待素材组就绪后再提交 |
| `material_volc_link_exists` | 文件已有同步关联。用原素材库文件的 ID 调用 `GET /assets/{asset_id}/seedance` 查询进度 |
