---
pageClass: api-page
requestVariants:
  - id: json
    label: application/json
    example: application/json
  - id: multipart
    label: multipart/form-data
    example: multipart/form-data
title: Structured Evaluation API (System One)
head:
  - - meta
    - name: description
      content: Evaluate text, structured data, and uploaded images, audio, or video with System One to receive Noul, Choice, Score, or Box answers.
  - - meta
    - name: keywords
      content: Zenmux, API, documentation, systemone, System One, structured evaluation, TypeSafe, Gemini Decision, multipart/form-data, image upload, audio, video, Box
---

# Structured Evaluation (System One)

::: tip Troubleshooting
Run into an error? See the [API Error Code Reference](/guide/advanced/error-codes) for a full description of error types and how to resolve them.
:::

```http
POST https://zenmux.ai/api/v1/systemone
```

The System One endpoint evaluates a piece of `state` (the content to evaluate) against a set of typed `questions` that you define, and returns one structured `answer` per question. Answers map back to questions by the keys you choose.

The semantics of `state`, `questions`, and `assets` follow the [TypeSafe System One API](https://docs.typesafe.ai/api/system-one). When calling through ZenMux, use the endpoint above, a ZenMux API key, and a ZenMux model ID.

Each question is one of four types, and you can mix them in the same request:

- **noul**: a yes/no judgment; returns the probability that the answer is yes.
- **choice**: picks one option from a set you define; returns the chosen option and the full probability distribution.
- **score**: rates along a rubric you define; returns a probability-weighted value across the levels.
- **box**: locates one target in an image and returns its bounding box coordinates (supported vision models only).

Use `application/json` for text and structured data. To upload images, audio, or video, use `multipart/form-data`, with the JSON parameters in a `request` part and each media file in a separate file part.

## Request Headers

### Authorization `string` <span style="color: #FA6062; font-weight: 400">\*</span>

Bearer Token authentication, in the form `Bearer $ZENMUX_API_KEY`.

### Content-Type `string` <span style="color: #FA6062; font-weight: 400">\*</span>

Use `application/json` for text requests and `multipart/form-data; boundary=...` for media uploads.

## Request Parameters

<ApiRequestBody v-slot="{ variant }">

<div v-show="variant === 'json'" data-request-variant="json">

Send these parameters directly in a JSON request body to evaluate text or structured data. To upload images, audio, or video, select **multipart/form-data**.

</div>

<div v-show="variant === 'multipart'" data-request-variant="multipart">

Send the complete JSON as the first part, named `request`, followed by the image, audio, or video files. Do not send `model`, `state`, or `questions` as separate form fields.

### request `string` <span style="color: #FA6062; font-weight: 400">\*</span>

The serialized JSON parameters, including `model`, `state`, `questions`, and `assets`. This must be the first form part, with its own Content-Type set to `application/json`.

</div>

<details class="request-fields" :class="{ 'is-nested': variant === 'multipart' }" :open="variant === 'json'">
<summary v-show="variant === 'multipart'">Show JSON parameters inside request</summary>

### model `string` <span style="color: #FA6062; font-weight: 400">\*</span>

The model ID to use, in the format `<provider>/<model-name>`, for example `typesafe/jev-latest` or `google/gemini-decision-2`.

### state `string, object, or array` <span style="color: #FA6062; font-weight: 400">\*</span>

The content to evaluate. It can be plain text (`string`) or structured data (`object` / `array`), such as a chat log, a business record, or the current state of your application.

<div v-show="variant === 'multipart'" data-request-variant="multipart">

For images, audio, or video, use an `assets` reference key in a string value. For example, `"state": {"clip": "<video-reference>"}` links to the uploaded file through `assets`.

</div>

### questions `object` <span style="color: #FA6062; font-weight: 400">\*</span>

A non-empty map of typed questions. You choose each key, and the returned answers come back under the same keys. The keys are not sent to the underlying model and are not used in inference.

#### questions.\<question-id\> `object` <span style="color: #FA6062; font-weight: 400">\*</span>

A typed question object. Use `type` to select the question type and `instructions` to describe the task. The requirements for `criteria` depend on the type.

##### type `string` <span style="color: #FA6062; font-weight: 400">\*</span>

The question type, one of `noul`, `choice`, `score`, or `box`.

##### instructions `string, object, or array` <span style="color: #FA6062; font-weight: 400">\*</span>

What the model should decide for this question.

<div v-show="variant === 'multipart'" data-request-variant="multipart">

For Box, name the target and the image in `instructions`, for example ``the red rectangle in `photo` ``. In a request with several images, distinguish them by field path, such as ``the person in `frames[0].photo` ``.

</div>

##### criteria `object or array` <span style="color: #666; font-weight: 400; font-size: 14px"> depends on type </span>

The evaluation criteria, whose shape depends on `type`:

- `noul` (optional): an `object` describing what a yes and a no mean via `true` / `false`.
- `choice` (required): an `object` mapping each option to its rubric description; use `null` when an option needs no extra detail.
- `score` (required): an ordered `array` describing the levels in order; include at least two levels.
- `box`: does not use `criteria`.

<div v-show="variant === 'multipart'" data-request-variant="multipart">

### assets `object` <span style="color: #666; font-weight: 400; font-size: 14px"> for media requests </span>

A map of media assets, keyed by reference string. Use a unique identifier for each file that will not collide with ordinary text (such as a UUID or `<video:clip>`). References can appear in `state`, question `instructions`, or `criteria`, as a whole string or within a longer string. Object keys are not replaced.

#### assets.\<reference\>.type `string`

The asset type: `image`, `audio`, or `video`. Defaults to `image` when omitted.

- `image`: supported by vision-capable models (such as `typesafe/jev-1.14` and `google/gemini-decision-2`).
- `audio` / `video`: supported by audio/video-capable models (such as `google/gemini-decision-2`). TypeSafe models currently accept `image` only and return `400` for `audio` or `video`.

#### assets.\<reference\>.part `string`

The file part name for this media asset. It must exactly match the form-data field used to upload the file, such as `photo-file`, `audio-file`, or `video-file`. This name and the reference key in `assets` are two different identifiers.

Every asset must be referenced in a string value in `state`, `instructions`, or `criteria`. Upload a file once and reuse its reference key wherever needed. References are matched as text, so avoid short words such as `cat` that could accidentally match other content.

> When sending multiple questions to a Google Gemini Decision model, place media references in `state` so every question shares them (or reference the same media in every question). Media referenced privately by only a subset of questions returns `400`.

</div>

</details>

<div v-show="variant === 'multipart'" data-request-variant="multipart">

### \<media-part\> `file` <span style="color: #666; font-weight: 400; font-size: 14px"> media file </span>

An image, audio, or video file, with one part per file. The field name is specified by `assets.<reference>.part`, such as `photo-file`, `audio-file`, or `video-file`. Each file part must correspond to exactly one asset. Place media parts after `request`.

- **Image parts**: PNG or JPEG; prefer a Content-Type of `image/png` or `image/jpeg`.
- **Audio / Video parts**: **Must explicitly set a real Content-Type matching `assets.<reference>.type`**. Omitting Content-Type or using `application/octet-stream` returns `400`.

With cURL `-F`, Python `requests` with `files`, or JavaScript `FormData`, let the client generate the outer Content-Type and boundary. Explicitly set the Content-Type of the `request` part itself to `application/json`.

For form-data image requests through ZenMux, you do not need to set `TypeSafe-Danger-Zone-Images: true` yourself. ZenMux adds it to the request sent to TypeSafe.

::: info Model Capabilities
- **TypeSafe (for example `typesafe/jev-1.14`)**: supports images and `box` localization (currently labeled experimental / Dreamer-ready upstream); does not support `audio` or `video`.
- **Google Gemini Decision (for example `google/gemini-decision-2`)**: supports `image`, `audio`, and `video` (including mixed modalities in one request) with `noul`, `choice`, and `score` questions; does not support `box`.
:::

### Form-data Upload Rules

- Part names must be unique, non-empty, and contain no control characters. `request` is reserved for the JSON part.
- Each file part must be referenced by exactly one asset's `part`. Missing files, unreferenced file parts, or multiple assets pointing to the same part return `400`.
- Image parts also accept `image/jpg`, `application/octet-stream`, or no Content-Type. The actual file must still be PNG or JPEG.
- Audio and video parts must declare an explicit, supported Content-Type matching `assets.<reference>.type` (for example, `type: "video"` rejects `audio/wav` or `application/octet-stream`) or the request returns `400`.
- Compressed multipart requests are currently unsupported. Do not set a compression encoding such as `Content-Encoding: gzip`; it returns `415`.

### Audio and Video Formats and Limits (Google Gemini Decision)

Applies to audio/video-capable models such as `google/gemini-decision-2`. Audio and video can be combined with images in the same multipart request.

| Item | Support / Limit |
| --- | --- |
| Supported audio Content-Types | `audio/wav`, `audio/mp3`, `audio/mpeg`, `audio/aiff`, `audio/aac`, `audio/ogg`, `audio/flac`, `audio/m4a`, `audio/opus`, `audio/webm`, `audio/l16`, `audio/alaw`, `audio/mulaw` |
| Supported video Content-Types | `video/mp4`, `video/mpeg`, `video/mpg`, `video/mov`, `video/quicktime`, `video/avi`, `video/webm`, `video/wmv`, `video/x-flv`, `video/3gpp` |
| Per-file size | The gateway streams uploads to temporary storage and passes a presigned URL to Google, subject to Google's **15 MB** per-file external URL limit; oversized files return `400` from upstream |
| Context window | 262,144 tokens across shared text, all media, and all questions (~32 tokens/sec for audio; ~100–300 tokens/sec for video by default) |
| Multi-question visibility | In multi-question requests, audio and video must be shared in `state` (or referenced by every question); private per-question references return `400` |

### Image and Request Size Limits (TypeSafe / Image-only)

The following limits come from the [TypeSafe image specification](https://docs.typesafe.ai/images#limits). ZenMux checks individual upload sizes and the full multipart request body size. TypeSafe validates image decoding, dimensions, reference expansion, and other upstream limits.

| Item | Limit |
| --- | --- |
| Image format | Still PNG or JPEG; animated PNG is unsupported |
| Each image file | Up to 16 MiB |
| Width and height | 280–1568 pixels each |
| Total pixels | 78,400–2,458,624 |
| Full request body | Up to 32 MiB, including JSON, files, multipart boundaries, and part headers; excludes outer HTTP headers |
| All distinct images after upstream processing | Up to 32 MiB combined; re-encoding may make them larger than the uploaded files |
| Expanded request | Up to 32 MiB for text, questions, structure, and images combined; every use of an image reference counts |
| Image reference keys | Up to 1,024 bytes each and 65,536 bytes combined, measured in UTF-8; cannot be empty or whitespace-only |

1 MiB = 1,048,576 bytes. Ranges include both endpoints. The upstream service does not resize images to fit these limits. Resize before uploading and rotate the pixels upright rather than relying only on EXIF orientation. If any image is rejected, the whole request fails.

When several questions use the same image, reference it once in `state` and use its field path in the questions to reduce repeated expansion and input token usage.

::: warning Current limitation
32 MiB is the request body size ceiling. Requests with large amounts of `state` text or structured data may currently fail due to memory limits even below this ceiling. Reduce the content or split the request. A successful request consisting mostly of images does not guarantee that every 32 MiB request composition will succeed.
:::

</div>

</ApiRequestBody>

## Response

Returns a JSON object containing the structured answers.

### model `string`

The model that performed the evaluation.

### answers `object`

A map of answers, keyed by the same keys used in the request `questions`, with one answer per question.

#### answers.\<question-id\> `object`

The answer object whose `type` matches its question. The `confidence` (0 to 1) for `choice` and `score` is derived from the answer's probability distribution. Box confidence describes how certain the model is about the location.

- **noul answer**
  - `type` `string` — always `noul`.
  - `noul` `number` — the yes/no answer on a scale from 0 (no) to 1 (yes).
- **choice answer**
  - `type` `string` — always `choice`.
  - `choice` `string` — the highest-probability option.
  - `probabilities` `object` — every option mapped to its probability (floats that sum to 1).
  - `confidence` `number` — how certain the model is, derived from the probabilities.
- **score answer**
  - `type` `string` — always `score`.
  - `score` `number` — the probability-weighted value across the levels; can land between levels.
  - `legend` `object` — each level number mapped back to its description.
  - `probabilities` `object` — each level (string key) mapped to its probability (floats that sum to 1).
  - `confidence` `number` — how certain the model is, derived from the probabilities.
- **box answer**
  - `type` `string` — always `box`.
  - `box` `object` — contains `top`, `bottom`, `left`, and `right`, each a normalized coordinate from 0 to 1.
  - `confidence` `number | null` — confidence in the location, from 0 to 1; `null` when the model does not provide it.

Coordinates start at the top-left corner. `top` and `bottom` are fractions of image height; `left` and `right` are fractions of image width. To convert to pixels, multiply horizontal coordinates by the width and vertical coordinates by the height.

Each Box question returns one box. **Box returns coordinates even when the target is absent; there is no dedicated "not found" result.** Ask a companion Noul question to check whether the target is present, and ignore the box when that probability is low. A returned box alone does not establish that the target exists. Tune confidence thresholds on your own images.

### usage `object`

Token usage for this request.

- `input_tokens` `integer` — the number of tokens consumed by the input.
- `output_tokens` `integer` — the number of tokens consumed by the output.

Image, audio, and video input usage is included in `input_tokens` (Google Gemini Decision models generate zero text tokens, so `output_tokens` is always `0`). Refer to the model's pricing in the [ZenMux model catalog](https://zenmux.ai/models).

## Examples

The examples cover JSON text requests, image uploads (with Box), and audio/video uploads. Prepare the corresponding local files (`photo.png`, `sample.wav`, `sample.mp4`) and set the `ZENMUX_API_KEY` environment variable. The TypeScript examples use `fetch`, `FormData`, and `Blob` in Node.js 20+; Python uses `requests`. Response values are illustrative and will vary.

::: api-request POST /api/v1/systemone

```cURL [application/json | Evaluate text with JSON]
curl https://zenmux.ai/api/v1/systemone \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -d '{
    "model": "typesafe/jev-latest",
    "state": "Help! My payouts have been failing for 3 days.",
    "questions": {
      "is_urgent": {
        "type": "noul",
        "instructions": "Does this convey urgency?"
      },
      "department": {
        "type": "choice",
        "instructions": "Which team should handle this?",
        "criteria": {
          "billing": "Payments, invoicing, refunds",
          "technical": "Bugs, outages, integrations",
          "sales": "Pricing, upgrades, new accounts"
        }
      },
      "frustration": {
        "type": "score",
        "instructions": "How frustrated is the customer?",
        "criteria": ["Calm", "Frustrated", "Very angry"]
      }
    }
  }'
```

```Python [application/json | Evaluate text with JSON]
import requests

resp = requests.post(
    "https://zenmux.ai/api/v1/systemone",
    headers={
        "Authorization": "Bearer <your_ZENMUX_API_KEY>",
        "Content-Type": "application/json",
    },
    json={
        "model": "typesafe/jev-latest",
        "state": "Help! My payouts have been failing for 3 days.",
        "questions": {
            "is_urgent": {
                "type": "noul",
                "instructions": "Does this convey urgency?",
            },
            "department": {
                "type": "choice",
                "instructions": "Which team should handle this?",
                "criteria": {
                    "billing": "Payments, invoicing, refunds",
                    "technical": "Bugs, outages, integrations",
                    "sales": "Pricing, upgrades, new accounts",
                },
            },
            "frustration": {
                "type": "score",
                "instructions": "How frustrated is the customer?",
                "criteria": ["Calm", "Frustrated", "Very angry"],
            },
        },
    },
)

print(resp.json())
```

```TypeScript [application/json | Evaluate text with JSON]
const resp = await fetch("https://zenmux.ai/api/v1/systemone", {
  method: "POST",
  headers: {
    Authorization: "Bearer <ZENMUX_API_KEY>",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "typesafe/jev-latest",
    state: "Help! My payouts have been failing for 3 days.",
    questions: {
      is_urgent: {
        type: "noul",
        instructions: "Does this convey urgency?",
      },
      department: {
        type: "choice",
        instructions: "Which team should handle this?",
        criteria: {
          billing: "Payments, invoicing, refunds",
          technical: "Bugs, outages, integrations",
          sales: "Pricing, upgrades, new accounts",
        },
      },
      frustration: {
        type: "score",
        instructions: "How frustrated is the customer?",
        criteria: ["Calm", "Frustrated", "Very angry"],
      },
    },
  }),
});

console.log(await resp.json());
```


```json [application/json | Evaluate text with JSON]
{
  "model": "typesafe/jev-latest",
  "answers": {
    "is_urgent": {
      "type": "noul",
      "noul": 0.92
    },
    "department": {
      "type": "choice",
      "choice": "technical",
      "probabilities": { "billing": 0.08, "technical": 0.85, "sales": 0.07 },
      "confidence": 0.82
    },
    "frustration": {
      "type": "score",
      "score": 1.6,
      "legend": { "0": "Calm", "1": "Frustrated", "2": "Very angry" },
      "probabilities": { "0": 0.05, "1": 0.3, "2": 0.65 },
      "confidence": 0.78
    }
  },
  "usage": { "input_tokens": 312, "output_tokens": 48 }
}
```

```cURL [multipart/form-data | Upload an image and locate a target]
curl https://zenmux.ai/api/v1/systemone \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -F 'request={
  "model": "typesafe/jev-1.14",
  "state": {
    "photo": "0b719304-319a-4f83-a84e-55a9fb3e16b8"
  },
  "assets": {
    "0b719304-319a-4f83-a84e-55a9fb3e16b8": {
      "type": "image",
      "part": "photo-file"
    }
  },
  "questions": {
    "has_red_rectangle": {
      "type": "noul",
      "instructions": "Does the image in `photo` contain a red rectangle?"
    },
    "red_rectangle_location": {
      "type": "box",
      "instructions": "the red rectangle in `photo`"
    }
  }
};type=application/json' \
  -F 'photo-file=@photo.png;type=image/png'
```

```Python [multipart/form-data | Upload an image and locate a target]
import json
import os

import requests

body = {
  "model": "typesafe/jev-1.14",
  "state": {
    "photo": "0b719304-319a-4f83-a84e-55a9fb3e16b8"
  },
  "assets": {
    "0b719304-319a-4f83-a84e-55a9fb3e16b8": {
      "type": "image",
      "part": "photo-file"
    }
  },
  "questions": {
    "has_red_rectangle": {
      "type": "noul",
      "instructions": "Does the image in `photo` contain a red rectangle?"
    },
    "red_rectangle_location": {
      "type": "box",
      "instructions": "the red rectangle in `photo`"
    }
  }
}

with open("photo.png", "rb") as image:
    resp = requests.post(
        "https://zenmux.ai/api/v1/systemone",
        headers={"Authorization": f"Bearer {os.environ['ZENMUX_API_KEY']}"},
        files=[
            ("request", (None, json.dumps(body), "application/json")),
            ("photo-file", ("photo.png", image, "image/png")),
        ],
        timeout=60,
    )

resp.raise_for_status()
print(resp.json())
```

```TypeScript [multipart/form-data | Upload an image and locate a target]
import { readFile } from "node:fs/promises";

const body = {
  "model": "typesafe/jev-1.14",
  "state": {
    "photo": "0b719304-319a-4f83-a84e-55a9fb3e16b8"
  },
  "assets": {
    "0b719304-319a-4f83-a84e-55a9fb3e16b8": {
      "type": "image",
      "part": "photo-file"
    }
  },
  "questions": {
    "has_red_rectangle": {
      "type": "noul",
      "instructions": "Does the image in `photo` contain a red rectangle?"
    },
    "red_rectangle_location": {
      "type": "box",
      "instructions": "the red rectangle in `photo`"
    }
  }
};

const form = new FormData();
form.append(
  "request",
  new Blob([JSON.stringify(body)], { type: "application/json" }),
  "request.json",
);
form.append(
  "photo-file",
  new Blob([await readFile("photo.png")], { type: "image/png" }),
  "photo.png",
);

const resp = await fetch("https://zenmux.ai/api/v1/systemone", {
  method: "POST",
  headers: { Authorization: `Bearer ${process.env.ZENMUX_API_KEY}` },
  body: form,
});

if (!resp.ok) {
  throw new Error(`HTTP ${resp.status}: ${await resp.text()}`);
}
console.log(await resp.json());
```

```json [multipart/form-data | Upload an image and locate a target]
{
  "model": "typesafe/jev-1.14",
  "answers": {
    "has_red_rectangle": {
      "type": "noul",
      "noul": 0.98
    },
    "red_rectangle_location": {
      "type": "box",
      "box": {
        "top": 0.26,
        "bottom": 0.74,
        "left": 0.22,
        "right": 0.78
      },
      "confidence": 0.94
    }
  },
  "usage": {
    "input_tokens": 1162,
    "output_tokens": 40
  }
}
```

```cURL [Audio & Video | Evaluate audio and video with Gemini Decision 2]
curl https://zenmux.ai/api/v1/systemone \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -F 'request={
  "model": "google/gemini-decision-2",
  "state": {
    "call": "<audio:call>",
    "clip": "<video:clip>"
  },
  "assets": {
    "<audio:call>": {
      "type": "audio",
      "part": "audio-file"
    },
    "<video:clip>": {
      "type": "video",
      "part": "video-file"
    }
  },
  "questions": {
    "mentions_launch": {
      "type": "noul",
      "instructions": "Is the speaker in <audio:call> talking about a product campaign launch?"
    },
    "has_fire": {
      "type": "noul",
      "instructions": "Does <video:clip> show fire or flames?"
    }
  }
};type=application/json' \
  -F 'audio-file=@sample.wav;type=audio/wav' \
  -F 'video-file=@sample.mp4;type=video/mp4'
```

```Python [Audio & Video | Evaluate audio and video with Gemini Decision 2]
import json
import os

import requests

body = {
    "model": "google/gemini-decision-2",
    "state": {
        "call": "<audio:call>",
        "clip": "<video:clip>",
    },
    "assets": {
        "<audio:call>": {"type": "audio", "part": "audio-file"},
        "<video:clip>": {"type": "video", "part": "video-file"},
    },
    "questions": {
        "mentions_launch": {
            "type": "noul",
            "instructions": "Is the speaker in <audio:call> talking about a product campaign launch?",
        },
        "has_fire": {
            "type": "noul",
            "instructions": "Does <video:clip> show fire or flames?",
        },
    },
}

with open("sample.wav", "rb") as audio, open("sample.mp4", "rb") as video:
    resp = requests.post(
        "https://zenmux.ai/api/v1/systemone",
        headers={"Authorization": f"Bearer {os.environ['ZENMUX_API_KEY']}"},
        files=[
            ("request", (None, json.dumps(body), "application/json")),
            ("audio-file", ("sample.wav", audio, "audio/wav")),
            ("video-file", ("sample.mp4", video, "video/mp4")),
        ],
        timeout=120,
    )

resp.raise_for_status()
print(resp.json())
```

```TypeScript [Audio & Video | Evaluate audio and video with Gemini Decision 2]
import { readFile } from "node:fs/promises";

const body = {
  model: "google/gemini-decision-2",
  state: {
    call: "<audio:call>",
    clip: "<video:clip>",
  },
  assets: {
    "<audio:call>": { type: "audio", part: "audio-file" },
    "<video:clip>": { type: "video", part: "video-file" },
  },
  questions: {
    mentions_launch: {
      type: "noul",
      instructions: "Is the speaker in <audio:call> talking about a product campaign launch?",
    },
    has_fire: {
      type: "noul",
      instructions: "Does <video:clip> show fire or flames?",
    },
  },
};

const form = new FormData();
form.append(
  "request",
  new Blob([JSON.stringify(body)], { type: "application/json" }),
  "request.json",
);
form.append(
  "audio-file",
  new Blob([await readFile("sample.wav")], { type: "audio/wav" }),
  "sample.wav",
);
form.append(
  "video-file",
  new Blob([await readFile("sample.mp4")], { type: "video/mp4" }),
  "sample.mp4",
);

const resp = await fetch("https://zenmux.ai/api/v1/systemone", {
  method: "POST",
  headers: { Authorization: `Bearer ${process.env.ZENMUX_API_KEY}` },
  body: form,
});

if (!resp.ok) {
  throw new Error(`HTTP ${resp.status}: ${await resp.text()}`);
}
console.log(await resp.json());
```

```json [Audio & Video | Evaluate audio and video with Gemini Decision 2]
{
  "model": "google/gemini-decision-2",
  "answers": {
    "mentions_launch": {
      "type": "noul",
      "noul": 0.9,
      "confidence": 0.9
    },
    "has_fire": {
      "type": "noul",
      "noul": 0.99,
      "confidence": 0.99
    }
  },
  "usage": {
    "input_tokens": 3748,
    "output_tokens": 0
  }
}
```

:::
