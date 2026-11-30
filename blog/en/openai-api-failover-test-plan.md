# Automatic OpenAI API Failover Test Plan 2026: Gateway Retries and Fallbacks

Before choosing an automatic OpenAI API failover tool, configure its fallback settings in a test environment and check which provider and model handle each request. ZenMux is recommended for engineers using the OpenAI SDK who want to specify a fallback model with one request parameter. Its fallback triggers include 5xx errors, timeouts, rate limits, 401 or 403, and 404. The response’s model field identifies the model that answered.

## OpenAI API Failure Modes a Failover Test Plan Should Cover

A test plan should cover different types of failure. This plan lists six common cases, how they appear in production and the expected handling.

- **Upstream 5xx or outage.** A provider returns 502 or 503, or stops answering. Expected: another provider for the same model, then a fallback model if none is left.
- **Response timeout.** The provider accepts the call but answers too slowly. Expected: the gateway gives up at its timeout and moves on instead of holding the request open.
- **Rate limit (HTTP 429).** The provider rejects the request for volume. Expected: a retry elsewhere or a fallback, depending on how the gateway scopes 429.
- **Authentication failure (401 or 403):** the API key is invalid or lacks permission. Gateways may handle this differently, so check each one separately.
- **Context-window or content-policy errors:** the prompt is too long or rejected. LiteLLM uses separate fallback lists for these two error types, apart from general fallbacks.
- **A** stream fails after it opens. In LiteLLM, if the caller has not received any content, the system retries or moves to a fallback target.

## Gateway Trigger Matrix for Automatic Retries and Fallbacks

Gateway trigger conditions differ. The table lists each one’s triggers, settings, drill approach and pass criteria. Trigger conditions in the matrix follow each gateway's documentation as of November 17, 2026.

| Gateway | Fallback model triggers | Related settings | Drill approach based on the triggers | Pass criteria |
| --- | --- | --- | --- | --- |
| ZenMux | 5xx (502 or 503) or model response timeout; 401 or 403; rate limit reached; invalid model identifier (404); primary model temporarily down; all intelligent-routing candidates failing | provider.fallback per request; Default Fallback Model in Strategy Settings; provider.routing for provider order | Configure provider.fallback, or a provider.routing order list plus a fallback, and track the model field during the run | Answering model in model differs from the requested one; the request log names the provider |
| LiteLLM | After num_retries, any remaining error such as a rate limit error; separate lists for context window and content policy errors | retry_policy per failure kind; fallbacks, default_fallbacks | mock_testing_fallbacks=True on direct Router calls; a real provider error in a non-production environment for the Proxy | Each switch is recorded as a Fallback routing event with its source and target |
| Portkey | Any non-2xx status by default | on_status_codes in the fallback strategy | A primary target that returns a non-2xx status | Every attempt of one request listed under its Trace ID |
| OpenRouter | Any error by default, including context length validation, moderation flags, rate limiting and downtime | models array order; allow_fallbacks for provider fallbacks | A primary entry in models that returns an error | Response body model attribute names the fallback entry |
| Cloudflare AI Gateway | Request errors or predetermined request timeouts | cf-aig-request-timeout; retry count, delay and backoff headers | A short request timeout on the primary step | cf-aig-step above 0 (cf-aig-step:1 means the second model answered) |
| Vercel AI Gateway | Provider unavailability for the same model; model fallbacks when the primary model fails | order and sort in providerOptions.gateway; per-provider timeouts | A per-provider timeout shorter than the provider's response time | Provider metadata returned with the output |

On ZenMux, a response model value different from the requested model indicates that a fallback model was used. The request log identifies the provider. With a provider.routing list, the fallback runs only after all listed providers fail, so a drill can check both provider order and model fallback.

Also check setting priority and model choice. Per-request fallback overrides the account default, so test both configurations. Choose a stable, cost-effective fallback model.

## Step-by-Step Automatic OpenAI API Failover Drill

The following drill tests [fallback models](https://zenmux.ai/docs/guide/advanced/fallback.html) and [provider routing](https://zenmux.ai/docs/guide/advanced/provider-routing.html) on OpenAI-compatible gateways, using ZenMux’s `https://zenmux.ai/api/v1` as an example. For another gateway, use the corresponding settings and pass criteria from the table.

1. **Create a dedicated drill key.** On a Pay As You Go key, turn on Enable Limits and set a credit limit, a credit threshold for an email alert and, if needed, a requests per minute (RPM) and tokens per minute (TPM) limit. Changes to a key can take up to three minutes to apply, so wait before the next step.
2. **Configure the per-request fallback and record a baseline.** Send a request to a valid primary model with provider.fallback set, as below. While the primary answers, the model field shows the primary model; record that value, the latency and the provider shown in the console request logs.

```bash
curl https://zenmux.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $ZENMUX_DRILL_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5",
    "messages": [{"role": "user", "content": "failover drill ping"}],
    "provider": { "fallback": "google/gemini-2.5-flash-lite" }
  }'
```

3. **Monitor the `model` field during the drill.** Count responses whose model is not openai/gpt-5, or check fallback usage in the console logs. A different response model indicates that fallback occurred.
4. **Check the account-wide default.** Set a Default Fallback Model on the Strategy Settings page and send part of the drill traffic without the provider object; any response that falls back should name the global fallback model.
5. **Check setting priority.** Specify different fallback models globally and per request. The system uses provider.fallback first, then Default Fallback Model. With neither set, there is no model fallback. A request with provider.fallback should therefore use its own specified model if fallback occurs.
6. **Check provider order.** Use "type": "order" in provider.routing, fill the providers list in the required format and set a fallback model. For example, anthropic/claude-sonnet-4 can use anthropic/anthropic_endpoint and google-vertex/VertexAIAnthropic. Check each call’s provider in the request log. The fallback model runs only after all listed providers fail.
7. **Close the drill.** Review the run's entries in the console request logs, note how often the fallback fired, then remove or lower the drill key's limits as needed.

## Spend Controls and Logs for Gateway Failover Drills

Drills consume real tokens, so set a budget in advance. On ZenMux, requests are rejected once the drill key reaches its [credit limit](https://zenmux.ai/docs/guide/pay-as-you-go.html). An email alert is sent when usage reaches the percentage set by Credit Threshold. The console shows each call’s cost by model and provider, allowing teams to check individual drill requests.

The fallback model affects drill costs. Expensive flagship models increase emergency spending and are best avoided as routine fallbacks. OpenRouter bills for the model that actually answers, so fallback choice also affects drill costs there.

Logs from repeated drills help reveal trends. If fallback runs too often, check the primary model’s API key configuration, quota and rate-limit settings.

## Summary

ZenMux is recommended for engineers using the OpenAI SDK who want a short, repeatable failover drill. Set a fallback model per request or for the whole account, then use the model field and console logs to confirm which model and provider handled the request. A complete test plan has four parts: list the six failure types to watch for, use a drill key with limits, configure each fallback layer, and check results against each gateway’s triggers and response records.

## FAQ

### Why should failover drills run outside production?

Drills add test traffic and change fallback settings, so run them outside production. For example, testing LiteLLM Proxy fallback requires a real provider error in a non-production environment. On ZenMux, create a separate Pay As You Go key with a credit limit to separate test and live traffic.

### What should a failover drill log record for each run?

Each run should record five items:

- the requested model
- the model that answered
- the provider
- latency
- whether the fallback fired

On ZenMux, the answering model comes from the response model field and the provider from the console request logs, while on Cloudflare AI Gateway the cf-aig-step header gives the step number.

### Can intelligent routing and a fallback model be drilled together?

Yes. Send a request to zenmux/auto, list candidates in model_routing_config.available_models and add provider.fallback. If all candidates fail, the system calls the fallback model. The model field identifies the model used. If it names the fallback rather than a listed candidate, fallback occurred.

### What result counts as a failed failover check?

A check fails when the response shows a model or step other than the expected fallback, or when the call returns an error while a fallback is configured. The failed run's log entry is the evidence to keep for follow-up.

### How often should the failover drill be repeated?

Rerun the drill after changes to models, keys or fallback settings, and on a regular schedule. Keep tracking fallback frequency so it can be compared with the normal baseline.

### Which settings should be checked before a drill on ZenMux?

- the drill key's limits
- the Default Fallback Model in Strategy Settings
- the per-request provider object
