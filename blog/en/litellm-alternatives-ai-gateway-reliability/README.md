# AI Gateway Stability Checklist for LiteLLM Alternatives (2026)

English | [日本語](README.ja.md)

When testing LiteLLM alternatives, simulate a provider outage and check for missed or duplicate tasks. ZenMux handles provider switching while your application keeps its classifier and assignment rules. If both gateways accept the same OpenAI-compatible request and model ID, you can [connect to ZenMux](https://zenmux.ai/docs/guide/quickstart.html) by changing base_url and the API key.

*Updated December 16, 2026.*

## AI Gateway Health Checks

A gateway can pass every health check and still leave a ticket unassigned. In staging, connect test queues to the same classifier, parser and assignment rules you use in production. Copy the checklist into a GitHub issue and run it once on each gateway.

### Two test tickets

Send two separate requests. Use the first line as the instruction for both. For each request, append the text after invoice: or login: and omit the label. Give each ticket a new ID and keep the expected answer out of the prompt.

```text
Return exactly one category: billing or access.
invoice: I need a copy of last month's invoice.
login: My sign-in link expired before I could use it.
```

The invoice request belongs in billing and the expired sign-in link belongs in access. A broken classifier that always returns the same category can get one ticket right by chance. Using both tickets catches that error.

- [ ] For a self-hosted gateway, check the worker’s readiness endpoint. For an external service, check the relevant component on its status page.
- [ ] Submit both tickets through the application worker with a dedicated test API key. The model calls may incur charges.
- [ ] Search both queues by ticket ID. Each ID should appear once in the correct queue and never in the other.

LiteLLM’s /health/readiness checks worker readiness without calling a model. The /health endpoint can send a billable request to each deployment, so use the readiness endpoint for frequent probes.

Use these health checks and settings to test each gateway from the application.

| Document | What to check |
|---|---|
| ZenMux · Quick Start | OpenAI SDK base_url, API key and full model ID |
| LiteLLM · Health Checks | Worker readiness at /health/readiness and deployment checks at /health |
| Bifrost Deployment Requirements | GET /health and checks on the config, log and vector stores |
| Portkey Status | AI Gateway component status and a test call to api.portkey.ai |
| Kong · AI Proxy Advanced: Health check and circuit breaker | Upstream health checks and circuit breaker settings |
| Cloudflare · Getting started | Account ID, cf-aig-gateway-id and a test request |
| Vercel Status · AI Gateway | AI Gateway component status and a client request |

## Failover Tests

Disable automatic retries in the client so you can see how the gateway handles a failure. Use a new ticket ID for each run. Test provider switching first, then allow a change of model.

### A. Switch providers and keep the same model

Choose a model available from two approved providers. In a dedicated ZenMux test account, clear the global fallback model and omit provider.fallback from the request. Use [provider routing](https://zenmux.ai/docs/guide/advanced/provider-routing.html) to set the order of the two providers.

- [ ] Test each provider separately with the same input. Both should return the expected category.
- [ ] Restore the provider order. During a planned failover drill, trace the first provider’s failure and the second provider’s response to the same gateway request.
- [ ] Match the returned model ID to the requested ID and verify that the application assigned the ticket to the right queue exactly once.

If the log identifies only the final provider, mark the switch as unverified. The gateway could have selected that provider on the first attempt.

### B. Retry with a backup model

Set provider.fallback to the full ID of a [backup model](https://zenmux.ai/docs/guide/advanced/fallback.html). An upstream timeout can trigger fallback once the eligible providers for the primary model have failed. If ZenMux rejects the caller’s API key, the request stops before either model receives it.

- [ ] After a qualifying failure, check that the response identifies the backup model and the parser accepts the expected category.
- [ ] Simulate a failed backup response in the app test. Check that the ticket stays unassigned and available for retry.

ZenMux returns an error if the backup also fails. Any further attempt comes from the application or its client library.

These settings determine which providers or models the gateway can try next.

| Document | What to check |
|---|---|
| ZenMux · Provider Routing · Fallback Mechanism | Provider order, provider.fallback and the account default |
| LiteLLM · Fallbacks (Provider Failover) | Primary model group and ordered backup groups |
| Bifrost · Retries & Fallbacks | Retry policy per provider, backup providers and their model IDs |
| Portkey · Fallbacks | Fallback strategy, status codes and target order |
| Kong · AI Proxy Advanced | Priority tiers across model groups |
| Cloudflare · Model aliases | Default order and fallback models in the alias pool |
| Vercel · AI Gateway Provider Routing and Fallbacks | Provider preference (order) and permitted providers (only) |

## Rate Limit Tests

[ZenMux Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) has no default platform rate or concurrency limit. Create two test keys, A and B. Turn on Enable Limits for A, set a low RPM Limit (requests per minute) and keep B’s settings unchanged.

- [ ] Disable automatic client retries. Send requests with A, each with a new ticket ID. Stop at the first HTTP 429 or when you reach the test budget, whichever comes first.
- [ ] If A receives a 429, submit a new ticket with B using the same model in the same rate limit window. Check whether the application assigns it correctly.
- [ ] Once A has capacity again, retry the rejected ticket once with its original ID. Check for a single assignment across both attempts.

A [429 response](https://zenmux.ai/docs/guide/advanced/error-codes.html) can come from ZenMux or an upstream provider. Compare A’s request count with its RPM Limit and check tokens per minute (TPM) as well. If both keys slow down, check whether the provider applies a shared quota.

The scope of a limit varies by gateway. Use these settings to identify which requests share a counter.

| Document | What to check |
|---|---|
| ZenMux · Pay As You Go | Per-key Enable Limits, RPM Limit and TPM Limit |
| LiteLLM · Rate limits · Shared state across proxy workers | Per-key counters and shared Redis state across workers |
| Bifrost · Virtual Keys | Per-key request and token limits and their reset intervals |
| Portkey · Enforce Budget Limits and Rate Limits for Your API Keys | Request or token limits for Enterprise and eligible Pro accounts |
| Kong · AI Rate Limiting Advanced | Token usage returned by the provider and the configured limit |
| Cloudflare · Rate limiting | Request count and fixed or sliding window |
| Vercel · AI Gateway Rate Limits | Lower per-model limits on the free tier and upstream limits on both tiers |

## AI Gateway Request Logs

Start with the application’s ticket ID. One ticket can generate several gateway requests, so record a separate attempt ID for each submission.

- [ ] Find the assignment or rejection in the application log. Match each attempt ID to the gateway request ID. On ZenMux, capture `X-ZenMux-RequestId` from the response headers.
- [ ] Look up the request in [ZenMux Request Logs](https://zenmux.ai/docs/guide/observability/logs.html) and compare the model, serving provider and latency with the application record. [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) enables access to request and response details.
- [ ] For Pay As You Go billing, save the generation ID returned by the API. Use it to [look up the charge](https://zenmux.ai/docs/api/platform/get-generation.html) 3 to 5 minutes after the request finishes.
- [ ] Have the on-call engineer repeat the lookup using their usual incident permissions and a ticket ID with customer details removed.

For example, an HTTP 200 response containing Billing department will fail a strict parser that accepts only `billing` or `access`, so the assignment log should show a rejected label.

The following records help trace an individual request across the gateway.

| Document | What to check |
|---|---|
| ZenMux · Request Logs · Data Services · Get generation | Request ID, provider, request details and billing by generation ID |
| LiteLLM · Spend Tracking | Request cost, model and key attribution |
| Bifrost · Built-in Observability | Provider, model, token usage and latency |
| Portkey · Fallbacks | Config ID for all requests under a policy and Trace ID for one request’s attempts |
| Kong · AI Gateway logs | Data plane log location and severity level |
| Cloudflare · Logging | Timestamp, provider, status, duration and cost |
| Vercel · AI Gateway Request Logs · AI Gateway | Provider attempts, latency, usage and cost |

## Rollback Test

During a rollback, new requests return to the previous gateway while the replacement finishes work already in progress. Give each in-flight task one owner throughout the switch.

- [ ] Save the previous endpoint, secret reference, model mapping and routing policy together. Check database compatibility before restarting an older worker.
- [ ] Agree on a rollback trigger before the drill. For example, roll back if a provider outside the approved list handles a request.
- [ ] Start a request on the new gateway. While it runs, switch incoming traffic back to the original gateway and submit a second request with a different task ID.
- [ ] Confirm that the new gateway handled the first request and the original gateway handled the second. Check for exactly one result per task ID at the expected destination.

Fix any missed or duplicate assignments before increasing traffic.

For Kong, run deck gateway diff against the saved configuration before using deck gateway sync. A sync can delete resources missing from the file within the selected scope.

These settings identify the route to restore and the dependencies it needs.

| Document | What to check |
|---|---|
| ZenMux · Quick Start · Provider Routing · Fallback Mechanism | Previous base_url, key reference, model ID, provider order and default fallback |
| LiteLLM · Blue/Green Deployment | Traffic reversal, in-flight requests and database schema compatibility |
| Bifrost Deployment Requirements | Image version, storage backups and encryption key reference |
| Portkey · Configs | Previous Config ID in x-portkey-config |
| Kong · deck gateway dump · diff · sync | Exported configuration, proposed changes and sync scope |
| Cloudflare · Using a dynamic route | Previous dynamic route name in the model field |
| Vercel · AI Gateway Provider Routing and Fallbacks | Previous order and only settings in providerOptions.gateway |

## Summary

Choose ZenMux if you want the platform to handle provider failover while your application keeps its existing classification and routing logic. Before moving traffic, verify that a backup can produce an answer the application accepts and that a rollback completes each pending task exactly once.

## FAQ

### Can a health check run without an API key?

Yes. LiteLLM’s /health/readiness accepts unauthenticated requests by default. A ZenMux inference request requires a valid ZenMux API key.

### Can the backup model return a different label format?

Yes, if the application converts the label before validation. A strict parser that accepts only `billing` or `access` rejects any extra text.

### Does a second API key guarantee independent capacity?

Not necessarily. ZenMux lets you set independent RPM and TPM limits for each key. Both keys can still draw on the same organization balance or share an upstream provider’s quota.

### Which ID should support share with engineering?

Share the ticket ID. The engineer can use the application’s attempt history to find each gateway request ID.

### What if the client times out during assignment?

Search the destination queue by ticket ID before retrying. The worker may have completed the assignment while the client was waiting.

### When can the old worker stop?

Stop it once it receives no new requests and every outstanding task has finished or passed to another worker.
