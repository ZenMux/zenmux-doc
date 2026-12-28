#!/usr/bin/env python3
"""Check a sample Claude Code gateway profile or launch it from the current project."""
import argparse
import getpass
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import warnings

PORTKEY = "https://api.portkey.ai"
ENDPOINTS = {
    "https://zenmux.ai/api/anthropic",
    "https://openrouter.ai/api",
    "http://127.0.0.1:4000",
    PORTKEY,
    "http://localhost:8080/anthropic",
    "https://ai-gateway.vercel.sh/claude-code",
    "http://127.0.0.1:3456",
}
ALIASES = {s: "ANTHROPIC_DEFAULT_" + s.upper() + "_MODEL"
           for s in ("sonnet", "opus", "haiku")}
DISCOVERY = "CLAUDE_CODE_ENABLE_GATEWAY_MODEL_DISCOVERY"
TOKEN = "ANTHROPIC_AUTH_TOKEN"
HEADERS = "ANTHROPIC_CUSTOM_HEADERS"
BASE = "ANTHROPIC_BASE_URL"
PLACEHOLDER = "YOUR_PORTKEY_API_KEY"
PORTKEY_HEADERS = "x-portkey-api-key: YOUR_PORTKEY_API_KEY\nx-portkey-provider: @openai-prod"
ALLOWED = set(ALIASES.values()) | {
    BASE, TOKEN, HEADERS, "ANTHROPIC_API_KEY", "ANTHROPIC_MODEL", DISCOVERY
}


def profile(path):
    cfg = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(cfg, dict) or set(cfg) - {"model", "env"}:
        raise ValueError("Expected a sample profile with env and optional model.")
    env = cfg.get("env")
    if not isinstance(env, dict) or set(env) - ALLOWED:
        raise ValueError("Missing env or unsupported setting.")
    if not all(isinstance(v, str) for v in env.values()):
        raise ValueError("Each environment value must be a string.")
    if env.get(BASE) not in ENDPOINTS or env.get("ANTHROPIC_API_KEY") != "":
        raise ValueError("Use a listed base URL and an empty ANTHROPIC_API_KEY.")
    if DISCOVERY in env and env[DISCOVERY] != "1":
        raise ValueError("Use 1 for model discovery.")
    if "model" not in cfg and DISCOVERY not in env:
        raise ValueError("Select a model or enable model discovery.")
    for value in ([cfg["model"]] if "model" in cfg else []) + [
            env[k] for k in (*ALIASES.values(), "ANTHROPIC_MODEL") if k in env]:
        if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_./:+-]+", value):
            raise ValueError("Expected a literal model name.")
    if env.get("ANTHROPIC_MODEL", cfg.get("model")) != cfg.get("model"):
        raise ValueError("Match ANTHROPIC_MODEL to model.")
    if env[BASE] == PORTKEY:
        if env.get(TOKEN) != PLACEHOLDER or env.get(HEADERS) != PORTKEY_HEADERS:
            raise ValueError("Use the unchanged Portkey template. Enter secrets only at launch.")
        if "ANTHROPIC_MODEL" not in env:
            raise ValueError("Missing ANTHROPIC_MODEL.")
    elif TOKEN in env or HEADERS in env:
        raise ValueError("Do not store keys or custom headers in this profile.")
    if env[BASE] == "https://zenmux.ai/api/anthropic":
        if not all(k in env for k in ALIASES.values()):
            raise ValueError("Expected sonnet, opus and haiku mappings.")
    return cfg


def command(cfg, key, slug=""):
    settings = cfg["env"].copy()
    settings.pop(TOKEN, None)
    settings.pop(HEADERS, None)
    child = {k: v for k, v in os.environ.items() if not k.startswith("ANTHROPIC_")}
    for k in (DISCOVERY, "CLAUDE_CODE_SUBAGENT_MODEL"):
        child.pop(k, None)
    child.update(settings)
    child[TOKEN] = key
    if settings[BASE] == PORTKEY:
        if not re.fullmatch(r"@[A-Za-z0-9][A-Za-z0-9_.-]*", slug):
            raise ValueError("Enter the integration slug, including its leading @.")
        child[HEADERS] = f"x-portkey-api-key: {key}\nx-portkey-provider: {slug}"
    public = dict(cfg, env=settings)
    return ["claude", "--settings", json.dumps(public)], child


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true",
                        help="check files offline, without a key or the Claude Code CLI")
    parser.add_argument("files", type=Path, nargs="+")
    args = parser.parse_args()
    if not args.check and len(args.files) != 1:
        parser.error("Launch one file at a time, or add --check.")
    for path in args.files:
        cfg = profile(path)
        env = cfg["env"]
        print("Base URL:", env[BASE])
        print("Start:", cfg.get("model", "select with /model"))
        for alias, var in ALIASES.items():
            if var in env:
                print(f"{alias}: {env[var]}")
    if args.check:
        print("Local profiles checked:", len(args.files))
        return 0
    if not shutil.which("claude"):
        raise ValueError("Claude Code is missing from PATH. Run claude --version.")
    if not sys.stdin.isatty():
        raise ValueError("Open an interactive terminal for the hidden key prompt.")
    print("Check the destination above. Press Ctrl+C to cancel.", flush=True)
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        key = getpass.getpass("Gateway API key: ")
    if not key or not key.isprintable() or any(c.isspace() for c in key):
        raise ValueError("Expected a nonempty key without whitespace.")
    slug = input("Portkey provider slug (include @): ") if env[BASE] == PORTKEY else ""
    argv, child = command(cfg, key, slug)
    return subprocess.run(argv, env=child).returncode


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (KeyboardInterrupt, EOFError, getpass.GetPassWarning):
        sys.exit("Cancelled or no private input available.")
    except (OSError, ValueError) as error:
        sys.exit(f"Error: {error}")
