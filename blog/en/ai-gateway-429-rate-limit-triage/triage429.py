#!/usr/bin/env python3
"""Inspect one saved HTTP 429 response locally. Python 3.8+, no dependencies.

Usage: python3 triage429.py zenmux response.headers response.json
Exit 0: a 429 was parsed, including undetermined cases.
Exit 2: invalid arguments, unreadable files, missing status or final non-429.
"""
import argparse
import json
import re
from pathlib import Path

ENDPOINTS = ("zenmux", "openai", "anthropic", "cloudflare", "other")
STATUS = re.compile(r"^HTTP/\d+(?:\.\d+)?[ \t]+([1-5]\d\d)(?:[ \t]|$)")
FIELDS = {
    "retry-after", "x-zenmux-requestid", "x-request-id", "request-id", "cf-ray"
}
for metric in ("requests", "tokens", "project-tokens", "project-requests"):
    for part in ("limit", "remaining", "reset"):
        FIELDS.add("x-ratelimit-{}-{}".format(part, metric))
for metric in ("requests", "tokens", "input-tokens", "output-tokens"):
    for part in ("limit", "remaining", "reset"):
        FIELDS.add("anthropic-ratelimit-{}-{}".format(metric, part))


def final_headers(path):
    """Read the last HTTP response, ignoring proxy handshakes and redirects."""
    status, headers, active = None, {}, False
    for line in path.read_bytes().decode("iso-8859-1").split("\n"):
        line = line.rstrip("\r")
        if line.startswith("HTTP/"):
            match = STATUS.match(line)
            if not match:
                raise ValueError("Malformed HTTP status line.")
            status, headers, active = int(match[1]), {}, True
        elif not line:
            active = False
        elif active:
            name, colon, value = line.partition(":")
            name = name.lower()
            if colon and name in FIELDS:
                headers[name] = value.strip()
    if status is None:
        raise ValueError("Missing HTTP status line in the header file.")
    if status != 429:
        raise ValueError("Final status was {}, expected 429.".format(status))
    return status, headers


def obj(value):
    return value if isinstance(value, dict) else {}


def token(value):
    """Ignore free text, nested objects and unexpected values."""
    if type(value) is int:
        return str(value)
    if isinstance(value, str) and re.fullmatch(r"[a-zA-Z0-9_.-]{1,96}", value):
        return value
    return None


def error_fields(endpoint, raw):
    try:
        body = obj(json.loads(raw.decode("utf-8-sig")))
    except (ValueError, RecursionError):
        body = {}
    err = obj(body.get("error"))
    kind = token(err.get("type"))
    code = token(err.get("code"))
    detail = token(obj(err.get("details")).get("error_code"))
    if endpoint == "cloudflare":
        # Cloudflare responses may wrap codes in an errors array.
        codes = [code, token(body.get("code"))]
        if isinstance(body.get("errors"), list):
            codes.extend(token(obj(item).get("code")) for item in body["errors"])
        code = "2018" if "2018" in codes else next((c for c in codes if c), None)
    return kind, code, detail


def classify(endpoint, kind, code, detail):
    if endpoint == "zenmux":
        return "undetermined", "Check enabled key limits and trace the request ID."
    if endpoint == "cloudflare" and code == "2018":
        return "gateway", "Reduce Unified Billing traffic across this account."
    if endpoint == "openai":
        if code == "api_key_spend_limit_exceeded":
            return "key", "Check this API key's monthly spend limit before retrying."
        for scope in ("organization", "project"):
            if code == scope + "_spend_limit_exceeded":
                return "provider", "Check the {} spend limit before retrying.".format(scope)
        if code == "slow_down":
            return "provider", "Reduce the request rate and ramp up gradually."
        if code == "rate_limit_exceeded":
            return "provider", "Check the rate counters and honor Retry-After if present."
        if code == "insufficient_quota" or kind == "insufficient_quota":
            return "provider", "Check billing and available quota before retrying."
    if endpoint == "anthropic":
        if detail == "enforced_spend_limit_reached":
            return "provider", "Pause until spending access resumes."
        if detail == "ramp_limit_exceeded":
            return "provider", "Reduce the request rate and ramp up gradually."
        if kind == "rate_limit_error":
            return "provider", "Check spend and rate limits before retrying."
    return "undetermined", "Check the destination and request logs before retrying."


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("endpoint", choices=ENDPOINTS)
    parser.add_argument("headers", type=Path)
    parser.add_argument("body", type=Path)
    args = parser.parse_args()
    try:
        status, headers = final_headers(args.headers)
        kind, code, detail = error_fields(args.endpoint, args.body.read_bytes())
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
    layer, action = classify(args.endpoint, kind, code, detail)
    print(json.dumps({
        "status": status, "layer": layer, "action": action,
        "type": kind, "code": code, "detail": detail, "headers": headers
    }, indent=2))


if __name__ == "__main__":
    main()
