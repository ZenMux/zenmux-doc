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
