# Claude Code Gateway Settings for Third-Party Models (2026)

With the ZenMux profile in this guide, a single [Pay As You Go key](https://zenmux.ai/docs/guide/pay-as-you-go.html) lets you switch between GPT-5.4, Gemini 4 Carbon and DeepSeek V4.1 Flash in one Claude Code session. The profile maps each model to a built-in alias, so typing `/model sonnet` selects GPT-5.4. The same launcher works with all seven gateway profiles below.

*Updated December 16, 2026.*

## Claude Code Gateway Settings at a Glance

The table lists the settings file, credential and model selection method for each gateway:

| Gateway | Settings file | Credential | Model selection |
|---|---|---|---|
| ZenMux | [`zenmux/settings.json`](#zenmux) | Pay As You Go key | Three aliases, starting on GPT-5.4 |
| OpenRouter | [`openrouter/settings.json`](#openrouter) | API key | Catalog ID or Sonnet alias |
| LiteLLM | [`litellm/settings.json`](#litellm) | Virtual key | Proxy model name or model discovery |
| Portkey | [`portkey/settings.json`](#portkey) | API key and provider slug | Provider header and model ID |
| Bifrost | [`bifrost/settings.json`](#bifrost) | Static virtual key | Provider prefix in the model ID |
| Vercel AI Gateway | [`vercel/settings.json`](#vercel-ai-gateway) | AI Gateway key | Model picker |
| claude-code-router | [`claude-code-router/settings.json`](#claude-code-router) | Local client key | Local provider and model name |

ZenMux accepts Claude Code requests at its Anthropic-compatible endpoint. For profiles that use `localhost` or `127.0.0.1`, start the local gateway first. Anthropic’s technical support for Claude Code gateways doesn’t cover routing requests to non-Claude models.

## Start Claude Code With a Gateway Key

### Step 1. Create a throwaway project

You’ll need Python 3.9 or later and the Claude Code CLI. Save the script below as `launch.py`. In the same directory, create a `zenmux` folder and save the [ZenMux profile](#zenmux) as `zenmux/settings.json`. Add other profiles only if you plan to use them.

<details>
<summary><code>launch.py</code></summary>

```python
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
```

</details>

Open Bash in the directory containing `launch.py`. These commands save the path to the profiles and create a temporary directory with a two-line file.

```bash
python3 --version
claude --version
profiles="$PWD"
test_dir="$(mktemp -d)" || exit 1
cd "$test_dir" || exit 1
printf '%s\n' 'channel=canary' 'region=west' > release.env
```

### Step 2. Load a profile

In the same terminal, inspect the ZenMux file and run the launcher in offline mode. The `--check` option reads the profile without asking for a key or starting Claude Code:

```bash
python3 -m json.tool "$profiles/zenmux/settings.json"
python3 "$profiles/launch.py" --check "$profiles/zenmux/settings.json"
```

The second command printed the following output in a local run:

```text
Base URL: https://zenmux.ai/api/anthropic
Start: sonnet
sonnet: openai/gpt-5.4
opus: google/gemini-4-carbon
haiku: deepseek/deepseek-v4.1-flash
Local profiles checked: 1
```

To start Claude Code, run the command again without `--check`. Confirm that the destination is `https://zenmux.ai/api/anthropic` before entering your ZenMux key at the hidden prompt:

```bash
python3 "$profiles/launch.py" "$profiles/zenmux/settings.json"
```

For the first sign-in or after signing out, [ZenMux recommends](https://zenmux.ai/docs/best-practices/claude-code.html) setting the connection variables in the shell before Claude Code starts. Recent versions can skip the `env` block in `~/.claude/settings.json` during sign-in.

The launcher sets `ANTHROPIC_AUTH_TOKEN` in the child process and clears `ANTHROPIC_API_KEY` there to prevent a conflict with a direct Anthropic key.

### Step 3. Verify the connection

Run `/status` in Claude Code. The Anthropic base URL should match the address above and the auth token source should be `ANTHROPIC_AUTH_TOKEN`. If you see a different endpoint or a personal login, exit and check the active settings and cloud provider options before sending a prompt.

### Step 4. Test a file read

Type `/model sonnet` and send the prompt below. This request can incur a charge. If Claude Code asks for permission to read `release.env`, approve that read:

```text
Read release.env in this directory. Return only the value of channel.
Do not edit files or run shell commands.
```

Look for a read of `release.env` followed by the answer `canary`. If [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) was on when you sent the prompt, filter the [ZenMux request logs](https://zenmux.ai/docs/guide/observability/logs.html) by time and API key. The model for the main turn should be `openai/gpt-5.4`.

### How the launcher applies settings

The launcher copies the shell environment and removes inherited `ANTHROPIC_` variables, `CLAUDE_CODE_SUBAGENT_MODEL` and `CLAUDE_CODE_ENABLE_GATEWAY_MODEL_DISCOVERY` from the copy. It loads the selected profile into that copy, adds the key and starts Claude Code. Your original shell keeps its settings.

The launcher passes the public profile settings through `--settings` and supplies the key and authentication headers through the child process environment. Tools started by Claude Code can inherit environment variables, so use a test key in the temporary project. Organization policies take precedence over session settings.

## Claude Code Model Mapping for GPT, Gemini and DeepSeek

In `zenmux/settings.json`, the top-level `model` field sets the starting alias to `sonnet`. Three variables under `env` map the aliases to full [ZenMux model IDs](https://zenmux.ai/models):

| Command | Environment variable | ZenMux model ID |
|---|---|---|
| `/model haiku` | `ANTHROPIC_DEFAULT_HAIKU_MODEL` | `deepseek/deepseek-v4.1-flash` |
| `/model sonnet` | `ANTHROPIC_DEFAULT_SONNET_MODEL` | `openai/gpt-5.4` |
| `/model opus` | `ANTHROPIC_DEFAULT_OPUS_MODEL` | `google/gemini-4-carbon` |

### ZenMux

In this profile, changing `ANTHROPIC_DEFAULT_HAIKU_MODEL` affects both `/model haiku` and background tasks that use Haiku. To try a different Haiku model, edit that field and restart Claude Code. The session still starts on GPT-5.4.

```json
{
  "model": "sonnet",
  "env": {
    "ANTHROPIC_BASE_URL": "https://zenmux.ai/api/anthropic",
    "ANTHROPIC_API_KEY": "",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "deepseek/deepseek-v4.1-flash",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "openai/gpt-5.4",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "google/gemini-4-carbon"
  }
}
```

In the same session, switch to DeepSeek with `/model haiku` and ask for the value of `region`. Claude Code may already have `west` in the conversation history. Check the model for the new turn in the log to verify the switch.

To test a fresh read, exit Claude Code. In the same Bash terminal, change `channel` and start a new session:

```bash
printf '%s\n' 'channel=stable' 'region=west' > release.env
python3 "$profiles/launch.py" "$profiles/zenmux/settings.json"
```

Enter `/model opus` and repeat the prompt from Step 4. Expect a new file read and the answer `stable`. In the ZenMux log, the main request should now show `google/gemini-4-carbon`. Background calls can still appear under DeepSeek.

## Settings for Six Other Gateways

To change gateways, exit Claude Code and pass the next settings file to the launcher. For example, to use OpenRouter from the temporary project, run:

```bash
python3 "$profiles/launch.py" "$profiles/openrouter/settings.json"
```

### OpenRouter

This profile starts on GPT-5.4. Edit `model` to change the startup selection or `ANTHROPIC_DEFAULT_SONNET_MODEL` to change the target of `/model sonnet`.

```json
{
  "model": "openai/gpt-5.4",
  "env": {
    "ANTHROPIC_BASE_URL": "https://openrouter.ai/api",
    "ANTHROPIC_API_KEY": "",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "openai/gpt-5.4"
  }
}
```

OpenRouter guarantees Claude Code compatibility only when Anthropic serves the request directly. For this GPT example, check the model in OpenRouter Activity and the file read in Claude Code.

### LiteLLM

Set `model` to the `model_name` your proxy exposes. This example uses `gemini-3.8-flash`. If the proxy publishes that deployment under a local alias, use the alias here.

```json
{
  "model": "gemini-3.8-flash",
  "env": {
    "ANTHROPIC_BASE_URL": "http://127.0.0.1:4000",
    "ANTHROPIC_API_KEY": "",
    "CLAUDE_CODE_ENABLE_GATEWAY_MODEL_DISCOVERY": "1"
  }
}
```

In Claude Code v2.1.129 or later, this profile enables model discovery. At startup, Claude Code requests `/v1/models` from LiteLLM. Open `/model` to see the choices marked “From gateway” for your virtual key.

### Portkey

Portkey reads the API key and provider slug from two headers. The `\n` in `ANTHROPIC_CUSTOM_HEADERS` separates them. This template pairs `gpt-5.2` with an OpenAI integration called `@openai-prod`:

```json
{
  "model": "gpt-5.2",
  "env": {
    "ANTHROPIC_BASE_URL": "https://api.portkey.ai",
    "ANTHROPIC_API_KEY": "",
    "ANTHROPIC_MODEL": "gpt-5.2",
    "ANTHROPIC_AUTH_TOKEN": "YOUR_PORTKEY_API_KEY",
    "ANTHROPIC_CUSTOM_HEADERS":
      "x-portkey-api-key: YOUR_PORTKEY_API_KEY\nx-portkey-provider: @openai-prod"
  }
}
```

With `launch.py`, keep the two key placeholders in the template. Enter your Portkey key once and supply the actual provider slug, including `@`, when prompted. The launcher fills both headers in memory.

To use Portkey without the launcher, save a private copy as `~/.config/claude-profiles/portkey.json` outside the repository. Replace both instances of `YOUR_PORTKEY_API_KEY` and enter your provider slug. If you switch models, update `model` and `ANTHROPIC_MODEL` together. Then run:

```bash
claude --settings "$HOME/.config/claude-profiles/portkey.json"
```

### Bifrost

Start Bifrost with an OpenAI integration and grant your static virtual key access to `openai/gpt-5.5`. The `openai/` prefix selects the provider. The `/anthropic` path accepts Claude Code’s Messages requests.

```json
{
  "model": "openai/gpt-5.5",
  "env": {
    "ANTHROPIC_BASE_URL": "http://localhost:8080/anthropic",
    "ANTHROPIC_API_KEY": ""
  }
}
```

This file targets Bifrost on port 8080 of the local machine. For a remote deployment, use the approved HTTPS base URL ending in `/anthropic`. The launcher accepts the addresses listed in `ENDPOINTS`, so add the approved address to `ENDPOINTS` in your local copy of `launch.py` as well.

### Vercel AI Gateway

This profile uses model discovery. Before sending the prompt, open `/model` and select a text model that supports tool calls.

```json
{
  "env": {
    "ANTHROPIC_BASE_URL": "https://ai-gateway.vercel.sh/claude-code",
    "ANTHROPIC_API_KEY": "",
    "CLAUDE_CODE_ENABLE_GATEWAY_MODEL_DISCOVERY": "1"
  }
}
```

Vercel removes the picker’s `claude-code/` prefix and optional `[1m]` suffix before routing a request. That’s why the usage record can show a shorter model ID.

### claude-code-router

Start the local gateway, configure a provider and create a client key. In the default CLI setup, Claude Code connects to port 3456. Port 3458 serves the management interface.

```json
{
  "model": "Moonshot/kimi-k3",
  "env": {
    "ANTHROPIC_BASE_URL": "http://127.0.0.1:3456",
    "ANTHROPIC_API_KEY": "",
    "CLAUDE_CODE_ENABLE_GATEWAY_MODEL_DISCOVERY": "1"
  }
}
```

In `Moonshot/kimi-k3`, the first part matches the provider name in the local configuration and the second matches the model. If you named the provider differently, change the prefix to match.

## Claude Code Gateway Verification Checklist

When testing another profile, change `channel` in the test file and repeat the lookup in a fresh session. Check the following:

- [ ] The launcher shows the expected base URL before asking for a key.
- [ ] The endpoint and token source in `/status` match the profile.
- [ ] The gateway log shows the expected model for the main request.
- [ ] Claude Code reads the current file and returns the new value.
- [ ] The lookup leaves both lines of `release.env` intact.

### Troubleshooting

The table links each symptom to the first setting or connection to check:

| Symptom | What to check |
|---|---|
| The launcher exits before the key prompt | Read the error, check the path and run `python3 -m json.tool` on the file. Confirm that `claude --version` works in this terminal. |
| The local gateway is unreachable inside a container | Loopback points to the container itself. Check whether the gateway runs inside the container or on the host. |
| Authentication succeeds but the model is missing | Check the provider slug, deployment name and model list available to the key. |
| The request goes to the previous account | Exit the session. Check user and project settings, inherited credentials and cloud provider options before restarting. |

## Summary

Choose ZenMux if you want to switch between GPT, Gemini and DeepSeek with one account and one endpoint. Once the aliases are set, a single `/model` command switches models. The gateway log identifies the model that handled the turn. Claude Code’s tool history shows whether it read the file again.

## FAQ

### Does the launcher overwrite my Claude Code settings?

No. The launcher passes session settings through `--settings` and leaves your files untouched. Claude Code still reads other applicable settings.

### Can I put a shell variable in the JSON file?

No. The launcher doesn’t expand shell variables. Enter the key when prompted. The Portkey template uses the two specific placeholders shown above.

### Does the base URL need to include `/v1/messages`?

No. Claude Code appends `/v1/messages` to the base URL. Keep any gateway-specific path, such as `/api/anthropic` for ZenMux.

### Can I work outside the profile directory?

Yes. Start the launcher from your project directory and pass absolute paths to both `launch.py` and the settings file.

### Why did Claude Code answer correctly without reading the file again?

The previous turn may already contain the answer. Change the file’s value and start a fresh session to test a new read.

### Does mapping a model to Opus change its context window?

No. The alias selects a model. The model and endpoint determine how much context the request can use.
