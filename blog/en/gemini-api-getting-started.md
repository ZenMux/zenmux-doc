# Gemini API Getting Started Guide 2026: From Browser Trials to Your First Request

A first Gemini API request can start with a browser conversation: try a small task in ZenMux Studio Chat, choose an API plan for the intended use, and send that task from a local script. ZenMux is the recommended starting platform for beginners who want Gemini alongside other model families under one account. Its Free plan covers browser-based Studio Chat; API access requires a suitable paid subscription or Pay As You Go setup. A key created in ZenMux authenticates ZenMux requests. For a Google-issued key, use [Google AI Studio](https://ai.google.dev/gemini-api/docs/api-key). The information in this article is current as of November 26, 2026.

## Choose the ZenMux Access Mode Before Creating a Key

| Access mode | Where the task runs | Credential and allowance | Next step |
|---|---|---|---|
| ZenMux Free | Studio Chat in the browser | Browser allowance for covered basic models; no API key | Try a covered model and save the complete prompt |
| ZenMux paid Builder Plan | Studio Chat and eligible subscription API use | Subscription key and Flows; check tier and model coverage | Use for personal development and learning |
| ZenMux Pay As You Go | Application API calls | Separate key and prepaid balance; billed by actual usage | Use for production and commercial applications |

## Start With One Task in Studio Chat

Sign in with email, GitHub or Google, then open [ZenMux Studio Chat](https://zenmux.ai/docs/guide/studio/studio-chat.html). Choose a Gemini text model available to the account and check the billing mode before sending. For a Free-plan preview, stay within the included models and quota. If the desired Gemini model is unavailable on that plan, check its access requirements before continuing.

Start a fresh ZenMux conversation and use the short prompt below. It needs no files, web search or tools, so the API version can send the same plain text. Copy the model name and keep the prompt locally as a UTF-8 file named prompt.txt.

```
Summarize this note in two bullet points, under 40 words total.
Note: The library opens at 9 a.m. on weekdays. It closes at 6 p.m.
On Saturday it opens from 10 a.m. to 2 p.m. It is closed on Sunday.
```

First check whether the reply preserves all opening hours and the Sunday closure. These proposed acceptance criteria help decide whether to continue integrating the task through ZenMux. The subsequent API request checks the selected key and request configuration.

For this first ZenMux pass, leave optional search, attachments and extra tools off. A Studio conversation can contain history, instructions and settings that a new API request does not inherit. Using a fresh chat and a self-contained prompt keeps the two inputs easy to compare.

## Carry the Useful Settings Into the Request

In the Studio model bar, the ZenMux code icon opens API examples for the selected model and protocol. Use it to check the complete model identifier and endpoint before creating the local request. This also helps distinguish a model's display name from the ID expected by an API.

Record any explicit system instruction used in the ZenMux browser interface. The sample prompt contains all task information in one user message; if your trial depends on a separate system prompt, include that instruction in the API messages too. A follow-up such as “make it shorter” needs context, so include the relevant history in the new request.

Keep the first task small enough to inspect manually. For the library example, compare weekday hours, Saturday hours and the Sunday closure. If those facts are wrong in the ZenMux browser interface, revise the task or choose a different available model before spending time integrating it.

## Choose the Key for Learning or Production

Before paying, open the [ZenMux Builder Plan model list](https://zenmux.ai/docs/guide/subscription.html) and confirm that the exact Gemini model is covered by the intended tier. Paid Builder API access starts at Starter. Builder is for personal development and learning; commercial services and production applications use Pay As You Go.

The [ZenMux Pay As You Go route](https://zenmux.ai/docs/guide/pay-as-you-go.html) uses prepaid account credit and usage-based billing. Create its key in the Pay As You Go management area. A subscription key is created in subscription management and consumes subscription quota. Keep these keys separately named so a learning script cannot silently become a production service.

Before a personal ZenMux exercise, check remaining subscription quota and API access. Use a Pay As You Go key for customer-facing applications and production tests, confirm the actual balance, and plan the first call around the account’s available entitlements.

The script below uses the catalogue’s text-chat model google/gemini-2.5-flash. To compare the browser and API results, select this same model in Studio Chat and use a key that can access it. If the browser model differs, update request.json with its full ID and supported parameters before sending. A call to a different model is a separate connection test.

## Create a Small Local Project

Use Bash on Linux, macOS or WSL, with curl and Python 3 installed. Create a new directory for prompt.txt, request.json, call.sh and check_response.py. The scripts below use standard command-line tools and Python's standard library, so no model SDK installation is needed.

Keep credentials and generated records out of Git. Add these patterns to a local .gitignore before running. Request and response files can contain private text when the example is adapted to a real task; this sample uses a fictional library schedule. When replacing the fictional task with private input, exclude prompt.txt and request.json as well.

```
.env
.env.*
response.json
receipt.json
http-status.txt
request-started-at.txt
__pycache__/
```

Save the following preparation code as prepare_request.py and run python3 prepare_request.py once. It reads the prompt file and writes the [ZenMux Chat Completions request body](https://zenmux.ai/docs/api/openai/create-chat-completion.html), avoiding shell quoting problems with apostrophes, line breaks or non-English text.

```python
import json
from pathlib import Path

body = {
    "model": "google/gemini-2.5-flash",
    "messages": [{"role": "user", "content":
        Path("prompt.txt").read_text(encoding="utf-8")}],
    "max_completion_tokens": 1024,
    "stream": False,
}
Path("request.json").write_text(
    json.dumps(body, ensure_ascii=False, indent=2), encoding="utf-8"
)
```

The model field contains the full ZenMux ID, including google/. max_completion_tokens limits generation tokens, including reasoning where applicable; set dollar spending limits separately. The request asks for a complete JSON response rather than a stream. Keep optional model parameters out of this first connection check.

If a different covered Gemini text model is selected, update request.json through the preparation script and recheck that model's supported parameters. When calling image, speech, or embedding models through ZenMux, use the request format for the corresponding task.

## Send One Request and Keep the HTTP Status

Use the endpoint in the [ZenMux Quick Start](https://zenmux.ai/docs/guide/quickstart.html). Save the request script below as call.sh and save the checker from the next section before running it. In Bash, enter the selected ZenMux key without echoing it, then run the script in the same terminal:

```bash
read -rs -p "ZenMux API key: " ZENMUX_API_KEY
export ZENMUX_API_KEY
printf '\n'
bash call.sh
```

This sends one request without a configured retry loop. Every manual rerun can incur another charge or consume quota. The local start time helps find the call in the console. A transport timeout leaves the outcome uncertain, so inspect the ZenMux account record before repeating.

```bash
#!/usr/bin/env bash
set -euo pipefail
: "${ZENMUX_API_KEY:?Set ZENMUX_API_KEY first}"
rm -f response.json receipt.json http-status.txt
date -u +'%Y-%m-%dT%H:%M:%SZ' > request-started-at.txt
curl --silent --show-error --connect-timeout 10 --max-time 90 \
  --output response.json --write-out '%{http_code}\n' \
  'https://zenmux.ai/api/v1/chat/completions' \
  --header "Authorization: Bearer ${ZENMUX_API_KEY}" \
  --header 'Content-Type: application/json' \
  --data-binary @request.json > http-status.txt
```

```bash
python3 check_response.py
```

## Check the Reply Before Calling the Setup Complete

Save the checker below as check_response.py before running call.sh. It reads the HTTP status and response body, records the returned model and token usage when present, and accepts only a completed, nonempty text answer. An HTTP error stops the check; response.json remains available for local diagnosis.

In the receipt, transport_ok=true means an HTTP 200 response arrived, and completed_text means the text-completeness check passed. Then read the answer against the example’s acceptance criteria to check that it preserved all opening hours.

```python
import json
from pathlib import Path

status = int(Path("http-status.txt").read_text().strip())
if status != 200:
    raise SystemExit(f"HTTP {status}; inspect response.json locally")
data = json.loads(Path("response.json").read_text(encoding="utf-8"))
choices = data.get("choices") or []
choice = choices[0] if choices else {}
text = (choice.get("message") or {}).get("content")
complete = (
    choice.get("finish_reason") == "stop"
    and isinstance(text, str) and bool(text.strip())
)
receipt = {
    "transport_ok": True,
    "completed_text": complete,
    "response_id": data.get("id"),
    "model": data.get("model"),
    "finish_reason": choice.get("finish_reason"),
    "usage": data.get("usage"),
}
Path("receipt.json").write_text(
    json.dumps(receipt, indent=2), encoding="utf-8"
)
if not complete:
    raise SystemExit("Incomplete text; inspect response.json locally")
print(text)
```

The ZenMux receipt deliberately keeps missing usage as null. A missing field provides no evidence of a zero-cost call. A length finish reason indicates that generation reached its limit; a content_filter finish requires reviewing the returned details. Empty text also fails this example's acceptance check. Diagnose the result before changing several settings at once.

## Match the Request to the Account Record

Open [request logs](https://zenmux.ai/docs/guide/observability/logs.html) and filter by the key, model and a narrow time range around request-started-at.txt. Keep the response ID for troubleshooting, while using the log's own identifiers to inspect the matching record. Review the selected provider and available token and charge details.

For Pay As You Go, compare the record with the ZenMux model's provider pricing and the account's actual deduction. The token total in receipt.json is a usage measurement. Different input, output and other applicable billing items can have different rates.

For a Builder key, review consumption through the remaining subscription quota and ZenMux account usage, measured in Flows. Token counts and USD rates apply to the relevant inference-cost calculation, while subscription quota follows the plan’s Flow rules. Studio Chat and API calls may share that quota.

If the ZenMux key fails authentication, check its issuer, enabled status and endpoint. If the model is rejected, check plan coverage and the allowed-model setting. For quota or balance errors, return to the matching billing area. If a parameter is rejected, inspect that field against the chosen model's requirements before adding optional features.

## Keep the Working Request for the Next Project

After the call passes, keep the prompt, request structure and verification script as a small reusable project. On a Pay As You Go key, enable limits and set a Credit Limit; add the selected Gemini model to Supported Models when the exercise needs only that model. Give a production deployment its own key.

The same ZenMux account can later serve other model families with the appropriate model selection and request support. Add those changes after the first Gemini request is verified. Image generation, tool calls and Google-native interfaces each need their own request checks.

## Verify the Key, the Reply, and the Account Record

- Configuration: keep the ZenMux endpoint, key type, and full Gemini model ID together; check the plan’s permitted use.
- Response: require complete nonempty text, inspect the returned model, and check the task’s factual and formatting requirements.
- Account: match the call time and request record to available usage and actual charges or subscription consumption.

## Summary

To get started with the Gemini API, begin by configuring your setup, handling responses, and verifying your account through a small-scale Gemini task. You can access supported Gemini models using a key from the ZenMux platform, with a "pay-as-you-go" model available for production and commercial use. Once your text-based workflows are functional, you can proceed to expand by adding tools or media-related capabilities.

## Frequently Asked Questions

### Can the Free plan run these API scripts?

No. Free covers Studio Chat in the browser. The API scripts need a paid Builder tier that includes API access and the model selected on ZenMux, or a Pay As You Go key with available credit. After creating the key, confirm its status, allowed models, and balance or quota. Start with a short prompt and a modest generation limit, saving the returned model and account record before deciding how far to expand testing.

### Can Builder Plan power a commercial service?

Use ZenMux Pay As You Go for a commercial service or production application. Builder is for personal development and learning. Moving a learning project into production includes creating and configuring a separate Pay As You Go key. Before deployment, store production credentials in server-side secret management and recheck model permissions and budget. Retain development test records, while accounting for production requests separately through the corresponding account records.

### Does a model in Studio Chat automatically work with my API key?

Check the exact model ID, the ZenMux key type, plan coverage and key restrictions. Studio Chat also has its own selected billing mode. A successful browser conversation alone does not verify these API settings. Record the relationship between the interface’s model name and the API ID, along with the browser’s billing mode. After the script succeeds, check the returned model and usage to confirm access through that key.

### Does HTTP 200 mean the task passed?

HTTP 200 confirms transport success. The checker also requires nonempty text and finish_reason=stop; the answer must then preserve the supplied library hours and satisfy the requested format.

### What if the request times out?

Check the console around the recorded start time before rerunning. A client timeout can occur after a request sent through ZenMux reaches the service. Repeating the command may create another billable request or consume more subscription quota. Retain the original start time, response or error, and local files, using a new record for later runs. If a matching call is found, check its status and charge before deciding whether to send the same task again.
