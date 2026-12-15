# OpenAI API Fallback Configs: Four Gateway Examples

When an OpenAI request fails, an AI gateway can keep your app running in two ways: it can send the request to another provider of the same model, or switch to a backup model. If you want both without running a gateway yourself, use ZenMux. You keep the OpenAI SDK, and GPT-6.2 Sol is served by both OpenAI and Azure at the same price, so Azure can answer when OpenAI cannot. If both fail, ZenMux calls the backup you name in provider.fallback. Below are settings you can copy for ZenMux, LiteLLM, Prisma AIRS AI Gateway (formerly Portkey) and OpenRouter, with the point at which each one stops and returns an error.

Configuration details were checked on December 4, 2026.

## Which errors trigger fallback?

The table shows what makes each platform switch and where it stops, using the settings below. If the gateway itself rejects your key, switching will not help, so check that key first.

| Platform | When it switches | What it tries | Where it stops |
|---|---|---|---|
| ZenMux | 5xx errors, timeouts, rate limits, 401/403, 404, or no provider left to try | Gateway tries other providers of the same model (OpenAI and Azure for GPT-6.2 Sol), then one backup model; SDK retries disabled here | Backup fails: return an error |
| LiteLLM | Any call that still fails after its retries; context-length and content-policy errors can have their own backups | One retry per model group, if the error can be retried | Switches once, then returns the result or an error |
| Prisma AIRS AI Gateway (Portkey) | 429 or 503 from the provider, if you have set a backup model | Two more attempts in the example below | The configured route or backup fails: return an error |
| OpenRouter | Model errors, including rate limits, downtime, context-length errors and moderation-related failures | Tries the models in your list in order, and other hosts of the same model | Last listed model fails: return its error |

Fallback references: [ZenMux](https://zenmux.ai/docs/guide/advanced/fallback.html), [LiteLLM](https://docs.litellm.ai/docs/proxy/reliability), [Prisma AIRS](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/add-llm-integration/configure-model-provisioning), and [OpenRouter](https://learn.openrouter.ai/courses/control-routing/model-fallbacks).

Three terms are easy to mix up. A retry sends the request to the same target again. Provider failover keeps the model but uses another company that serves it, such as Azure instead of OpenAI. Model fallback switches to a different model.

## ZenMux: set one backup in an OpenAI SDK request

Install the OpenAI Python SDK. Set ZENMUX_API_KEY, PRIMARY_MODEL and BACKUP_MODEL in the server environment. Both model variables need full ZenMux model IDs that your account can use, for example openai/gpt-6.2-sol as the primary and anthropic/claude-sonnet-5.5 as the backup. Choose a backup that accepts the same input and parameters.

```python
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["ZENMUX_API_KEY"],
    base_url="https://zenmux.ai/api/v1",
    max_retries=0,
    timeout=15.0,
)
response = client.chat.completions.create(
    model=os.environ["PRIMARY_MODEL"],
    messages=[{"role": "user", "content": "Summarize: the meeting is Friday."}],
    extra_body={"provider": {"fallback": os.environ["BACKUP_MODEL"]}},
)
print(response.model)
print(response.choices[0].message.content)
```

The code sends one request, and response.model tells you which model answered. The backup named in the request takes priority over the Default Fallback Model in the console, which you can set once for everything else. If the backup also fails, ZenMux returns an error. max_retries=0 turns off the SDK's own retries so that only the gateway handles failures. timeout is how long your app waits.

You do not need to configure the switch between OpenAI and Azure. ZenMux checks provider health in real time, starts with the healthy provider that has the lowest first-token latency, and moves to the other if it fails or runs out of capacity. Because both charge the same for [GPT-6.2 Sol](https://zenmux.ai/openai/gpt-6.2-sol), this step does not change your price. If you prefer a fixed order, set it with [provider routing](https://zenmux.ai/docs/guide/advanced/provider-routing.html).

Only when no provider of the main model can answer does the [ZenMux fallback](https://zenmux.ai/docs/guide/advanced/fallback.html) send the same request to the backup. Check that the backup has a large enough context and supports the same tools and output format.

## LiteLLM: configure retries and model-group fallback

LiteLLM suits teams that run their own gateway and keep their own provider accounts. Install the proxy package with pip install 'litellm[proxy]'. Save this as config.yaml, replace the uppercase model placeholders with native OpenAI and Anthropic model IDs, and set both provider keys in the environment.

```yaml
model_list:
  - model_name: primary
    litellm_params:
      model: openai/PRIMARY_MODEL_ID
      api_key: os.environ/OPENAI_API_KEY
  - model_name: backup
    litellm_params:
      model: anthropic/BACKUP_MODEL_ID
      api_key: os.environ/ANTHROPIC_API_KEY
router_settings:
  num_retries: 1
  max_fallbacks: 1
  timeout: 15
  fallbacks:
    - primary: [backup]
```

Start the proxy with litellm --config config.yaml and send Chat Completions requests using model="primary". If the proxy can be reached from outside, protect it with its own key. primary and backup are only local names; the real models are set in litellm_params.model.

After a 503, for example, LiteLLM retries primary once and then moves to backup. It may skip a step if the error cannot be retried or a deployment is cooling down. max_fallbacks limits how many times it can switch groups, and timeout applies to each call. If long inputs need a model with more context, add context_window_fallbacks.

## Prisma AIRS AI Gateway (Portkey): set retry and model fallback

Palo Alto Networks now documents the managed Portkey service as Prisma AIRS AI Gateway. In Strata Cloud Manager, add the relevant LLM integrations and workspace virtual keys. This [example from its documentation](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs/create-a-gateway-config) splits requests between two targets and retries twice on 429 or 503. Replace the virtual-key placeholders before you save it:

```json
{
  "strategy": {"mode": "loadbalance"},
  "targets": [
    {"virtualKey": "<workspace_virtual_key_1>", "weight": 50},
    {"virtualKey": "<workspace_virtual_key_2>", "weight": 50}
  ],
  "retry": {"attempts": 2, "onStatusCodes": [429, 503]}
}
```

For a different backup model, choose it in [Model Provisioning](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/add-llm-integration/configure-model-provisioning); it takes over when the provider returns 429 or 503. Save and commit the config, then attach its `pc-` ID to the request or gateway API key. The gateway key and workspace virtual key are separate credentials. Retries and the backup model are set in two different places, so test them together after saving.

## OpenRouter: list your models in order

Send this JSON body to POST https://openrouter.ai/api/v1/chat/completions with Authorization: Bearer followed by the OpenRouter key and Content-Type: application/json. Replace both placeholders with full OpenRouter model IDs.

```json
{
  "models": ["PRIMARY_FULL_MODEL_ID", "BACKUP_FULL_MODEL_ID"],
  "messages": [
    {"role": "user", "content": "Summarize: the meeting is Friday."}
  ],
  "stream": false
}
```

OpenRouter tries the models in order. If the first fails, it moves to the second; if the last one fails, you get an error. Separately, it can also switch hosts for the same model. The model field in the response shows which model answered, and you pay that model's price.

The models list only sets the order of models. Retries from your own app are separate, so decide how many you want and how long to wait between them. With the OpenAI SDK, pass models through extra_body and set max_retries yourself.

## Test before you go live

Test three cases: the main model answers, the main model fails and the backup answers, and both fail. Do this in a test environment with a simulated error, and check the logs to see which model answered and what error came back.

Set one time limit for the whole request, including every retry and wait, and decide what your app shows if everything fails. If a streamed answer breaks off halfway, keep the text the user has already seen. If the request also writes data or calls outside tools, check what has already happened before you send it again.

If your app depends on OpenAI models and you do not want to run a gateway, start with the ZenMux example above. It keeps GPT-6.2 Sol available through two companies, and one line in the request adds a backup from a third. With [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) on, calls affected by upstream failures or high latency can also earn [compensation credits](https://zenmux.ai/docs/guide/observability/insurance.html), which arrive the next day. If you would rather run the gateway and hold the provider accounts yourself, start from the LiteLLM example instead. To compare hosted and self-hosted gateways, see the [managed and self-hosted gateway guide](https://zenmux.ai/blog/best-litellm-alternatives-in-2026-managed-and-self-hosted-options).
