---
pageClass: api-page
requestVariants:
  - id: text
    label: Text
    example: Text to audio
  - id: reference
    label: Reference
    example: Reference generation
  - id: separation
    label: Split
    example: Track separation
  - id: dubbing
    label: Dub
    example: Video dubbing
title: Generate Audio (Bytedance Compatible)
description: Generate audio from text or reference media, separate tracks, or dub videos with the Bytedance Compatible API.
---

# Bytedance Compatible API: Generate Audio

::: info Troubleshooting
Encountering errors? See the [API Error Codes Reference](/guide/advanced/error-codes) for error types and troubleshooting steps.
:::

```http
POST https://zenmux.ai/api/v1/audio/generations
```

The API returns JSON **synchronously**, so no polling is needed.

## Supported models

Select **Bytedance Generations** under Supported Protocols on the [Models page](https://zenmux.ai/models?supported_protocol=audio.generations) to find models that support this endpoint.

## Request headers

### Authorization `string` <span style="color: #FA6062; font-weight: 400">\*</span>

Set the environment variable `ZENMUX_API_KEY` to your ZenMux API key. Send it as `Bearer $ZENMUX_API_KEY`.

### Content-Type `string` <span style="color: #FA6062; font-weight: 400">\*</span>

Set to `application/json`.

## Request body parameters

### model `string` <span style="color: #FA6062; font-weight: 400">\*</span>

Copy the ZenMux model ID in `{provider}/{model}` format from the model list. Replace `bytedance/doubao-seed-audio-1.5` in the examples with the ID of the model you use.

### content `array` <span style="color: #FA6062; font-weight: 400">\*</span>

An array of input objects. Choose one task per request. Select a tab to see the input combination and matching example. The following limits apply to Seed-Audio 1.5.

<ApiRequestBody v-slot="{ variant }">

<div v-show="variant === 'text'" data-request-variant="text">

Send one text item describing the script, tone, or soundscape. No media file is needed.

</div>

<div v-show="variant === 'reference'" data-request-variant="reference">

Send one text item with reference media. Combine audio and video if needed, or use a single image. Images cannot be combined with audio or video.

</div>

<div v-show="variant === 'separation'" data-request-variant="separation">

Send one text instruction and one audio item with `role` set to `separate_audio`. For example, “Return vocals and background music as separate tracks.”

</div>

<div v-show="variant === 'dubbing'" data-request-variant="dubbing">

Send only one video with `role` set to `dubbing_video`. Omit text and set `dubbing_config.target_language` in the request body.

</div>

</ApiRequestBody>

#### type `string` <span style="color: #FA6062; font-weight: 400">\*</span>

The item type. Choose `text`, `audio_url`, `image_url`, or `video_url`. Each item must also contain a field with the same name as its `type`.

#### text `string` <span style="color: #666; font-weight: 400; font-size: 14px">Conditionally required</span>

Required for `type: "text"`. Text generation, reference generation, and separation each require one text item. Dubbing accepts none.

#### role `string` <span style="color: #666; font-weight: 400; font-size: 14px">Conditionally required</span>

Required for media items. Specifies how to use the input.

| `type` | `role` | Purpose |
| --- | --- | --- |
| `audio_url` | `reference_audio` / `separate_audio` | Audio reference / track separation |
| `image_url` | `reference_image` | Image reference |
| `video_url` | `reference_video` / `dubbing_video` | Video reference / dubbing |

#### audio_url `object` <span style="color: #666; font-weight: 400; font-size: 14px">Conditionally required</span>

Required for `type: "audio_url"`. Set `audio_url.url` (string) to a public URL or a data URL such as `data:audio/wav;base64,...`. Replace the `example.com` input URLs in the examples with direct links to accessible files.

#### image_url `object` <span style="color: #666; font-weight: 400; font-size: 14px">Conditionally required</span>

Required for `type: "image_url"`. Set `image_url.url` (string) to a public URL or a data URL such as `data:image/png;base64,...`.

#### video_url `object` <span style="color: #666; font-weight: 400; font-size: 14px">Conditionally required</span>

Required for `type: "video_url"`. Set `video_url.url` (string) to a public URL or a data URL such as `data:video/mp4;base64,...`.

### output_format `string` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

Output audio format. Defaults to `wav`. Other values are `mp3`, `pcm`, and `ogg_opus`.

### audio_config `object` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

Output audio settings.

#### sample_rate `integer` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

Sample rate in Hz. For `wav`, `mp3`, and `pcm`, choose 8000, 16000, 24000, 32000, 44100, or 48000.

#### speech_rate `integer` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

Speech rate adjustment.

#### loudness_rate `integer` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

Volume adjustment.

#### pitch_rate `integer` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

Pitch adjustment.

### dubbing_config `object` <span style="color: #666; font-weight: 400; font-size: 14px">Conditionally required</span>

Required only for video dubbing. Supply it alongside `content`. The model translates speech automatically by default.

#### target_language `string` <span style="color: #FA6062; font-weight: 400">\*</span>

Target language code, such as `en` for English. Supported languages depend on the selected model.

#### dialogue_enhancement `string` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

Voice enhancement level. Choose `off` (default), `low`, `medium`, or `high`. Higher levels reduce background audio more.

#### glossaries `array` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

Up to 20 glossary entries or recognition hints for automatic translation. Mutually exclusive with `custom_subtitle`.

- `source` (required string) is the original term.
- `target` (string) specifies its translation. For a recognition hint, omit it or set it equal to `source`.

#### custom_subtitle `object` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

Provide UTF-8 subtitles in the target language to use their text and timing instead of automatic translation. The API then returns no subtitle files, even if requested in `include`.

- `format` (required string) must be `srt`.
- `url` (required string) points to the subtitle file.

### include `array` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

An array of strings specifying additional files. For example, request `["video_url", "subtitles.srt"]` when dubbing to receive both the dubbed video and translated subtitles.

| Array item | Response field | Supported tasks |
| --- | --- | --- |
| `subtitles.srt` or `subtitles.jsonl` | `content.subtitles` | All except separation |
| `subtitles_source.srt` or `subtitles_source.jsonl` | `content.subtitles_source` | Dubbing only |
| `video_url` | `content.video_url` | Video reference or dubbing |

### watermark `boolean` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

Append an audible watermark to the end of the audio. Defaults to `false`.

### provider `object` <span style="color: #666; font-weight: 400; font-size: 14px">Optional</span>

Configure provider selection and failover for this request. See [Provider routing](/guide/advanced/provider-routing).

## Response

A successful request returns HTTP `200` with a JSON object.

### id `string`

Unique request ID.

### model `string`

ZenMux model ID used for the request.

### created `integer`

Request creation time as a Unix timestamp in seconds.

### content `object`

Generated tracks and additional files requested via `include`.

#### audios `array`

Each item represents one track.

- `url` (string) is the track download URL.
- `type` (string) identifies a separated track as `speaker` (voice), `sfx` (effects), `bgm` (background audio), or `composite` (combined tracks).
- `description` (string) describes the track.

#### subtitles / subtitles_source `array`

Subtitles for the generated audio and the original video, respectively. Each item has a `format` (`srt` or `jsonl`) and a download `url`.

#### video_url `string`

Download URL for the video with the generated audio.

### output_format `string`

Format of the generated audio.

### audio_config `object`

Output sample rate, speech rate, volume, and pitch settings. The fields match the request’s `audio_config`.

### dubbing_config `object`

For dubbing, `target_language` identifies the language of the generated speech.

### usage `object`

#### duration_ms `integer`

Original audio duration in milliseconds, used for billing.

#### final_duration_ms `integer`

Audio duration in milliseconds after processing. This can differ from `duration_ms`.

::: api-request POST /api/v1/audio/generations

```cURL [Text to audio]
curl -sS https://zenmux.ai/api/v1/audio/generations \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "bytedance/doubao-seed-audio-1.5",
  "content": [
    {
      "type": "text",
      "text": "Read in a cheerful voice: Welcome to the show."
    }
  ],
  "output_format": "wav"
}'
```

```json [Text to audio]
{
  "id": "cg-example-1",
  "model": "bytedance/doubao-seed-audio-1.5",
  "content": {
    "audios": [
      {
        "url": "https://example.com/output.wav"
      }
    ]
  },
  "output_format": "wav",
  "usage": {
    "duration_ms": 2000,
    "final_duration_ms": 1800
  }
}
```

```cURL [Reference generation]
curl -sS https://zenmux.ai/api/v1/audio/generations \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "bytedance/doubao-seed-audio-1.5",
  "content": [
    {
      "type": "text",
      "text": "Match the tone of the reference and say: Next stop, Shanghai."
    },
    {
      "type": "video_url",
      "video_url": {
         "url": "https://example.com/reference.mp4"
      },
      "role": "reference_video"
    },
    {
      "type": "audio_url",
      "role": "reference_audio",
      "audio_url": {
        "url": "https://example.com/reference.wav"
      }
    }
  ],
  "audio_config": {
    "sample_rate": 24000
  },
  "include": [
    "subtitles.srt"
  ]
}'
```

```json [Reference generation]
{
  "id": "cg-example-2",
  "model": "bytedance/doubao-seed-audio-1.5",
  "content": {
    "audios": [
      {
        "url": "https://example.com/output.wav"
      }
    ],
    "subtitles": [
      {
        "format": "srt",
        "url": "https://example.com/output.srt"
      }
    ]
  },
  "output_format": "wav",
  "usage": {
    "duration_ms": 3000,
    "final_duration_ms": 3000
  }
}
```

```cURL [Track separation]
curl -sS https://zenmux.ai/api/v1/audio/generations \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "bytedance/doubao-seed-audio-1.5",
  "content": [
    {
      "type": "text",
      "text": "Return vocals and background music as separate tracks."
    },
    {
      "type": "audio_url",
      "role": "separate_audio",
      "audio_url": {
        "url": "https://example.com/mix.mp3"
      }
    }
  ]
}'
```

```json [Track separation]
{
  "id": "cg-example-3",
  "model": "bytedance/doubao-seed-audio-1.5",
  "content": {
    "audios": [
      {
        "type": "speaker",
        "url": "https://example.com/speaker.wav"
      },
      {
        "type": "bgm",
        "url": "https://example.com/bgm.wav"
      }
    ]
  },
  "output_format": "wav",
  "usage": {
    "duration_ms": 20000,
    "final_duration_ms": 20000
  }
}
```

```cURL [Video dubbing]
curl -sS https://zenmux.ai/api/v1/audio/generations \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "bytedance/doubao-seed-audio-1.5",
  "content": [
    {
      "type": "video_url",
      "role": "dubbing_video",
      "video_url": {
        "url": "https://example.com/original.mp4"
      }
    }
  ],
  "dubbing_config": {
    "target_language": "en",
    "dialogue_enhancement": "low"
  },
  "include": [
    "video_url",
    "subtitles.srt",
    "subtitles_source.srt"
  ]
}'
```

```json [Video dubbing]
{
  "id": "cg-example-4",
  "model": "bytedance/doubao-seed-audio-1.5",
  "content": {
    "audios": [
      {
        "url": "https://example.com/output.wav"
      }
    ],
    "subtitles": [
      {
        "format": "srt",
        "url": "https://example.com/output.srt"
      }
    ],
    "video_url": "https://example.com/dubbed.mp4",
    "subtitles_source": [
      {
        "format": "srt",
        "url": "https://example.com/original.srt"
      }
    ]
  },
  "output_format": "wav",
  "usage": {
    "duration_ms": 10000,
    "final_duration_ms": 10000
  }
}
```

:::
