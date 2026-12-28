# OpenRouter Alternatives for Production: 7 API Gateway Checks (2026)

If you’re moving a production app off OpenRouter, ZenMux lets you trace latency and cost for each API call. The request log identifies the provider that handled the call. With the generation ID, developers can retrieve the time to first token, generation time and itemized charges together. These seven checks cover routing, performance and spending controls.

*Updated December 16, 2026. Live model calls incur API charges. Prices are in USD.*

[Bash test script](../../examples/blog/openrouter-alternatives-production-checklist/)

## Set up the test account and requests

Start a fresh Bash session in an empty private directory with curl 7.55.0 or later and jq 1.6 or later. Load a [ZenMux Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) key into `ZENMUX_API_KEY` and run the blocks in order in the same shell.

For the provider tests, use a dedicated staging account where you have permission to enable [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html). Turn it on to inspect request details and use synthetic prompts throughout. Leave the global fallback unset so that only check 1 can switch models.

```bash
umask 077
: "${ZENMUX_API_KEY:?Load a staging key}"
base=https://zenmux.ai/api/v1
chat="$base/chat/completions"
detail="$base/management/generation"
model=openai/gpt-4.1-mini
backup=google/gemini-2.5-flash
body=$(jq -nc --arg m "$model" '{
  model:$m, messages:[{role:"user",content:"Reply with only READY."}]
}')
```

Define `probe` once. Its first argument names the output files, the second names the variable holding the key and the third supplies the JSON body. The function prints the HTTP status and any error type the gateway returns.

```bash
probe() {
  local name=$1 keyvar=$2 data=$3
  shift 3
  local status
  rm -f "$name.json" "$name.headers" "$name.part" || return 1
  status=$(curl -q -sS "$chat" -H @- -H 'Content-Type: application/json' \
    -d "$data" "$@" -D "$name.headers" -o "$name.part" \
    -w '%{http_code} %{time_total}' <<<"Authorization: Bearer ${!keyvar}") ||
    return 1
  mv "$name.part" "$name.json" || return 1
  printf '%s status=%s elapsed_seconds=%s\n' \
    "$name" "${status%% *}" "${status#* }"
  awk 'tolower($1)=="x-zenmux-requestid:" {
    sub(/\r$/, "", $2); print "request_id=" $2
  }' "$name.headers"
  jq '{id,model,answer:.choices[0].message.content,
       finish:.choices[0].finish_reason,error:.error.type}' "$name.json"
}
```

The example pairs GPT-4.1 mini with Azure in check 3. If you change the primary model, look up its provider slug in the [model catalog](https://zenmux.ai/models) and replace `:azure` in that check.

### Three ways to measure response time

The client measures the full round trip. ZenMux reports how long it took to produce the first token and how much time the rest of the response took.

| Metric | Source | What it measures |
|---|---|---|
| Client round trip | curl time_total | Seconds from the start of the transfer to the end of the response |
| Time to first token | ZenMux latency | Milliseconds until the first token |
| Generation time | ZenMux generationTime | Milliseconds from the first token to completion |

For a queued task, start the application timer at enqueue time and stop it when the validated result reaches the caller. That interval includes the wait before curl starts.

## Routing and reliability

### 1. Test automatic model fallback

Set Gemini 2.5 Flash as the [fallback model](https://zenmux.ai/docs/guide/advanced/fallback.html) for this request. ZenMux can switch to Gemini if the upstream service times out, rate-limits the request or returns an HTTP 502 or 503 error. If Gemini also fails, ZenMux returns an error.

```bash
payload=$(jq -c --arg b "$backup" '.provider={fallback:$b}' <<<"$body")
probe route ZENMUX_API_KEY "$payload"
```

- [ ] During a controlled test, confirm that the primary failed on this request and the response reports `google/gemini-2.5-flash`, `READY` and a finish reason of `stop`.
- [ ] Send a representative task directly to Gemini and run its output through the application's production parser.

If GPT-4.1 mini answers, the fallback path remains untested. For a 401 or 403, check who rejected the credentials. An upstream authentication failure can trigger fallback. An invalid ZenMux key stops the request at the gateway.

### 2. Measure latency under load

Set `DEADLINE_SECONDS` to the application's request timeout in seconds, using a value greater than zero. The command saves the one-word reply and generation ID in `timing.json` and the response headers in `timing.headers`.

```bash
: "${DEADLINE_SECONDS:?Set a positive timeout in seconds}"
probe timing ZENMUX_API_KEY "$body" --max-time "$DEADLINE_SECONDS" &&
jq -e 'select(.id and .choices[0].finish_reason=="stop" and
  .choices[0].message.content=="READY") | .id' timing.json
```

- [ ] Use your staging load tester to replay typical inputs at the expected concurrency. Give each worker a separate output directory so it cannot overwrite another worker's files.
- [ ] Divide the number of tasks that passed validation on time by all submitted tasks, including failures and timeouts. Compare the result with your service target.

A curl timeout counts as a missed deadline. Keep the successful `READY` response in `timing.json` for checks 5 and 6 and run the load test in a separate directory.

### 3. Check how traffic splits across providers

Append `:azure` to the model ID to [pin the provider](https://zenmux.ai/docs/guide/advanced/provider-routing.html). Run this request and the unrestricted request in check 2 under the same load and timeout.

```bash
pinned=$(jq -c '.model += ":azure"' <<<"$body")
probe pinned ZENMUX_API_KEY "$pinned" --max-time "$DEADLINE_SECONDS"
```

- [ ] Search [Request Logs](https://zenmux.ai/docs/guide/observability/logs.html) for the `X-ZenMux-RequestId` in `pinned.headers` and verify that Azure handled the pinned call.
- [ ] Group unrestricted calls by serving provider and flag any provider outside the application's allowed list.

With an ordered route, the first healthy provider can receive every request. If a gateway uses explicit weights, compare each provider's share of repeated calls with its configured weight.

## Spending limits, billing and API keys

### 4. Test a spending limit with two keys

Load a test key that has reached its `Credit Limit` into `CAPPED_KEY`. Keep `ZENMUX_API_KEY` active with enough credit for the same request. Both keys need access to GPT-4.1 mini. On ZenMux, `Credit Threshold (%)` triggers an email alert, while `Credit Limit` blocks further spending.

```bash
: "${CAPPED_KEY:?Load the staging key at its credit limit}"
probe capped CAPPED_KEY "$body"
probe control ZENMUX_API_KEY "$body"
```

- [ ] Verify that ZenMux rejects the capped key. Record the actual HTTP status and error type, as ZenMux specifies no unique code for this limit. Check the key's limit and expiry date. For an organization key, also check the member allowance and shared balance.
- [ ] The ordinary key should still receive `READY` with a finish reason of `stop`.

If a customer has several keys, try a second key assigned to that customer. With independent limits, the second key can keep spending after the first reaches its cap.

### 5. Match the charge to the request

Wait 3 to 5 minutes after the successful call in check 2 for billing data to appear. Pass the `id` from `timing.json` to [Get Generation](https://zenmux.ai/docs/api/platform/get-generation.html) with the same Pay As You Go key.

```bash
rm -f generation.json &&
gid=$(jq -er 'select(.choices[0].finish_reason=="stop" and
  .choices[0].message.content=="READY") | .id | strings |
  select(length>0)' timing.json) &&
curl -q -fsSG "$detail" -H @- --data-urlencode "id=$gid" \
  -o generation.json <<<"Authorization: Bearer $ZENMUX_API_KEY" &&
jq -e --arg id "$gid" 'select(.generationId==$id) |
  {generationId,model,latency,generationTime,nativeTokens,
   credits:.usage}' generation.json
```

- [ ] Match `generationId` and `model` to `id` and `model` in `timing.json`. Compare the prompt and completion counts in `nativeTokens` with the counts in the original `usage` object.
- [ ] Use the request ID from `timing.headers` to find the same call in the logs. Check the timestamp, key and serving provider.

In the Chat Completions response, `usage` contains token counts. In Get Generation, `usage` is the charge in Credits. The command labels that value `credits`.

### 6. Verify token prices and top-up fees

For [GPT-4.1 mini](https://zenmux.ai/openai/gpt-4.1-mini) on ZenMux, OpenAI and Azure both charge $0.40 per million uncached input tokens, $0.10 per million cached input tokens and $1.60 per million output tokens. Read the line items from the `generation.json` file saved in check 5.

```bash
jq -e --arg id "$gid" 'select(.generationId==$id) |
  .ratingResponses.ratingDetails[] |
  {feeItemCode,rate,originAmount,discountAmount,billAmount}' generation.json
```

- [ ] Convert each rate to the same per-million unit and compare it with the provider's price on the request date. Check the original amount, discount and final charge for each item.
- [ ] Check the service fee on the top-up receipt separately. As of December 16, 2026, ZenMux waives its standard 5% top-up service fee.

The short `READY` prompt may produce no cache hits. To verify the $0.10 rate, look up a generation where `nativeTokens.prompt_tokens_details.cached_tokens` is greater than zero.

### 7. Rotate an API key

Load two disposable staging keys with the same model permissions into `OLD_KEY` and `NEW_KEY`. Run `probe replacement NEW_KEY "$body"` first. Once the new key returns `READY`, switch the staging web process and scheduled worker to it. Check the old key's Last Used time, disable it and allow up to three minutes for the change to take effect.

```bash
: "${NEW_KEY:?Load the replacement key}"
: "${OLD_KEY:?Load the old test key}"
probe replacement NEW_KEY "$body"
probe retired OLD_KEY "$body"
```

- [ ] Verify that the new key still returns `READY` and the old key fails authentication.
- [ ] Run a scheduled job in staging and look up its request in the logs. The worker should use the new key even if it loads credentials separately from the web process.

## Documentation for seven API gateways

The numbers in the table match the checks above. Each row names the documentation to consult when running the same workload on a different gateway.

| Gateway | 1. Fallback | 2 & 3. Timing and routing | 4. Spending limits | 5 & 6. Logs and prices | 7. Key controls |
|---|---|---|---|---|---|
| ZenMux | Fallback Mechanism | Request Logs, Provider Routing | Pay As You Go | Get Generation, Pricing and Fees | Pay As You Go |
| LiteLLM | Fallbacks | Router, Spend Tracking | Virtual Keys | Spend Tracking, Custom LLM Pricing | Virtual Keys |
| Portkey | Fallbacks | Request Timeouts, Load Balancing | API Key Limits | Logs, Cost Management | API Key Rotation |
| Vercel AI Gateway | Provider Routing and Fallbacks | Request Logs, Provider Routing | Budgets | Request Logs, Pricing | Authentication and BYOK |
| Cloudflare AI Gateway | Dynamic Routes | Logging, Dynamic Routes | Policies | Logging, Unified Billing | Authenticated Gateway |
| Bifrost | Retries & Fallbacks | Built-in Observability, Provider Routing | Virtual Keys | Built-in Observability, provider invoice | Virtual Keys |
| TrueFoundry | Virtual Models | Request Logging, Virtual Models | Budget Limiting | Request Logging, Cost Tracking | API Keys |

If you bring your own provider key, the upstream provider may bill you directly. Use the identifier on its invoice to trace a charge and keep the gateway request ID for the routing lookup.

## Summary

Compare the on-time completion rate and total cost for the same set of tasks on each route. Even at identical token rates, providers can charge different amounts if one serves more input from cache. To trace that difference back to individual calls, choose ZenMux. When you compare a fixed Azure route with automatic routing for GPT-4.1 mini, the ZenMux logs identify the provider for each call and the billing details show what you paid for cached input.

## FAQ

### Can I run all seven checks for free?

No. Live completions consume Credits, including the successful control calls in the spending and key rotation tests.

### Which ID should I send to ZenMux support?

Send the `X-ZenMux-RequestId` value from the saved response headers if available. Use the `id` in `timing.json` to retrieve generation details.

### Can I repeat the fallback test safely?

Yes. This prompt asks for a one-word reply and calls no external tools. Each new completion can incur a charge.

### Why does the app feel slow when the gateway responds quickly?

The app may queue the task before sending it or spend time checking the output after the response arrives. Compare the enqueue and dispatch times, then measure the interval from receipt to delivery.

### Does the first HTTP byte mark the first generated token?

No. The first byte can belong to a response header. ZenMux reports time to first token in `latency`.

### Why are the billing fields missing from Get Generation?

Subscription keys provide usage data without the billing breakdown. For a Pay As You Go call, wait 3 to 5 minutes after completion and repeat the lookup with the original key and generation ID.
