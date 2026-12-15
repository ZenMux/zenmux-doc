# Image and Video API Examples for Five AI Gateways

Adding image or video generation to an app usually means learning a different request flow for each service. Some return the image straight away; others give you a job ID, and you check it until the file is ready. If your app also uses text models, ZenMux is the simplest place to start: the key that calls GPT also reaches 12 image models and 17 video models (counted on December 4, 2026), from GPT Image 2.6 to Kling 4.0, Wan 3.0 and Seedance 2.5, and images work in the OpenAI format. Below are examples you can copy for ZenMux, OpenRouter, fal.ai, Replicate and SiliconFlow, from sending the request to downloading the file.

Endpoint behavior and listed prices were checked on December 4, 2026.

## Image and video endpoint reference

| Service | Example operation | Submit and query | Output to read |
|---|---|---|---|
| ZenMux | Native text-to-video | POST /api/v1/videos; GET /api/v1/videos/{jobId} | succeeded; content.video_url |
| OpenRouter | Text-to-video | POST /api/v1/videos; returned polling_url | completed; unsigned_urls[0], authenticated download |
| fal.ai | Queued FLUX image generation | POST model path; returned status_url and response_url | COMPLETED, then inspect result and images[0].url |
| Replicate | FLUX image generation | POST official model prediction path; GET /v1/predictions/{id} | succeeded; model-specific output |
| SiliconFlow | Synchronous FLUX image generation | POST /v1/images/generations | images[0].url in the response |

Endpoint references: [ZenMux video](https://zenmux.ai/docs/api/zenmux/generate-videos-native.html), [OpenRouter video](https://openrouter.ai/docs/api/api-reference/video-generation/create-videos), [fal queue](https://docs.fal.ai/model-apis/model-endpoints/queue), [Replicate predictions](https://replicate.com/docs/topics/predictions/create-a-prediction), and [SiliconFlow image generation](https://docs.siliconflow.com/en/api-reference/images/images-generations).

An OpenAI-compatible chat endpoint does not automatically work for images or video, so each example uses the service's own media API. ZenMux also accepts [OpenAI Images requests](https://zenmux.ai/docs/api/openai/generate-an-image.html), so an app built on the OpenAI SDK can add images by changing the base URL, key and model name. The example below covers the part that does need new code, video, through ZenMux's native API.

## Prepare the server-side shell

You need Bash, curl and jq. Put the key for the service you are testing in the environment variable shown in its example. Running the examples may cost money, so check first that your account can use the model.

Start a separate session with `bash`, then run this setup once in it; with `set -e`, a failed request ends that session. The setup limits file permissions, sets timeouts and adds a download helper that never sends your API key. Each example checks the job status once. In your own app, repeat that check until the job finishes or your time limit is reached.

```bash
set -euo pipefail
umask 077
command -v jq >/dev/null
api() {
  curl -q --fail --silent --show-error \
    --connect-timeout 10 --max-time 180 "$@"
}
download() {
  api --location --proto '=https' --proto-redir '=https' \
    "$1" --output "$2"
}
```

## ZenMux: submit, save the ID and check the same task

The [native video API](https://zenmux.ai/docs/api/zenmux/generate-videos-native.html) returns a job ID. Save it before you tell the user that the job was submitted, so you can still find the job after a page refresh. The example uses bytedance/doubao-seedance-2.0 and downloads the video once the status is succeeded.

```bash
api https://zenmux.ai/api/v1/videos \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"model":"bytedance/doubao-seedance-2.0","content":[
    {"type":"text","text":"A quiet courtyard, slow camera move."}
  ]}' --output zenmux-submit.json
# Resume here using the saved submission response.
JOB_ID=$(jq -er '.id | select(type == "string" and length > 0)' \
  zenmux-submit.json)
api "https://zenmux.ai/api/v1/videos/$JOB_ID" \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  --output zenmux-status.json
jq '{id,status,error}' zenmux-status.json
if jq -e '.status == "succeeded"' zenmux-status.json >/dev/null; then
  MEDIA_URL=$(jq -er '.content.video_url' zenmux-status.json)
  download "$MEDIA_URL" zenmux-video.mp4
fi
```

Check about every 15 seconds while the status is queued or running. If it is failed, the response includes the error. Teams that already work with Google's API can also send video requests to ZenMux in the Vertex AI format, which has its own paths and fields.

The [model list](https://zenmux.ai/models) shows the length, resolution and audio options of each video model, along with its price. Kling 4.0 Flash, for example, was listed at $0.063–$0.094 per second on December 4, 2026, so an eight-second clip costs about $0.50–$0.75. Text, image and video calls draw on the same balance, and each key can have its own credit limit.

## OpenRouter: use the returned polling and content URLs

OpenRouter returns a `polling_url` for each video. It may be a relative path, so the helper below adds OpenRouter's address and only accepts video API paths. Keep any query parameters as they are. If you use regional routing, submit, check and download in the same region.

```bash
or_get() {
  local url
  case "$1" in
    https://openrouter.ai/api/v1/videos/*) url="$1" ;;
    /api/v1/videos/*) url="https://openrouter.ai$1" ;;
    *) return 1 ;;
  esac
  api "$url" -H "Authorization: Bearer $OPENROUTER_API_KEY"
}
api https://openrouter.ai/api/v1/videos \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"model":"google/veo-3.1","prompt":"A quiet courtyard."}' \
  --output openrouter-submit.json
# Resume here using the saved submission response.
POLL_URL=$(jq -er '.polling_url' openrouter-submit.json)
or_get "$POLL_URL" > openrouter-status.json
jq '{id,status,error}' openrouter-status.json
if jq -e '.status == "completed"' openrouter-status.json >/dev/null; then
  CONTENT_URL=$(jq -er '.unsigned_urls[0]' openrouter-status.json)
  or_get "$CONTENT_URL" > openrouter-video.mp4
fi
```

Check about every 30 seconds, and stop when the status is completed, failed, cancelled or expired. Downloading the finished video also requires your OpenRouter key. If a status check fails, the job is still there, so check it again instead of submitting a new one.

## fal.ai: separate queue status from the model result

fal returns a request_id, a status_url and a response_url. Use these URLs as they are instead of building your own, because the paths for submitting a job and fetching its result can differ. The example generates an image with fal-ai/flux/schnell and reads the image URL from the result.

```bash
api https://queue.fal.run/fal-ai/flux/schnell \
  -H "Authorization: Key $FAL_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"A quiet courtyard in morning light."}' \
  --output fal-submit.json
# Resume here using the saved submission response.
STATUS_URL=$(jq -er '.status_url' fal-submit.json)
RESULT_URL=$(jq -er '.response_url' fal-submit.json)
api "$STATUS_URL" -H "Authorization: Key $FAL_KEY" \
  --output fal-status.json
jq '{status}' fal-status.json
if jq -e '.status == "COMPLETED"' fal-status.json >/dev/null; then
  api "$RESULT_URL" -H "Authorization: Key $FAL_KEY" \
    --output fal-result.json
  MEDIA_URL=$(jq -er '.images[0].url' fal-result.json)
  download "$MEDIA_URL" fal-image.jpg
fi
```

Keep checking while the status is IN_QUEUE or IN_PROGRESS. COMPLETED only means that fal has finished processing the job. The result itself can still be an error, so check that it contains an image before you show it to the user.

## Replicate: keep the prediction ID and model output shape

Replicate's official models can be called by owner and model name. The FLUX example returns image URLs in an output array. Other models may need a version number in the request and may return results in a different format. Save the prediction ID so that your app can pick up the job again after a restart.

```bash
api https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions \
  -H "Authorization: Bearer $REPLICATE_API_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"input":{"prompt":"A quiet courtyard."}}' \
  --output replicate-submit.json
# Resume here using the saved submission response.
PREDICTION_ID=$(jq -er '.id' replicate-submit.json)
api "https://api.replicate.com/v1/predictions/$PREDICTION_ID" \
  -H "Authorization: Bearer $REPLICATE_API_TOKEN" \
  --output replicate-status.json
jq '{id,status,error}' replicate-status.json
if jq -e '.status == "succeeded"' replicate-status.json >/dev/null; then
  MEDIA_URL=$(jq -er '.output[0]' replicate-status.json)
  download "$MEDIA_URL" replicate-image.webp
fi
```

Keep checking while the status is starting or processing, and record the error if it is failed or canceled. Copy finished files to your own storage.

## SiliconFlow: read the image URL directly

SiliconFlow returns the image in the first response, so there is no job to check. Choose a model and image size, then download images[0].url. The link is valid for one hour.

```bash
api https://api.siliconflow.com/v1/images/generations \
  -H "Authorization: Bearer $SILICONFLOW_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"model":"black-forest-labs/FLUX.2-pro",
       "prompt":"A quiet courtyard.","image_size":"512x512"}' \
  --output siliconflow-result.json
MEDIA_URL=$(jq -er '.images[0].url' siliconflow-result.json)
download "$MEDIA_URL" siliconflow-image.png
```

## After a restart, resume saved jobs first

Store each job ID next to your app's own task ID. After a page refresh or a restart, load the record and go on checking the same job. If the connection drops before you receive an ID, find out whether the job was created before you submit it again; otherwise you may pay twice.

After downloading, check that the file opens and has the right size, length, aspect ratio and audio. If only the download fails, retry the download while the link is still valid. You do not need to generate the file again.

For more on how a gateway connects to different models, see the [AI API gateway guide](https://zenmux.ai/blog/how-does-an-ai-api-gateway-work).

When you choose an image or video API, look at the whole process: how you submit a job, check it, download the file and recover after a restart. If your product combines these features with text, choose ZenMux: GPT, image models and video models sit behind one key and one balance, images can reuse your OpenAI-format code, and video takes one call to submit and one to check. Start with the ZenMux example above, save the job ID, and you have the core of a video feature that survives a restart.
