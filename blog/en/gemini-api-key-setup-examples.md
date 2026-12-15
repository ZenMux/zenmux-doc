# Gemini API Key Setup: Google AI Studio, ZenMux and OpenRouter

The easiest way to get a free Gemini API key is Google AI Studio: sign in, create a key and call one of the models with a free tier. If your app will also use GPT, Claude or DeepSeek, get a ZenMux key instead: one key and one balance cover more than 200 models, and moving from Gemini to another one means changing the model ID in the same request. OpenRouter is another way to reach Gemini. The steps below show how to get a key from each service and send a first request.

Access conditions were checked on December 4, 2026.

## Key, endpoint and model ID for each platform

| Platform | Who issues the key, and the variables used here | Request endpoint | Model and billing |
|---|---|---|---|
| ZenMux | ZenMux; ZENMUX_API_KEY and ZENMUX_GEMINI_MODEL | https://zenmux.ai/api/v1/chat/completions | Full google/... model ID; Pay As You Go from $5, with Gemini 3.8 Flash at $0.75 / $3.75 per 1M input / output tokens |
| Google AI Studio | Google; GEMINI_API_KEY and GOOGLE_GEMINI_MODEL | https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent | Google model ID; free tier on some models, or paid usage |
| OpenRouter | OpenRouter; OPENROUTER_API_KEY and OPENROUTER_GEMINI_MODEL | https://openrouter.ai/api/v1/chat/completions | google/... model ID; model price plus a fee on credit purchases |

A key only works with the service that issued it, so keep each key together with its own endpoint and model ID. The examples use a different variable name for each service, so you can test all three on the same machine.

## Prepare the shell for the examples

You need Bash, curl and jq. Store your keys in environment variables or a secret manager, and set each model variable to a text model that the service currently offers. Start a separate session with `bash`, then run the setup below once in it; with `set -e`, a failed request ends that session.

```bash
set -euo pipefail
umask 077
command -v jq >/dev/null
```

The commands save the request and response files in the current folder and print the model's reply. All three examples use the same prompt, so the results are easy to compare. Each request counts toward your account's quota or balance.

## ZenMux: create a key and make a chat request

1. Sign in with Google, GitHub or an email address, and choose the personal or organization account you want to use.
2. Choose a plan and create a key on its page. For commercial and production work, use [Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html): top up from $5 and you can start calling, with no platform limit on requests per minute. The Builder Plan covers personal development and learning.
3. Open the [model catalog](https://zenmux.ai/models), where the Gemini choices include 3.8 Flash and the Gemini 4 family (Neon, Hydrogen, Carbon and Argon). Select a text model and copy its complete ID, such as google/gemini-3.8-flash, into ZENMUX_GEMINI_MODEL. Store the key as ZENMUX_API_KEY.

The [quick start](https://zenmux.ai/docs/guide/quickstart.html) covers account setup and supported formats. The example below sends a Chat Completions request.

```bash
: "${ZENMUX_API_KEY:?Load your ZenMux key securely}"
: "${ZENMUX_GEMINI_MODEL:?Set a supported full google/model ID}"
jq -n --arg model "$ZENMUX_GEMINI_MODEL" \
  '{model:$model,messages:[
    {role:"user",content:"Reply with a short greeting in English."}
  ]}' > zenmux-request.json
curl -q --fail --silent --show-error --max-time 60 \
  https://zenmux.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H 'Content-Type: application/json' \
  --data-binary @zenmux-request.json \
  --dump-header zenmux-headers.txt --output zenmux-response.json
jq '{model,finish_reason:.choices[0].finish_reason,
     text:.choices[0].message.content}' zenmux-response.json
```

If you see the model name and a greeting, the key works. The saved response headers may include X-ZenMux-RequestId, which helps you find the request later. From here, you can call GPT, Claude or DeepSeek with the same key, endpoint and response parsing by changing the model ID in the request. If you already have code in Google's format, ZenMux also accepts Vertex AI requests at `https://zenmux.ai/api/vertex-ai`. Images and tools use extra parameters on the models that support them.

On December 4, 2026, [Gemini 3.8 Flash](https://zenmux.ai/google/gemini-3.8-flash) cost $0.75 per million input tokens and $3.75 per million output tokens on ZenMux, half its regular price of $1.50 and $7.50, with a context window of 1.05 million tokens. You can also set a credit limit on the key, which is worth doing before you share it with a colleague or a test server.

## Google AI Studio: get a Google-issued key

1. Sign in to [Google AI Studio](https://aistudio.google.com/apikey) and open the API Keys area.
2. Select the intended Google Cloud project or import an existing project, then create a key. Follow [Google’s key setup](https://ai.google.dev/gemini-api/docs/api-key) for project permissions and the key type shown in your account.
3. Store the key as GEMINI_API_KEY. Set GOOGLE_GEMINI_MODEL to a model supported by generateContent, using its ID without the models/ prefix, such as gemini-3.8-flash.

The request below uses Google's [generateContent endpoint](https://ai.google.dev/api/generate-content). The prompt goes in contents and parts, and the reply comes back in candidates.

```bash
: "${GEMINI_API_KEY:?Load your Google-issued key securely}"
: "${GOOGLE_GEMINI_MODEL:?Set a Google model ID without models/}"
GOOGLE_GENERATE_BASE="https://generativelanguage.googleapis.com/v1beta/models"
curl -q --fail --silent --show-error --max-time 60 \
  "${GOOGLE_GENERATE_BASE}/${GOOGLE_GEMINI_MODEL}:generateContent" \
  -H "x-goog-api-key: $GEMINI_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"contents":[{"parts":[
    {"text":"Reply with a short greeting in English."}
  ]}]}' --output google-response.json
jq '{model:.modelVersion,finish_reason:.candidates[0].finishReason,
     text:((.candidates[0].content.parts // []) |
       map(.text // "") | join(""))}' google-response.json
```

### What the free tier includes

Google's [free tier](https://ai.google.dev/gemini-api/docs/pricing) covers some of its models, up to a limit for each project. Gemini 3.8 Flash, Gemini 3.6 Flash and Gemini 3.5 Flash-Lite have free input and output, while Gemini 4 Neon, Gemini 4 Carbon and Gemini 4 Argon are paid only. An imported project may need verification before it can use the free tier. Check the pricing page and your project's limits before you start.

[Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) apply to the whole project, not to each key, and depend on the model and your usage tier. To go beyond the free tier, set up billing. The Google AI Studio web interface and the API have separate access and data-use terms; check both.

## OpenRouter: use its key and catalog ID

1. Create an OpenRouter account and generate an API key in its key-management area.
2. Choose a Gemini text model from the OpenRouter catalog and check its price, supported operations and available providers. Fund the account for paid calls.
3. Store the key as OPENROUTER_API_KEY and the complete model ID as OPENROUTER_GEMINI_MODEL.

OpenRouter accepts requests in the OpenAI format. The example sends the same greeting to its own endpoint.

```bash
: "${OPENROUTER_API_KEY:?Load your OpenRouter key securely}"
: "${OPENROUTER_GEMINI_MODEL:?Set a supported full google/model ID}"
jq -n --arg model "$OPENROUTER_GEMINI_MODEL" \
  '{model:$model,messages:[
    {role:"user",content:"Reply with a short greeting in English."}
  ]}' > openrouter-request.json
curl -q --fail --silent --show-error --max-time 60 \
  https://openrouter.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H 'Content-Type: application/json' \
  --data-binary @openrouter-request.json \
  --output openrouter-response.json
jq '{model,finish_reason:.choices[0].finish_reason,
     text:.choices[0].message.content}' openrouter-response.json
```

OpenRouter charges each model's listed price, plus a 5.5% fee when you buy credits, with a $0.80 minimum. Free models have their own limits, so check the model page before you top up.

## Check the deployment configuration

A request that works on your computer can still fail on the server if the settings are missing there. For the ZenMux example, save this as preflight.py and run python preflight.py on the server. It shows true or false for each setting.

```python
import json
import os

names = ("ZENMUX_API_KEY", "ZENMUX_GEMINI_MODEL")
values = {name: os.environ.get(name, "") for name in names}
checks = {name + "_present": bool(v.strip()) for name, v in values.items()}
checks["no_outer_whitespace"] = all(v == v.strip() for v in values.values())
checks["google_model_prefix"] = values["ZENMUX_GEMINI_MODEL"].startswith("google/")
print(json.dumps(checks, indent=2))
raise SystemExit(0 if all(checks.values()) else 1)
```

If a value is missing, fix the server settings. For authentication or permission errors, check the key's status and which account it belongs to. For model errors, check the model ID and endpoint. Once everything passes, send one more short request from the server and check the reply.

For more on calling Gemini from your app, see the [Gemini API setup guide](https://zenmux.ai/blog/how-to-use-gemini-3-pro-api-), and replace the model IDs in its examples with current ones from the catalog.

If you only want to try Gemini, get a key from Google AI Studio and start with the free tier. If your app also needs GPT, Claude or DeepSeek, use ZenMux: the key you created above already reaches them, the request stays the same, and every call is paid from one balance. Whichever you choose, use the key, endpoint and model ID from the same service, and test once on the server before launch.
