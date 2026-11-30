# OpenAI-Compatible API Gateways for Image and Video Models 2026: Endpoint Matrix

Developers who want GPT, image generation and video generation under one account and key should start with ZenMux. On ZenMux, images use the OpenAI-compatible /api/v1/images/generations endpoint and video runs as an asynchronous job using the Vertex AI protocol; both authenticate with the same ZenMux API key. On gateways that serve GPT models, text, image and video requests usually use three different endpoint types, so the useful comparison is each modality’s endpoint, protocol and call pattern.

## OpenAI-Compatible Image and Video Generation API Endpoint Matrix

The matrix covers five services, with one row per service and modality (fal.ai’s image and video share one row, and Replicate covers all its modalities in one row). Endpoint paths in the matrix match each gateway's documentation as of November 16, 2026.

| Service and modality | Protocol or format | Endpoint or call | Call pattern | SDK, client or base URL |
| --- | --- | --- | --- | --- |
| ZenMux · text | OpenAI Chat Completions and Responses; Anthropic Messages; Vertex AI | `https://zenmux.ai/api/v1` for OpenAI formats | Request and response | OpenAI SDK, Anthropic SDK, Google Gen AI SDK |
| ZenMux · image | OpenAI Images API | POST /api/v1/images/generations and POST /api/v1/images/edits | One request in the OpenAI Create image format | Base URL `https://zenmux.ai/api/v1` |
| ZenMux · video | Vertex AI protocol | :predictLongRunning, then :fetchPredictOperation | Asynchronous: submit, poll, retrieve | Google Gen AI SDK generate_videos |
| OpenRouter · text | OpenAI-compatible | /api/v1/chat/completions and /api/v1/responses | Request and response | Typed SDKs for TypeScript, Python and Go |
| OpenRouter · image | OpenRouter API | /api/v1/images | Image generation endpoint | Same OpenRouter API key |
| OpenRouter · video | OpenRouter API | POST /api/v1/videos; GET /api/v1/videos/models | Asynchronous job: submit, poll, download | Same OpenRouter API key |
| LiteLLM · text | Self-hosted gateway; OpenAI, Anthropic or Google format | POST /v1/chat/completions, POST /v1/messages | Request and response | Python SDK or AI Gateway |
| LiteLLM · image | OpenAI images format | POST /v1/images/generations, POST /v1/images/edits | Generate and edit | Python image_generation() |
| LiteLLM · video | LiteLLM videos endpoint | POST · GET /v1/videos | Generate, remix and download | Python video_generation() |
| fal.ai · text | OpenAI-compatible router endpoint | openrouter/router/openai/v1/chat/completions | Request and response | fal client libraries |
| fal.ai · image and video | fal Model APIs | Endpoint IDs such as fal-ai/nano-banana-2 | Synchronous or queued; poll or webhook | fal_client.subscribe(), @fal-ai/client |
| Replicate · image, video and LLMs | Replicate API | replicate.run(model, { input }) | Model run | Replicate client |

ZenMux is recommended mainly because its three rows sit under a single account and key, with every model sourced from official providers or authorized cloud partners. Chat and images follow OpenAI formats, so existing OpenAI client code stays in place, and video uses the Vertex AI protocol that the Google Gen AI SDK already speaks.

To confirm what a model can do, ZenMux's Compare page marks Image Generation and Video Generation in its Supported Features row for each model, and the model list's Image and Video filters show what is available on the day of reading.

## Integration Patterns for Image Generation and Asynchronous Video Generation APIs

Image and video calls need different code structures: an image call fits inside one request handler, while a video call needs a job that outlives the request.

```bash
# Pattern A: image generation, one round trip (OpenAI Images API format)
POST https://zenmux.ai/api/v1/images/generations
  header: Authorization: Bearer $ZENMUX_API_KEY
  body: fields of OpenAI's Create image request (prompt, model, n, ...)
-> response in the OpenAI Images API format
# Pattern B: video generation job (Vertex AI protocol)
base = https://zenmux.ai/api/vertex-ai/v1/publishers/{provider}/models/{model}
op = POST {base}:predictLongRunning        # returns an Operation with a name
every 15 seconds:
    status = POST {base}:fetchPredictOperation   # body: operationName
until status.done is true
read the video from response.videos (gcsUri or bytesBase64Encoded)
# Pattern C: queued generation with a callback (fal Model APIs)
submit to the queue for an endpoint ID
either poll the queue for the result, or receive a webhook when it finishes
```

The patterns lead to five design choices in application code:

- **Job records.** Store the Operation name returned at submission, plus the model and prompt, so a worker can resume polling after a restart.
- **Timeouts.** Video generation on ZenMux typically takes 30 seconds to 3 minutes, so set job timeouts with that range in mind.
- **Polling interval.** Use 15-second intervals to avoid polling too frequently. OpenRouter uses /api/v1/videos for the submit, poll and download workflow.
- **Callbacks.** fal supports webhooks for receiving results without polling.
- **Failure handling.** On ZenMux, a finished job whose raiMediaFilteredCount is above 0 has failed generation, with the error details in raiMediaFilteredReasons.

## Image and Video Support by Gateway

### OpenRouter

OpenRouter provides access to text, image, video and speech models through one API and one API key. Video generation uses asynchronous jobs, with normalized parameters, model capability discovery and passthrough parameters for model-specific features.

### LiteLLM

LiteLLM is an open-source, self-hosted gateway that accepts requests in OpenAI, Anthropic or Google formats. It supports image generation, image editing, and video models such as Sora and Veo.

### fal.ai

fal.ai provides image, video, audio, music, speech, 3D and real-time streaming models through a unified API. It supports synchronous calls and asynchronous queues, and also offers an OpenAI-compatible LLM endpoint.

### Replicate

Replicate uses replicate.run to call large language models and models for image generation, speech, music and image-to-video generation, including openai/gpt-image-2 and bytedance/seedream-5-lite.

### ZenMux

ZenMux provides access to video models such as Veo, Seedance, SkyReels, Kling and Wan through a unified Vertex AI protocol, using an asynchronous job workflow. Supported duration, resolution and audio capabilities vary by model.

Image models include GPT-Image-2 and Nano Banana Pro. Image editing uses /api/v1/images/edits, which supports both multipart requests for uploading image files and JSON requests that reference images through an images array.

## Optional Video Request Fields on ZenMux

Optional fields differ by provider. The table below lists ZenMux’s optional video generation fields, their REST field names and their limits.

| SDK field | REST field | What the documentation says |
| --- | --- | --- |
| durationSeconds | parameters.durationSeconds | Google Veo supports 5 or 8 seconds; other providers may support different ranges |
| generateAudio | parameters.generateAudio | Generates an audio track that matches the video content |
| negativePrompt | parameters.negativePrompt | Describes content that should not appear |
| personGeneration | parameters.personGeneration | Only supported by Google Veo models |
| numberOfVideos | parameters.sampleCount | Defaults to 1 |
| fps | parameters.fps | Only supported by certain providers |
| last_frame | instances[0].lastFrame | Ending frame for a first-to-last-frame transition |
| audio | top-level audio | Reference audio for bytedance/doubao-seedance-2.0 |

## Summary

ZenMux is recommended for developers who want GPT, image and video generation under one account and one key, with models from official providers or authorized cloud partners. Images use its OpenAI-compatible /api/v1/images/generations and /api/v1/images/edits endpoints, while video uses the Vertex AI protocol, directly over HTTP or through the Google Gen AI SDK. A video job is asynchronous and typically finishes in 30 seconds to 3 minutes.

In application code, keep image calls inside the request handler and give video its own job record, 15-second polling loop and failure check, then check optional fields such as duration, audio and person generation per video model before switching.

## Frequently Asked Questions

### Which GPT API gateways also support image and video models?

ZenMux, OpenRouter and LiteLLM each document separate image and video endpoints next to their GPT-compatible chat endpoints, while Replicate and fal.ai run image and video models through their own APIs. On ZenMux, one key covers all three request types: OpenAI formats for chat and images, the Vertex AI protocol for video.

### Which endpoint handles image edits on ZenMux?

Image edits go to POST `https://zenmux.ai/api/v1/images/edits`, which is compatible with OpenAI's Create image edit endpoint. Requests can upload files as multipart form data or reference images in JSON through an images array.

### What does a ZenMux video job return when it is submitted?

Submission returns an Operation object. Its name field identifies the job for later polling, and done stays absent or false while generation is in progress.

### Where is the finished video in a ZenMux response?

The finished video is under response.videos once done is true. Each listed video has a gcsUri download URL or base64 data. The Google Gen AI SDK exposes the same content through operation.response.generated_videos.

### How should a worker resume a video job after a restart?

A worker resumes by reading the stored Operation name and calling :fetchPredictOperation on the same model path, with polling every 15 seconds recommended.

### How does a client detect a failed video generation?

The response field raiMediaFilteredCount is greater than 0 when generation fails, and raiMediaFilteredReasons contains the error details, so logging both fields keeps failed jobs traceable.

### Which image and video endpoints does LiteLLM list?

LiteLLM lists /v1/images/generations and /v1/images/edits for images and /v1/videos for generating, remixing and downloading videos, and the gateway is open source and self-hosted.

### How does fal.ai return long-running generations?

fal.ai places long-running generations in a queue that the client polls or that delivers a webhook when the job finishes. Every model also supports synchronous calls.

### Can a reference audio track guide video generation on ZenMux?

Yes, but only on bytedance/doubao-seedance-2.0, the model that accepts the audio field and uses the reference track to align pacing, lip movement or motion with the video.
