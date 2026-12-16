---
pageClass: api-page
requestVariants:
  - id: text
    label: 文本
    example: 1. 文生音频
  - id: reference
    label: 参考
    example: 2. 参考生成
  - id: separation
    label: 分轨
    example: 3. 音频分轨
  - id: dubbing
    label: 翻配
    example: 4. 视频翻配
title: 音频生成（Bytedance 兼容）
description: 使用 Bytedance 兼容 API 从文本或参考素材生成音频、分离音轨或翻配视频。
---

# Bytedance 兼容 API：音频生成

::: info 错误排查
调用过程中遇到错误？请参阅 [API 错误码参考](/zh/guide/advanced/error-codes) 获取完整的错误类型说明与排查方案。
:::

```http
POST https://zenmux.ai/api/v1/audio/generations
```

接口**同步**返回 JSON，无需轮询。

## 支持的模型

在[模型列表](https://zenmux.ai/models?supported_protocol=audio.generations)的「支持的协议」中选择 **Bytedance Generations**，即可查看支持此接口的模型。

## 请求头

### Authorization `string` <span style="color: #FA6062; font-weight: 400">\*</span>

使用 ZenMux API 密钥进行 Bearer 鉴权。将密钥保存为环境变量 `ZENMUX_API_KEY`，请求头格式为 `Bearer $ZENMUX_API_KEY`。

### Content-Type `string` <span style="color: #FA6062; font-weight: 400">\*</span>

请求体为 JSON，固定使用 `application/json`。

## 请求体参数

### model `string` <span style="color: #FA6062; font-weight: 400">\*</span>

从模型列表复制 ZenMux 模型 ID，格式为 `{provider}/{model}`。请将示例中的 `bytedance/doubao-seed-audio-1.5` 替换为实际使用的模型 ID。

### content `array` <span style="color: #FA6062; font-weight: 400">\*</span>

输入内容数组。每个元素是一个对象，每次请求只能选择一种任务。切换下方标签可查看对应的输入组合和示例。以下限制适用于 Seed-Audio 1.5。

<ApiRequestBody v-slot="{ variant }">

<div v-show="variant === 'text'" data-request-variant="text">

只传一条文本，描述要生成的台词、语气或环境音。无需提供媒体文件。

</div>

<div v-show="variant === 'reference'" data-request-variant="reference">

传入一条文本和参考素材。可同时参考音频和视频，也可单独参考一张图片。图片不能与音频或视频混用。

</div>

<div v-show="variant === 'separation'" data-request-variant="separation">

传入一条分轨指令和一段音频，将音频的 `role` 设为 `separate_audio`。例如，“将人声和背景音乐分别输出”。

</div>

<div v-show="variant === 'dubbing'" data-request-variant="dubbing">

只传一段视频，设置 `role` 为 `dubbing_video`，省略文本。在请求体顶层设置 `dubbing_config.target_language`。

</div>

</ApiRequestBody>

#### type `string` <span style="color: #FA6062; font-weight: 400">\*</span>

内容项类型。可选值为 `text`、`audio_url`、`image_url` 和 `video_url`。每个元素都要提供与 `type` 同名的字段。

#### text `string` <span style="color: #666; font-weight: 400; font-size: 14px">条件必填</span>

当 `type` 为 `text` 时必填。文生音频、参考生成和音频分轨各需一条文本，视频翻配不支持文本。

#### role `string` <span style="color: #666; font-weight: 400; font-size: 14px">条件必填</span>

媒体项必填，用于指定素材的用途。

| `type` | `role` | 用途 |
| --- | --- | --- |
| `audio_url` | `reference_audio` / `separate_audio` | 参考音频 / 待分轨音频 |
| `image_url` | `reference_image` | 参考图片 |
| `video_url` | `reference_video` / `dubbing_video` | 参考视频 / 待翻配视频 |

#### audio_url `object` <span style="color: #666; font-weight: 400; font-size: 14px">条件必填</span>

当 `type` 为 `audio_url` 时必填。`audio_url.url`（`string`）可传公网链接或 Data URL，例如 `data:audio/wav;base64,...`。请将示例中的 `example.com` 输入地址换成可直接访问的文件链接。

#### image_url `object` <span style="color: #666; font-weight: 400; font-size: 14px">条件必填</span>

当 `type` 为 `image_url` 时必填。`image_url.url`（`string`）可传公网链接或 Data URL，例如 `data:image/png;base64,...`。

#### video_url `object` <span style="color: #666; font-weight: 400; font-size: 14px">条件必填</span>

当 `type` 为 `video_url` 时必填。`video_url.url`（`string`）可传公网链接或 Data URL，例如 `data:video/mp4;base64,...`。

### output_format `string` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

输出音频格式。默认值为 `wav`，也支持 `mp3`、`pcm` 和 `ogg_opus`。

### audio_config `object` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

输出音频配置。

#### sample_rate `integer` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

采样率，单位为 Hz。`wav`、`mp3` 和 `pcm` 支持 8000、16000、24000、32000、44100 和 48000。

#### speech_rate `integer` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

语速调整值。

#### loudness_rate `integer` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

音量调整值。

#### pitch_rate `integer` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

音调调整值。

### dubbing_config `object` <span style="color: #666; font-weight: 400; font-size: 14px">条件必填</span>

仅视频翻配时必填。与 `content` 同级，默认自动翻译视频中的语音。

#### target_language `string` <span style="color: #FA6062; font-weight: 400">\*</span>

翻配目标语言代码，例如 `en` 表示英语。支持的语言取决于所选模型。

#### dialogue_enhancement `string` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

人声增强等级。可选值为 `off`（默认）、`low`、`medium` 和 `high`。等级越高，背景音压低得越多。

#### glossaries `array` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

自动翻译时使用的术语或热词列表，最多 20 项，与 `custom_subtitle` 互斥。

- `source`（`string`，必填）为原文术语。
- `target`（`string`）指定译法。仅需提高识别准确率时可省略，或设为与 `source` 相同的值。

#### custom_subtitle `object` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

提供目标语言的 UTF-8 字幕后，模型按字幕文本和时间轴配音，跳过自动翻译。此时即使设置了 `include`，也不会返回字幕文件。

- `format`（`string`，必填）固定为 `srt`。
- `url`（`string`，必填）为字幕文件地址。

### include `array` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

字符串数组，指定需要额外返回的文件。例如，翻配时传入 `["video_url", "subtitles.srt"]` 可同时获取合成视频和译文字幕。

| 数组元素 | 返回字段 | 适用任务 |
| --- | --- | --- |
| `subtitles.srt` 或 `subtitles.jsonl` | `content.subtitles` | 除分轨外的任务 |
| `subtitles_source.srt` 或 `subtitles_source.jsonl` | `content.subtitles_source` | 视频翻配 |
| `video_url` | `content.video_url` | 参考视频生成、视频翻配 |

### watermark `boolean` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

是否在音频末尾添加声音标识。默认值为 `false`。

### provider `object` <span style="color: #666; font-weight: 400; font-size: 14px">可选</span>

设置本次请求的供应商选择和故障转移策略。详见[供应商路由](/zh/guide/advanced/provider-routing)。

## 响应参数

请求成功时返回 HTTP `200` 和 JSON 对象。

### id `string`

本次请求的唯一标识。

### model `string`

实际使用的 ZenMux 模型 ID。

### created `integer`

请求创建时间，Unix 时间戳，单位为秒。

### content `object`

生成的音轨及通过 `include` 请求的附加文件。

#### audios `array`

每个元素对应一条音轨。

- `url`（`string`）为音轨下载地址。
- `type`（`string`）标识分轨类型，包括人声 `speaker`、音效 `sfx`、背景音 `bgm` 和复合轨 `composite`。
- `description`（`string`）描述音轨内容。

#### subtitles / subtitles_source `array`

分别为生成音频的字幕和原视频的源语言字幕。每项包含 `format`（`srt` 或 `jsonl`）和下载地址 `url`。

#### video_url `string`

带有生成音频的视频下载地址。

### output_format `string`

实际输出的音频格式。

### audio_config `object`

返回的采样率、语速、音量和音调设置，字段与请求中的 `audio_config` 一致。

### dubbing_config `object`

翻配结果中的 `target_language` 表示配音使用的目标语言。

### usage `object`

#### duration_ms `integer`

模型原始输出时长，单位为毫秒，用于计算音频费用。

#### final_duration_ms `integer`

后处理后的音频时长，单位为毫秒，可能与 `duration_ms` 不同。

::: api-request POST /api/v1/audio/generations

```cURL [1. 文生音频]
curl -sS https://zenmux.ai/api/v1/audio/generations \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "bytedance/doubao-seed-audio-1.5",
  "content": [
    {
      "type": "text",
      "text": "用轻快的语气朗读：欢迎来到今天的节目。"
    }
  ],
  "output_format": "wav"
}'
```

```json [1. 文生音频]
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

```cURL [2. 参考生成]
curl -sS https://zenmux.ai/api/v1/audio/generations \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "bytedance/doubao-seed-audio-1.5",
  "content": [
    {
      "type": "text",
      "text": "参考音频中的语气朗读：下一站，上海。"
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

```json [2. 参考生成]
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

```cURL [3. 音频分轨]
curl -sS https://zenmux.ai/api/v1/audio/generations \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "bytedance/doubao-seed-audio-1.5",
  "content": [
    {
      "type": "text",
      "text": "将人声和背景音乐分别输出。"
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

```json [3. 音频分轨]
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

```cURL [4. 视频翻配]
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

```json [4. 视频翻配]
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
