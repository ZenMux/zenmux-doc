# Async Video Generation API Examples in Python and Node.js (2026)

The ZenMux key your app uses for GPT can also start a Seedance 2.0 video job on Pay As You Go. Both the Python and Node.js clients save the job reference to `job.json` as soon as ZenMux returns it. If Python stops during generation, Node.js can read that file, check progress and download the clip without resubmitting the prompt.

*Updated December 16, 2026. The terminal output below comes from local tests with simulated API responses.*

[Video clients and sample requests](../../examples/blog/gpt-api-video-generation-examples/)

## Quick start

Open a terminal in the directory containing [video.py](../../examples/blog/gpt-api-video-generation-examples/video.py) and [video.mjs](../../examples/blog/gpt-api-video-generation-examples/video.mjs). Use Python 3.10 or later for `video.py` and Node.js 22 or later for `video.mjs`. Both scripts use standard libraries. Set `ZENMUX_API_KEY` to your ZenMux API key in the shell that runs the commands.

Run one of the following Bash commands from that directory. Each command starts a separate, billable five-second video job. The two directories keep each job’s files together.

### Python with the native video API

```bash
mkdir -m 700 sailboat && (
  cd sailboat &&
  python3 ../video.py native "A paper sailboat passes under a stone bridge."
)
```

### Node.js with the Vertex AI interface

```bash
mkdir -m 700 bridge && (
  cd bridge &&
  node ../video.mjs vertex "A paper sailboat passes under a stone bridge."
)
```

Both scripts accept native and vertex. They call [Seedance 2.0](https://zenmux.ai/bytedance/doubao-seedance-2.0) using the model ID bytedance/doubao-seedance-2.0. To try Vertex in Python, change native to vertex and replace sailboat with a new directory name in both places.

### Terminal output from local tests

In the Python test, the simulated native API returned running on the first lookup and succeeded on the second. The script printed the filename after it saved the test clip.

```text
running
succeeded
clip.mp4
```

In the Node.js test, the simulated Vertex API returned false for done on the first poll. The script printed pending, then decoded the video in the next response.

```text
pending
clip.mp4
```

A live job can finish before the first poll or stay in progress for several polls. The scripts print `clip.mp4` after the file is in place.

## Async video generation API workflow

ZenMux’s [native video API](https://zenmux.ai/docs/api/zenmux/generate-videos-native.html) returns a job ID. Its [Vertex AI interface](https://zenmux.ai/docs/api/vertexai/generate-videos.html) returns a full operation name. Both clients follow the same four steps:

1. Submit the prompt and duration once.
2. Save the interface as mode and the returned identifier as ref in `job.json`.
3. Look up the job immediately. If it’s still running or queued, wait 15 seconds before checking again.
4. Save the first video from the final response as `clip.mp4`.

The two interfaces use different HTTP methods and JSON fields at each step:

| Step | ZenMux native video API | Vertex AI interface on ZenMux |
|---|---|---|
| Submit | POST /api/v1/videos | POST to :predictLongRunning |
| Save as ref | id | Full value of name |
| Poll | GET /api/v1/videos/{jobId} | POST to :fetchPredictOperation |
| Wait | queued or running | done is absent or false and no error is present |
| Retrieve | succeeded with content.video_url | done is true and response.videos contains a video |
| Stop on failure | failed with error.code if available | Top-level error or an empty result when done is true |

Other services use different interfaces for asynchronous jobs, including OpenRouter’s /api/v1/videos, the fal queue and Replicate predictions.

### Native request body

The script sends the model ID and duration in the request body. Each item in content specifies an input type and its value.

```json
{
  "model": "bytedance/doubao-seedance-2.0",
  "duration": 5,
  "content": [{
    "type": "text",
    "text": "A paper sailboat passes under a stone bridge."
  }]
}
```

HTTP 200 confirms that the lookup succeeded. The status field tells you whether the video is ready. If the value is failed, the script stops and prints the error code when available.

### Vertex request body

The Vertex URL identifies the publisher and model. The request body contains the prompt in instances and the duration in parameters.durationSeconds.

```json
{
  "instances": [{
    "prompt": "A paper sailboat passes under a stone bridge."
  }],
  "parameters": {"durationSeconds": 5}
}
```

The Python client passes the entire name back as operationName, including the path before the final slash:

```python
res = call(VERTEX + "fetchPredictOperation", {"operationName": ref})
```

Both operations use POST. A second fetchPredictOperation checks the same job, while a second predictLongRunning can start another billable generation. The scripts retry a lookup after a temporary error but submit the prompt once.

## Video downloads in Python and Node.js

The native API returns a download URL in content.video_url. For Vertex, both clients read the first entry in response.videos. The field containing the video determines how the script saves it:

- Inline video. When bytesBase64Encoded contains the video, the script decodes it locally and skips the download request.
- HTTPS URL. The script downloads content.video_url or an HTTPS gcsUri without forwarding the ZenMux API key to the media host.
- Cloud Storage URI. A gs:// address requires a storage client with access to the object. Both scripts stop on unsupported URL schemes and HTTP redirects.

If Vertex finishes with an empty video list, the scripts print No video and include any reasons in response.raiMediaFilteredReasons. A top-level error ends polling immediately.

Each client buffers the response in memory and caps it at 256 MiB, including any Base64 data. It checks for ftyp at byte offset 4 before saving the file. A truncated MP4 can still pass this check, so play the saved clip through to the end.

For larger downloads, stream the video to a temporary file and verify playback before renaming it.

## Resuming a video job after a timeout

Run either script without arguments in the directory that contains `job.json`. The script reads mode and ref from the file. If you pass a new prompt alongside a saved job, the script stops before contacting ZenMux.

If Python stopped while polling the native job, return to the directory containing both scripts and resume in Node.js.

```bash
(cd sailboat && node ../video.mjs)
```

To pick up the Vertex operation that Node.js started, run the Python client in the bridge directory:

```bash
(cd bridge && python3 ../video.py)
```

Give each job its own directory and run one client there at a time. If the worker runs in a temporary container, mount persistent storage at the job directory before submitting.

### Polling intervals and retry limits

The scripts wait 15 seconds between polls while a job is in progress. Temporary errors during a lookup or download trigger a separate retry schedule. Both clients use the following settings:

| Event | What each script does |
|---|---|
| New submission | Send once, even if the response never arrives. |
| Job still in progress | Wait 15 seconds before the next poll. |
| Lookup or download returns 429, 500, 502, 503 or 504 | Wait 15, 30 and 60 seconds before successive retries. Each request gets at most four attempts, including the first. |
| Connection reset or timeout during a lookup or download | Use the same retry schedule. |
| Local run reaches 15 minutes | Start no further requests. Keep job.json for the next run. |

Each lookup has its own retry limit. A running response completes one lookup, so the next poll gets up to four attempts. Four consecutive HTTP 503 responses during the same lookup stop the script.

Each attempt gets the shorter of 60 seconds and the time left in the run. In Node.js, the timeout includes reading the response body. Python sets a socket timeout, so a download that keeps receiving data can outlast the 15-minute window.

### A missing submission response

Before sending the prompt, the client creates `job.json` with an empty object, {}. Once the client receives the job ID or operation name, it replaces that file with a complete record. If the response gets lost, the empty object blocks automatic resubmission.

If [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) was enabled at submission, search [ZenMux Request Logs](https://zenmux.ai/docs/guide/observability/logs.html) by time and model. Look for the native id or Vertex name in the saved response, if available. The request ID identifies the API call. To resume polling, use the video job ID or the full operation name.

### Recovering job.json

If `job.json` is empty or damaged, restore both fields from a trusted copy or the original submission response. For a native job, replace the placeholder below with the returned ID:

```json
{"mode": "native", "ref": "<returned job ID>"}
```

For Vertex, set mode to vertex and copy the full name into ref. If the reference is missing from both records, check the original submission before starting another paid generation in a new directory.

## Restart tests

You can reproduce the missing-response case offline. This Bash command creates a temporary directory with a reserved `job.json` and runs the Python client with a dummy key:

```bash
(
  script="$PWD/video.py"
  dir=$(mktemp -d) || exit 1
  cd "$dir" || exit 1
  printf '{}\n' > job.json
  ZENMUX_API_KEY=offline python3 "$script"
)
```

The client exited with status 1 before opening a network connection. Running `video.mjs` against the same file produced the same message:

```text
Check submission before starting again
```

In a second local test, Python stopped after printing running. Node.js read `job.json`, sent a GET for the saved job and downloaded the test clip. In the reverse test, Python called fetchPredictOperation with the name saved by Node.js. Each test recorded one submission.

To repeat the handoff with a live job, stop the first client after it saves ref and before it writes `clip.mp4`. Run the other client without arguments in the same directory.

## Summary

If the client times out while waiting for a video, check `job.json` first. With mode and ref saved, either script can keep polling the original job and download the video when it’s ready. You can switch from Python to Node.js and keep the same ZenMux key. If the file still contains {}, check whether the first submission went through before starting another paid generation.

## FAQ

### Can I change the prompt on an existing job?

No. Both scripts use the prompt from the original submission. To generate a different version, run a new command in a fresh directory.

### Does closing the terminal cancel generation?

No. Neither script sends a cancellation request when it exits. You can check the job later from the same directory.

### Why does the native lookup return HTTP 404?

ZenMux returns 404 when the job ID is unknown or has expired. Compare ref in `job.json` with the id from the submission response.

### Can I retry a failed download?

Yes, if the result is still available. Run either script without arguments to look up the job and fetch the video again. If a damaged `clip.mp4` already exists, move it aside first.

### Why does the script stop with “clip.mp4 exists”?

The script found a file with that name and stopped before making an API call. Move or rename the existing file if you want another copy.

### Can I save multiple videos from one Vertex operation?

Yes, with a small change to the download code. The scripts currently save the first video. Loop over response.videos and give each entry a distinct filename to save them all.
