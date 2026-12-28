# AI Gateway Rate Limit Scorecard for 429 Retries, API Keys and Provider Failover

English | [日本語](README.ja.md)

ZenMux lets you cap traffic by API key and switch providers without changing models. If one provider runs out of capacity, ZenMux automatically tries another eligible provider. When a model hits a rate limit, you can also have ZenMux retry with a backup model.

*Updated December 16, 2026.*

## AI Gateway Rate Limit Comparison

The scorecard compares how five gateways handle upstream rate limits, distribute requests across keys and switch providers. The last two columns cover self-hosting and the role of Redis in each setup.

| Gateway | 429 retries | Key distribution | Provider failover | Self-hosting | Redis state |
|---|---|---|---|---|---|
| ZenMux | ◎ Model fallback (ZF) | △ Per-key limits (ZK) | ◎ Same model (ZR) | Not needed | Not needed |
| LiteLLM | ◎ Retry count (LR) | ◎ Deployments (LB) | ◎ Model group (LR) | ◎ Docker (LD) | ◎ Cooldowns (LR) |
| Portkey | ◎ Status codes (PR) | ◎ Weighted keys (PB) | ◎ Target order (PF) | ◎ Hybrid (PH) | △ Sessions (PB, PC) |
| OpenRouter | ◎ Model list (OF) | △ BYOK priority (OK) | ◎ Provider list (OP) | Not needed | Not needed |
| Cloudflare AI Gateway | △ General retries (CR) | △ Key alias (CK) | ◎ Same model (CP) | Not needed | Not needed |

◎ The configuration supports the feature. For 429s, this includes retrying with a backup model when a rate limit triggers fallback.

△ Partial support. For example, a key alias lets the application select a key manually.

Not needed: the hosted setup requires no gateway or Redis instance on your side.

The codes in each row refer to these configuration guides.

| Gateway | Code and document title |
|---|---|
| ZenMux | ZF  Fallback Mechanism  · ZK  Pay As You Go  · ZR  Provider Routing |
| LiteLLM | LR  Retries, fallbacks and cooldowns  · LB  Router - Load Balancing  · LD  Quickstart |
| Portkey | PR  Automatic Retries  · PB  Load Balancing  · PF  Fallbacks  · PH  Enterprise Architecture  · PC  Cache Behavior |
| OpenRouter | OF  Model Fallbacks  · OK  BYOK  · OP  Provider Routing |
| Cloudflare AI Gateway | CR  Request handling  · CK  BYOK (Store Keys)  · CP  Multi-provider routing |

Portkey can distribute one workload across several keys by weight. If you want a separate ceiling for each workload, ZenMux lets you set that limit on the key each workload uses.

## API Key Rate Limits and Shared Quotas

A one-sentence preview and a full article translation each use one request. A batch of long articles can exhaust the token allowance while plenty of requests remain.

Requests per minute (RPM) and tokens per minute (TPM) can apply at different levels. Here’s where each service counts usage.

| Limit | What counts | Where to check |
|---|---|---|
| ZenMux RPM | All requests that use the key, across workers | Enable Limits, RPM Limit |
| ZenMux TPM | Tokens across requests that use the key | Enable Limits, TPM Limit |
| OpenAI direct | Requests and tokens for the model or shared model group | Organization and project limits |
| Anthropic direct | Requests, input tokens and output tokens by model class | Organization and workspace limits |

### Setting limits on ZenMux Pay As You Go keys

[ZenMux Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) has no default platform rate or concurrency cap. You can set limits for background jobs independently of interactive traffic.

1. Assign separate keys to interactive requests and background jobs.
2. Turn on Enable Limits for the background key and set RPM Limit, TPM Limit or both. Coordinate dispatch across all workers that share the key.
3. Filter [request logs](https://zenmux.ai/docs/guide/observability/logs.html) by key and time range. With [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) enabled, open the request details to see whether repeated calls sent the same input.

With a 60 RPM key, two workers sending 35 requests each would exceed the limit by 10 in a minute. A shared queue can delay those 10 requests until capacity frees up.

## Spreading Traffic Across Keys

A weighted policy can use two healthy keys at once. With ordered failover, the second key may sit idle until the first fails. The table shows who selects the key in each setup.

| Method | Who selects the key | What to check |
|---|---|---|
| Separate keys by workload | The app assigns a key to each job. | Job, key alias and limit |
| Weighted distribution | The gateway picks a target by weight. | Weight and traffic share per key |
| Ordered failover | The gateway tries the next eligible key after a failure. | Failed key and next key tried |
| Explicit selection | The caller sends a key alias. | Alias and request endpoint |

The five gateways use these settings to select a key or a deployment.

- ZenMux applies the limits on the key the application sends. The application can select a different key for each workload.
- LiteLLM groups deployments under a model name. With simple-shuffle, it can weight deployments by RPM or TPM when no explicit weights are set.
- Portkey can weight several keys for one provider. Sticky sessions keep related calls on the same target.
- OpenRouter tries prioritized bring-your-own-key (BYOK) credentials in order by default. Keys in the Fallback group come after OpenRouter’s own endpoints.
- Cloudflare accepts cf-aig-byok-alias on direct provider passthrough requests. Unified Billing endpoints use the default alias.

If two keys share an organization’s rate limit, both draw from the same allowance. Once the organization reaches that limit, requests with either key get a 429.

## HTTP 429 Retries and Provider Failover

A gateway can try another provider while the original request is still open. If the application receives a 429 and sends the request again, that creates a new call to the gateway.

### Retry settings by gateway

ZenMux can retry with a [fallback model](https://zenmux.ai/docs/guide/advanced/fallback.html) when the primary model hits a rate limit and its eligible providers can’t serve the request. The request setting provider.fallback takes precedence over the account default. If the backup fails, ZenMux returns an error.

If the client receives a [rate_limit error](https://zenmux.ai/docs/guide/advanced/error-codes.html), check the key’s limits before resending. For temporary congestion, reduce the send rate and increase the delay between retries. A provider switch won’t raise a limit set on the key.

LiteLLM uses RateLimitErrorRetries to set the retry count for rate limits. When another deployment in the group is healthy, the router can try it immediately. Otherwise, Retry-After can affect how long the router waits before a retry.

Portkey includes 429 in the default status codes for configured retries. Set use_retry_after_headers to true to honor the provider’s delay. The x-portkey-retry-attempt-count response header reports which retry succeeded.

OpenRouter can try the next model in the models array when the first hits a rate limit. To keep the model fixed, send one model ID and allow backup providers.

Cloudflare lets you set the attempt count, delay and backoff method for upstream failures. Its general retry settings don’t include a selector for HTTP 429.

### Keeping the same model across providers

To keep the model fixed, set model to its full ID and leave the fallback model unset in both the request and the account. Add this [provider routing](https://zenmux.ai/docs/guide/advanced/provider-routing.html) block to a ZenMux Chat Completions request, using two endpoint IDs available for your model.

```json
{
  "provider": {
    "routing": {
      "type": "order",
      "providers": [
        "anthropic/anthropic_endpoint",
        "google-vertex/VertexAIAnthropic"
      ]
    }
  }
}
```

ZenMux tries Anthropic first. If Anthropic lacks capacity and the Google Vertex endpoint can serve the same model, ZenMux switches to that endpoint. With a single eligible endpoint, there’s no second provider to try.

LiteLLM can group OpenAI and Azure deployments under one name. Portkey can try OpenAI first and Azure next. In both setups, the deployment behind each target determines which model version answers.

On OpenRouter, provider restrictions and allow_fallbacks determine which backup providers the gateway may try. Cloudflare’s multi-provider routing can send the request to another provider that serves the same model.

## Self-hosting and shared Redis state

The Redis column distinguishes two uses of shared state. A cooldown tells every instance which deployment to avoid. A session record tells it where to send the next request in a conversation.

You can run LiteLLM in Docker and connect its instances to the same Redis store. When one instance marks a deployment as cooling down, the others skip it until the entry expires (◎). Each process still calculates its error rate from its own traffic.

In a Portkey hybrid deployment, a Redis-compatible store can cache configuration and responses. Sticky sessions use Redis to keep related requests on the same target (△).

With a hosted gateway such as ZenMux, the application still controls when its workers send requests. A shared queue can spread short requests over time and hold longer jobs until enough tokens are available.

## Summary

Choose ZenMux for per-key limits and automatic provider switching without the overhead of running your own gateway. If the application requires a specific model, allow several providers for that model and leave model fallback off. Otherwise, a backup model gives the gateway another option when all those providers are busy.

## FAQ

### Can more API keys raise an organization’s rate limit?

No. All keys subject to the same organization limit draw from the same allowance.

### Why can an app hit TPM while it still has requests left?

RPM counts requests and TPM counts tokens, so a few long requests can use the full minute’s token allowance.

### Does a gateway retry always go to the same provider?

No. ZenMux can switch providers if the first one lacks capacity and another eligible provider serves the same model.

### Can Redis prevent upstream 429s?

No. Workers can share cooldowns through Redis to avoid a busy deployment. The provider still enforces its own limits.

### Can two ZenMux keys have different TPM limits?

Yes. Turn on Enable Limits for each Pay As You Go key and enter a different TPM Limit for each one.

### How can I tell whether ZenMux switched models or providers?

Compare the model ID in the response with the one you sent. Then look up the request ID in the ZenMux logs to see which provider served it. The model ID can stay the same when the provider changes.
