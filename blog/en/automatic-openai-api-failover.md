# Automatic OpenAI API Failover: Gateway Fallback and Retry Triggers (2026)

With ZenMux, you can set a different failover policy for each request to the same OpenAI-compatible endpoint. If a task requires a specific GPT model, ZenMux can try another provider for that model. If Gemini can handle the task too, specify it in [provider.fallback](https://zenmux.ai/docs/guide/advanced/fallback.html) for that request.

*Updated December 16, 2026.*

[Failover scripts and sample request](../../examples/blog/automatic-openai-api-failover/)

## Failover triggers across six AI gateways

The table covers errors that occur before a gateway starts returning a response, with fallback enabled. “Unspecified” means the documentation gives no separate rule for that error.

| Gateway | 5xx | Timeout | 429 | 401/403 | Context overflow | Content filtering |
|---|---|---|---|---|---|---|
| ZenMux | Upstream 5xx [Z] | Model timeout [Z] | Model rate limit [Z] | Upstream auth errors [Z]. An invalid ZenMux key stops the request. | Unspecified [Z] | Unspecified [Z] |
| LiteLLM | Can retry 503 [L] | Retry policy [L] | Retry if a deployment is available [L] | Skip retry in a single-deployment group [L] | Context fallback list [L] | Policy fallback list [L] |
| Portkey | Non-2xx rule [P] | 408 on timeout [T] | Non-2xx rule [P] | Target returns 401 or 403 [P] | Unspecified [P] | Unspecified [P] |
| OpenRouter | Downtime, codes unspecified [R] | Unspecified [R] | Rate limit [R] | Unspecified [R] | Length check fails [R] | Moderation flag [R] |
| Cloudflare AI Gateway (Dynamic Routes) | Unspecified [C] | Model node fallback [C] | Upstream 429 unspecified [C] | Unspecified [C] | Unspecified [C] | Unspecified [C] |
| Helicone | Server errors [H] | 408 [H] | 429 [H] | 401 triggers a switch, 403 unspecified [H] | 400 for excess length [H] | Unspecified [H] |

The letters in brackets refer to the following gateway documents.

| Code | Gateway and document | Code | Gateway and document |
|---|---|---|---|
| Z | ZenMux · Fallback Mechanism | E | ZenMux · API Error Codes Reference |
| L | LiteLLM · Retries, fallbacks and cooldowns | P | Portkey · Fallbacks |
| R | OpenRouter · Model Fallbacks | T | Portkey · Request Timeouts |
| C | Cloudflare · Dynamic Routes · JSON Configuration | H | Helicone · Provider Routing |

A provider switch can leave the model ID unchanged. On a 429, Helicone can try another provider for the same model. LiteLLM can try a different deployment within the same group before moving to a fallback group.

## A per-request fallback on ZenMux

Suppose GPT extracts a version number from release notes and drafts the announcement. Gemini can take over the extraction if GPT times out, but the announcement must come from GPT. Leave the account’s default fallback blank and specify Gemini on the extraction request.

Run the commands in an empty directory with Bash, curl 7.76.0 or later and jq. Set `ZENMUX_API_KEY` to your ZenMux Pay As You Go API key. The first call is billable. It prints the HTTP status and saves the headers and response body separately.

```bash
: "${ZENMUX_API_KEY:?Set ZENMUX_API_KEY first}"
cat > release.json <<'JSON'
{
  "model": "openai/gpt-4.1-mini",
  "provider": {"fallback": "google/gemini-2.5-flash"},
  "messages": [
    {"role": "system", "content": "Return only the stable version number."},
    {"role": "user", "content": "Previous: 1.0. Stable: 1.1. Preview: 1.2."}
  ],
  "stream": false
}
JSON

: > answer.json
curl -sS -D headers.txt -o answer.json -w '%{http_code}\n' \
  https://zenmux.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H 'Content-Type: application/json' \
  --data-binary @release.json
```

### Provider order and model fallback

If you omit provider.fallback, ZenMux uses the Default Fallback Model set in the console. If you set both, the request setting takes precedence.

1. ZenMux tries the primary model. If you specify a [provider order](https://zenmux.ai/docs/guide/advanced/provider-routing.html), ZenMux contacts each provider in turn until one succeeds.
2. If no listed provider can serve the model, ZenMux sends the original messages and parameters to the backup. A model timeout or an upstream 5xx error can also trigger this step.
3. If the backup fails, ZenMux returns an error. It won’t try the account default as a second backup.

### Reading the response

In the jq output, primary and backup come from `release.json`. The served value comes from the model field in `answer.json`. If the API returned an error, look for its type and status code in error and code.

```bash
jq --slurpfile req release.json '{
  primary: $req[0].model,
  backup: $req[0].provider.fallback,
  served: .model,
  finish: .choices[0].finish_reason,
  answer: .choices[0].message.content,
  error: .error.type,
  code: .error.code
}' answer.json
```

The served field identifies the model that answered. The finish and error fields help you spot truncated replies and authentication failures.

| Result | What it means |
|---|---|
| served matches primary | GPT answered. The provider may have changed. |
| served matches backup | Gemini answered. To identify the trigger, check the original error. |
| finish is length | Generation stopped at a length limit. The reply may be incomplete. |
| error is access_denied | The application sent an invalid ZenMux key or omitted it. |

The preview version 1.2 would be a wrong answer even if the model finished with stop. This check requires both a normal stop and the exact text 1.1.

```bash
jq -e '.choices[0] | .finish_reason == "stop" and
  .message.content == "1.1"' answer.json
```

### A direct test of the backup model

You can test Gemini directly while GPT is available. Use a test account with no default fallback. The first command copies the original prompt into `backup.json` and makes Gemini the primary model. The curl command sends a second billable request through ZenMux.

```bash
jq '.model = .provider.fallback | del(.provider)' release.json > backup.json &&
curl --fail-with-body -sS -D backup-headers.txt -o backup-answer.json -w '%{http_code}\n' \
  https://zenmux.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H 'Content-Type: application/json' \
  --data-binary @backup.json &&
jq -e --slurpfile req backup.json '
  .model == $req[0].model and
  .choices[0].finish_reason == "stop" and
  .choices[0].message.content == "1.1"
' backup-answer.json
```

The final jq check exits with status 0 if Gemini returned 1.1 and finished with stop. A different model ID, an incorrect answer or an incomplete reply produces a nonzero exit code. If curl fails, the shell skips the check.

A successful direct call tells you Gemini can extract the version. To confirm automatic failover, look at the original request. If `release.json` names GPT and `answer.json` identifies Gemini, ZenMux used the backup.

## Retries and failover on HTTP 429 and 503

A 429 can come from ZenMux or the upstream provider. A limit on your ZenMux API key applies even if you change models. If the provider limits requests to the primary model, ZenMux can try the backup.

A 503 means the service is temporarily unavailable. For both 429 and 503, the routing policy determines where the next attempt goes.

- LiteLLM [L] can retry twice in group A after a 503 if num_retries is 2. If both retries fail, the router moves to the configured fallback group B. A 429 can also send traffic to a lower-priority deployment within A.
- In fallback mode, Portkey [P] tries the next target by default when the current one returns a non-2xx status. With on_status_codes set to [429], a 503 won’t trigger a switch. Use [429, 503] to cover both.
- OpenRouter [R] tries the alternatives in the models array in order. Rate limits and service outages can both trigger a switch. The model that answers determines the price.
- Helicone [H] can try another provider on a 429 or 503 while keeping the model ID the same.

To see which provider served the request, search [ZenMux Request Logs](https://zenmux.ai/docs/guide/observability/logs.html) by request ID. The entry shows the provider, model and cost if Data Services was enabled when the request ran.

ZenMux may skip a provider that’s already unavailable. If you need to know whether a 503 caused a switch, give support the `X-ZenMux-RequestId` value from the response headers.

## Authentication errors, timeouts and input limits

### Upstream authentication and ZenMux API keys

An upstream 401 or 403 can trigger a switch when the provider rejects the credentials or denies access to the model. If ZenMux returns a 403 to your application, check [error.type](https://zenmux.ai/docs/guide/advanced/error-codes.html) to distinguish two common causes.

- access_denied [E] means the ZenMux API key is missing or invalid. ZenMux rejects the request before it reaches either model. Check which key the application actually sent.
- safety_check_failed [E] means an upstream safety policy blocked the content. The application can flag that input for review.

### Gateway and client timeouts

Portkey [T] treats a target timeout as HTTP 408. A fallback rule that includes 408 can send the request to the next target. For streaming requests, the timer stops once the first chunk arrives.

In Cloudflare AI Gateway’s Dynamic Routes, set timeout in milliseconds and retries to the number of retries allowed for each model node. If the model times out or every retry fails, the gateway can follow outputs.fallback to another node [C].

A Cloudflare Rate Limit node can route excess requests to a fallback branch before they reach a provider. That branch can run without an upstream 429 [C].

A client timeout tells you how long the application waited. If the connection closes midstream, the gateway may still be processing the call. Check for a saved result before sending the request again.

### Context length and content filtering

LiteLLM [L] can skip retries and use context_window_fallbacks for an oversized input or content_policy_fallbacks for a policy error. OpenRouter [R] lists both context validation errors and moderation flags as fallback triggers.

Helicone [H] lists HTTP 400 as a failover trigger for context length errors. If both providers enforce the same limit, shorten the input or choose a model with a larger context window.

## The same request in the OpenAI Python SDK

Install the openai package and run this example in the directory containing `release.json`. The SDK sends the ZenMux provider settings through extra_body. Each run makes a new billable request.

```python
import json
import os
from pathlib import Path
from openai import OpenAI

body = json.loads(Path("release.json").read_text(encoding="utf-8"))
client = OpenAI(
    base_url="https://zenmux.ai/api/v1",
    api_key=os.environ["ZENMUX_API_KEY"],
    max_retries=0,
)
result = client.chat.completions.create(
    model=body["model"],
    messages=body["messages"],
    stream=body["stream"],
    extra_body={"provider": body["provider"]},
)
print(result.model, result.choices[0].finish_reason)
print(result.choices[0].message.content)
```

Setting max_retries=0 turns off retries in the Python SDK. ZenMux can still switch providers or models within that one request. If you enable SDK retries, each retry sends the whole request again, including its fallback rule.

## Summary

Choose ZenMux when some requests must stay on GPT and others can switch models. Leave the account default blank and set a provider order for GPT. Add provider.fallback only to requests that can use a different model. The response identifies the model that answered, and the request log identifies the provider.

## FAQ

### Can one request use a different backup from the account default?

Yes. Set provider.fallback on that request. Other calls that omit the field still use the account default.

### Can a ZenMux request name several backup models?

No. ZenMux accepts one backup model per request. If that model fails, ZenMux returns an error to the client.

### Does a wrong answer trigger automatic fallback?

No. A model can finish normally and return an incorrect value. If the application detects a mismatch, it can reject the result or send a new request.

### Which ID does ZenMux support need to trace a failed request?

Use `X-ZenMux-RequestId` from the response headers. The curl example saves it in `headers.txt`. The id in the response body identifies the completion and is used for billing queries.

### Will a second API key resolve a 429?

A second key can help if the first has reached its own limit and the second still has quota. If both keys share an exhausted account or model quota, switching keys won’t help.

### Where can I check what ZenMux charged after a fallback?

Check the Cost column in Request Logs. To look up the charge through the [Get generation API](https://zenmux.ai/docs/api/platform/get-generation.html), pass the id from the response body. Billing data is available through that API 3 to 5 minutes after completion.
