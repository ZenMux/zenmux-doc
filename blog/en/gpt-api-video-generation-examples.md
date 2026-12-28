# Async Video Generation API Examples in Python and Node.js (2026)

The ZenMux key your app uses for GPT can also start a Seedance 2.0 video job on Pay As You Go. Both the Python and Node.js clients save the job reference to `job.json` as soon as ZenMux returns it. If Python stops during generation, Node.js can read that file, check progress and download the clip without resubmitting the prompt.

*Updated December 16, 2026. The terminal output below comes from local tests with simulated API responses.*

## Quick start

Save the two scripts below as `video.py` and `video.mjs` in the same directory, then open a terminal there. Use Python 3.10 or later for `video.py` and Node.js 22 or later for `video.mjs`. Both scripts use standard libraries. Set `ZENMUX_API_KEY` to your ZenMux API key in the shell that runs the commands.

<details>
<summary><code>video.py</code></summary>

```python
#!/usr/bin/env python3
"""ZenMux video client. Python >=3.10, standard library. Run in a private directory."""
import base64
import http.client
import json
import os
import re
import socket
import ssl
import sys
import tempfile
import time
from pathlib import Path
from urllib.parse import urlsplit

MODEL = "bytedance/doubao-seedance-2.0"
NATIVE = "https://zenmux.ai/api/v1/videos"
VERTEX = ("https://zenmux.ai/api/vertex-ai/v1/publishers/"
          "bytedance/models/doubao-seedance-2.0:")
JOB, CLIP = Path("job.json"), Path("clip.mp4")
POLL, RUN, TIMEOUT = 15, 900, 60
DELAYS = (15, 30, 60)
RETRY = {429, 500, 502, 503, 504}
CHECK = "Check submission before starting again"
LIMIT = 256 * 1024 * 1024  # Per HTTP response, including JSON with inline video.


class Stop(Exception):
    pass


def valid(mode, ref):
    if not isinstance(ref, str) or not ref.strip() or re.search(r"[\s<>]", ref):
        return False
    if mode == "native":
        return bool(re.fullmatch(r"[A-Za-z0-9_-][A-Za-z0-9._~-]*", ref))
    return mode == "vertex" and "/operations/" in ref and not ref.endswith("/")


def save(path, data):
    # Publish a complete file. Never overwrite an existing video.
    fd, tmp = tempfile.mkstemp(dir=".")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        if path == JOB:
            os.replace(tmp, path)
        else:
            os.link(tmp, path)
    finally:
        Path(tmp).unlink(missing_ok=True)


def request(url, payload, key, timeout):
    u = urlsplit(url)
    if u.scheme != "https" or not u.hostname or u.username is not None:
        raise Stop("Expected an HTTPS video URL")
    if key and u.netloc != "zenmux.ai":
        raise Stop("Unexpected API host")
    headers = {"Accept-Encoding": "identity"}
    if key:
        headers["Authorization"] = "Bearer " + key
    body = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        body = json.dumps(payload).encode()
    client = http.client.HTTPSConnection(u.hostname, u.port, timeout=timeout)
    try:
        path = (u.path or "/") + ("?" + u.query if u.query else "")
        client.request("POST" if body else "GET", path, body, headers)
        r = client.getresponse()
        if r.status != 200 and not (key and 200 <= r.status < 300):
            return r.status, b""
        expected = r.length
        if expected is not None and expected > LIMIT:
            raise Stop("HTTP response exceeds 256 MiB")
        data = r.read(LIMIT + 1)
        if len(data) > LIMIT:
            raise Stop("HTTP response exceeds 256 MiB")
        if expected is not None and len(data) != expected:
            raise ConnectionError("Incomplete response")
        return r.status, data
    finally:
        client.close()


def run(args):
    deadline = time.monotonic() + RUN

    def pause(seconds):
        if time.monotonic() + seconds >= deadline:
            raise Stop("Local time limit reached")
        time.sleep(seconds)

    def call(url, payload=None, *, create=False, media=False):
        for i in range(4):
            left = deadline - time.monotonic()
            if left <= 0:
                raise Stop("Local time limit reached")
            try:
                status, raw = request(url, payload, None if media else key,
                                      min(TIMEOUT, left))
            except ssl.SSLCertVerificationError:
                raise Stop("TLS certificate verification failed") from None
            except (TimeoutError, ConnectionError, socket.gaierror,
                    http.client.IncompleteRead, ssl.SSLEOFError):
                reason = "Connection interrupted or timed out"
            else:
                if (media and status == 200) or (not media and 200 <= status < 300):
                    if media:
                        return raw
                    result = json.loads(raw)
                    if not isinstance(result, dict):
                        raise Stop("Invalid JSON response")
                    return result
                reason = f"HTTP {status}"
                if status not in RETRY:
                    raise Stop(reason)
            if create or i == len(DELAYS):
                raise Stop(reason)
            print(f"{reason}. Retry in {DELAYS[i]}s", file=sys.stderr)
            pause(DELAYS[i])

    if os.path.lexists(CLIP):
        raise Stop("clip.mp4 exists")
    saved = os.path.lexists(JOB)
    if saved:
        try:
            state = json.loads(JOB.read_text(encoding="utf-8"))
        except (ValueError, OSError):
            raise Stop(CHECK) from None
        if not isinstance(state, dict) or not valid(state.get("mode"), state.get("ref")):
            raise Stop(CHECK)
        if args:
            raise Stop("Saved job found. Resume without arguments")
        mode, ref = state["mode"], state["ref"]
    elif len(args) == 2 and args[0] in ("native", "vertex") and args[1].strip():
        mode, prompt = args
    else:
        raise Stop('New job: video.py native|vertex "prompt". Resume: video.py')
    key = os.getenv("ZENMUX_API_KEY", "")
    if not key or re.search(r"[^\x21-\x7e]", key):
        raise Stop("Set ZENMUX_API_KEY to a valid key")
    if not saved:
        with JOB.open("x", encoding="utf-8") as f:
            f.write("{}\n")
            f.flush()
            os.fsync(f.fileno())
        if mode == "native":
            payload = {"model": MODEL, "duration": 5,
                       "content": [{"type": "text", "text": prompt}]}
            ref = call(NATIVE, payload, create=True).get("id")
        else:
            payload = {"instances": [{"prompt": prompt}],
                       "parameters": {"durationSeconds": 5}}
            ref = call(VERTEX + "predictLongRunning", payload, create=True).get("name")
        if not valid(mode, ref):
            raise Stop(CHECK)
        save(JOB, json.dumps({"mode": mode, "ref": ref}).encode())
    while True:
        if mode == "native":
            res = call(NATIVE + "/" + ref)
            status = res.get("status")
            if status == "failed":
                error = res.get("error") or {}
                raise Stop("Generation failed: " + str(error.get("code", "unknown")))
            if status not in ("queued", "running", "succeeded"):
                raise Stop("Unexpected native status")
            print(status, flush=True)
            if status == "succeeded":
                url = (res.get("content") or {}).get("video_url")
                if not url:
                    raise Stop("No video")
                data = call(url, media=True)
                break
        else:
            res = call(VERTEX + "fetchPredictOperation", {"operationName": ref})
            if "error" in res:
                raise Stop("Vertex error: " + str(res["error"].get("code", "unknown")))
            if res.get("done") is True:
                result = res.get("response") or {}
                videos = result.get("videos")
                if not isinstance(videos, list) or not videos:
                    reasons = result.get("raiMediaFilteredReasons")
                    raise Stop("No video" + (": " + str(reasons) if reasons else ""))
                video = videos[0]
                if video.get("bytesBase64Encoded"):
                    data = base64.b64decode(video["bytesBase64Encoded"], validate=True)
                elif video.get("gcsUri"):
                    data = call(video["gcsUri"], media=True)
                else:
                    raise Stop("No video")
                break
            if "done" in res and res["done"] is not False:
                raise Stop("Unexpected Vertex status")
            print("pending", flush=True)
        pause(POLL)
    if len(data) < 12 or data[4:8] != b"ftyp":
        raise Stop("Missing MP4 header")
    save(CLIP, data)
    print("clip.mp4")


if __name__ == "__main__":
    try:
        run(sys.argv[1:])
    except Stop as err:
        sys.exit(str(err))
    except (OSError, ValueError, TypeError, AttributeError, http.client.HTTPException) as err:
        sys.exit(f"{type(err).__name__}: check the response and local files")
```

</details>

<details>
<summary><code>video.mjs</code></summary>

```javascript
#!/usr/bin/env node
// ZenMux video client. Node.js >=22. Run in a private directory.
import fs from 'node:fs'
import https from 'node:https'
import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'

const MODEL = 'bytedance/doubao-seedance-2.0'
const NATIVE = 'https://zenmux.ai/api/v1/videos'
const VERTEX = 'https://zenmux.ai/api/vertex-ai/v1/publishers/bytedance/models/doubao-seedance-2.0:'
const JOB = 'job.json', CLIP = 'clip.mp4'
const POLL = 15, RUN = 900, TIMEOUT = 60
const DELAYS = [15, 30, 60]
const RETRY = new Set([429, 500, 502, 503, 504])
const CHECK = 'Check submission before starting again'
const LIMIT = 256 * 1024 * 1024
const transient = new Set(['ABORT_ERR', 'EAI_AGAIN', 'ENOTFOUND', 'ETIMEDOUT',
  'ECONNRESET', 'ECONNREFUSED', 'EPIPE', 'ERR_STREAM_PREMATURE_CLOSE'])

class Stop extends Error {}

function valid(mode, ref) {
  if (typeof ref !== 'string' || !ref || /[\s<>]/.test(ref)) return false
  if (mode === 'native') return /^[A-Za-z0-9_-][A-Za-z0-9._~-]*$/.test(ref)
  return mode === 'vertex' && ref.includes('/operations/') && !ref.endsWith('/')
}

function exists(file) {
  return fs.lstatSync(file, { throwIfNoEntry: false }) !== undefined
}

function save(file, data) {
  const tmp = '.' + randomUUID()
  fs.writeFileSync(tmp, data, { flag: 'wx', mode: 0o600, flush: true })
  try {
    if (file === JOB) fs.renameSync(tmp, file)
    else fs.linkSync(tmp, file) // Never replace an existing video.
  } finally {
    fs.rmSync(tmp, { force: true })
  }
}

function request(url, payload, key, timeout) {
  const target = new URL(url)
  if (target.protocol !== 'https:' || target.username || target.password)
    throw new Stop('Expected an HTTPS video URL')
  if (key && target.host !== 'zenmux.ai') throw new Stop('Unexpected API host')
  const headers = { 'Accept-Encoding': 'identity' }
  if (key) headers.Authorization = 'Bearer ' + key
  const body = payload ? JSON.stringify(payload) : undefined
  if (body) {
    headers['Content-Type'] = 'application/json'
    headers['Content-Length'] = Buffer.byteLength(body)
  }
  const signal = AbortSignal.timeout(Math.max(1, Math.floor(timeout)))
  return new Promise((resolve, reject) => {
    const req = https.request(target, {
      method: body ? 'POST' : 'GET', headers, signal, agent: false
    }, res => {
      const status = res.statusCode
      res.on('error', reject)
      if (status !== 200 && !(key && status >= 200 && status < 300)) {
        resolve({ status })
        res.destroy()
        return
      }
      let size = 0
      const chunks = []
      res.on('data', chunk => {
        size += chunk.length
        if (size > LIMIT) {
          reject(new Stop('HTTP response exceeds 256 MiB'))
          res.destroy()
        } else chunks.push(chunk)
      })
      res.on('end', () => resolve({ status, raw: Buffer.concat(chunks) }))
    })
    req.on('error', reject)
    req.end(body)
  })
}

async function run(args) {
  const deadline = performance.now() + RUN * 1000
  async function pause(seconds) {
    if (performance.now() + seconds * 1000 >= deadline)
      throw new Stop('Local time limit reached')
    await sleep(seconds * 1000)
  }

  async function call(url, payload, { create = false, media = false } = {}) {
    for (let i = 0; i < 4; i++) {
      const left = deadline - performance.now()
      if (left <= 0) throw new Stop('Local time limit reached')
      let reason
      try {
        const { status, raw } = await request(url, payload, media ? null : key,
          Math.min(TIMEOUT * 1000, left))
        if (raw) {
          if (media) return raw
          const result = JSON.parse(raw.toString('utf8'))
          if (!result || typeof result !== 'object' || Array.isArray(result))
            throw new Stop('Invalid JSON response')
          return result
        }
        reason = 'HTTP ' + status
        if (!RETRY.has(status)) throw new Stop(reason)
      } catch (err) {
        if (!transient.has(err.code)) throw err
        reason = 'Connection interrupted or timed out'
      }
      if (create || i === DELAYS.length) throw new Stop(reason)
      console.error(reason + '. Retry in ' + DELAYS[i] + 's')
      await pause(DELAYS[i])
    }
  }

  if (exists(CLIP)) throw new Stop('clip.mp4 exists')
  const saved = exists(JOB)
  let mode, ref, prompt
  if (saved) {
    let state
    try { state = JSON.parse(fs.readFileSync(JOB, 'utf8')) }
    catch { throw new Stop(CHECK) }
    if (!valid(state?.mode, state?.ref)) throw new Stop(CHECK)
    if (args.length) throw new Stop('Saved job found. Resume without arguments')
    mode = state.mode
    ref = state.ref
  } else if (args.length === 2 && ['native', 'vertex'].includes(args[0]) && args[1].trim()) {
    mode = args[0]
    prompt = args[1]
  } else throw new Stop('New job: video.mjs native|vertex "prompt". Resume: video.mjs')

  const key = process.env.ZENMUX_API_KEY
  if (!key || /[^\x21-\x7e]/.test(key)) throw new Stop('Set ZENMUX_API_KEY to a valid key')
  if (!saved) {
    fs.writeFileSync(JOB, '{}\n', { flag: 'wx', mode: 0o600, flush: true })
    if (mode === 'native') {
      const payload = { model: MODEL, duration: 5, content: [{ type: 'text', text: prompt }] }
      ref = (await call(NATIVE, payload, { create: true })).id
    } else {
      const payload = { instances: [{ prompt }], parameters: { durationSeconds: 5 } }
      ref = (await call(VERTEX + 'predictLongRunning', payload, { create: true })).name
    }
    if (!valid(mode, ref)) throw new Stop(CHECK)
    save(JOB, JSON.stringify({ mode, ref }))
  }

  let data
  while (true) {
    if (mode === 'native') {
      const res = await call(NATIVE + '/' + ref)
      if (res.status === 'failed') throw new Stop('Generation failed: ' + (res.error?.code ?? 'unknown'))
      if (!['queued', 'running', 'succeeded'].includes(res.status))
        throw new Stop('Unexpected native status')
      console.log(res.status)
      if (res.status === 'succeeded') {
        if (!res.content?.video_url) throw new Stop('No video')
        data = await call(res.content.video_url, undefined, { media: true })
        break
      }
    } else {
      const res = await call(VERTEX + 'fetchPredictOperation', { operationName: ref })
      if ('error' in res) throw new Stop('Vertex error: ' + (res.error?.code ?? 'unknown'))
      if (res.done === true) {
        const videos = res.response?.videos
        if (!Array.isArray(videos) || !videos.length) {
          const reasons = res.response?.raiMediaFilteredReasons
          throw new Stop('No video' + (reasons?.length ? ': ' + JSON.stringify(reasons) : ''))
        }
        const video = videos[0]
        if (video.bytesBase64Encoded) {
          const b64 = video.bytesBase64Encoded
          if (typeof b64 !== 'string' || b64.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64))
            throw new Stop('Invalid Base64')
          data = Buffer.from(b64, 'base64')
        } else if (video.gcsUri) data = await call(video.gcsUri, undefined, { media: true })
        else throw new Stop('No video')
        break
      }
      if ('done' in res && res.done !== false) throw new Stop('Unexpected Vertex status')
      console.log('pending')
    }
    await pause(POLL)
  }
  if (data.length < 12 || !data.subarray(4, 8).equals(Buffer.from('ftyp')))
    throw new Stop('Missing MP4 header')
  save(CLIP, data)
  console.log(CLIP)
}

run(process.argv.slice(2)).catch(err => {
  console.error(err instanceof Stop ? err.message : err.name + ': check the response and local files')
  process.exitCode = 1
})
```

</details>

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
