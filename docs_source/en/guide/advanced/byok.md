---
head:
  - - meta
    - name: description
      content: Bring Your Own Key (BYOK)
  - - meta
    - name: keywords
      content: Zenmux, guide, tutorial, BYOK, bring your own key, provider key, API key, routing, fallback
---

# Bring Your Own Key (BYOK)

BYOK lets you add your own API keys from model providers (OpenAI, Anthropic, Azure, Google Vertex, …) to ZenMux. Your requests still go through the same ZenMux API, but ZenMux can serve them with your keys, before or after its own provider endpoints, with automatic fallback.

::: tip Typical uses

- **Use your own quota or discounts**: run requests on a provider account you already pay for.
- **Extra capacity**: add your keys as a fallback when ZenMux's capacity for a provider is busy.
- **Dedicated resources**: route to your own Azure / Amazon Bedrock deployment or your own Google Cloud project.
:::

## Where to Configure

Open the console, go to **API Keys** and select the **BYOK** tab ([zenmux.ai/platform/api-keys?tab=byok](https://zenmux.ai/platform/api-keys?tab=byok)). Every provider that supports BYOK is listed; providers that already have keys show how many.

![BYOK provider list](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/NrVsK2B/byok-provider-list.png)

Click a provider to manage its keys. The page has two sections:

- **Prioritized**: attempted in order, **before** falling back to ZenMux endpoints.
- **Fallback**: tried in order, only **after** attempting ZenMux endpoints.

![Keys of a provider](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/N6remam/byok-provider-detail.png)

Use **View supported models** to see which models the provider serves. In each section:

- the switch on each key turns it on or off (a disabled key is kept but not used);
- drag the handle on the left to change the order keys are tried in;
- click the edit icon to change a key, or to **Delete** it.

## Adding a Key

Click **+ Add Key** in the **Prioritized** or **Fallback** section; the section decides when the key is used.

![Add a BYOK key](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/229LSGF/byok-add-key.png)

| Setting | Description |
| --- | --- |
| Name | Optional, to tell your keys apart. |
| API Key | Your provider credential. Some providers need more, see [Key formats](#key-formats). |
| Always use for this provider | Never fall back to ZenMux endpoints for this provider; takes effect for Prioritized keys. See [Always use for this provider](#always-use-for-this-provider). |
| Models | The models this key serves. **All** by default; pick specific models to limit it. |
| API Keys | The ZenMux API keys this key applies to. **All** by default; pick specific API keys (or **Subscription**) to limit it. |

Click **Save** to add the key.

### Testing a Key

Before saving, click **Test**, choose a model under **Select model to test**, and click **Run Test**. ZenMux sends a small request to the provider with the key and shows the result, for example **Test passed**. The test fails if the provider rejects the key or the key is not in the right format.

![Test a BYOK key](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/IvkvFvJ/byok-test-key.png)

::: tip
Test every key you add. At request time, an invalid key without **Always use for this provider** is skipped silently (see [Invalid keys](#invalid-keys)), so a broken key would otherwise go unnoticed.
:::

## How Requests Use Your Keys

For each provider that can serve the requested model, ZenMux tries credentials in this order:

1. Your **Prioritized** keys for that provider, in list order
2. ZenMux endpoints for that provider
3. Your **Fallback** keys for that provider, in list order

A key only takes part when it is enabled and both its **Models** and **API Keys** settings match the request. Provider selection itself is unchanged: [Provider Routing](./provider-routing.md) still decides which providers are tried and in what order, and BYOK only changes the credentials used for each of them. If the primary model fails and a [fallback model](./fallback.md) is used, your keys apply to the fallback model in the same way.

BYOK works for requests made with both pay-as-you-go and subscription API keys.

### Always Use for This Provider

When a Prioritized key has **Always use for this provider** turned on, requests to that provider are served only with your keys (Prioritized, then Fallback) and never with ZenMux endpoints. Other providers are not affected.

- If your keys fail upstream (rate limits, outages, …), the request moves on to the next provider allowed by your routing, or fails if there is none. It is never retried on ZenMux endpoints for this provider.
- If such a key is invalid (it can't be used at all), the request fails with HTTP 400 `Invalid BYOK key.`.

### Invalid Keys

A key that can't be used at all (for example, it was revoked, was saved for another account, or has a base URL that is not allowed) is skipped, and the request is served by your other keys or ZenMux endpoints. Only keys with **Always use for this provider** turn this into an error (see above).

### Video Generation

For asynchronous video generation, the task is polled with the same key that submitted it. Keep the key valid until the task has finished.

## Key Formats

Most providers only need the provider's API key. A few providers need more:

### Azure and Amazon Bedrock

Besides the **API Key**, enter the **Base URL** of your own resource, so requests go to your deployment.

![Azure BYOK key](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/q0TXzZe/byok-azure-key.png)

For security, the base URL must be an `https://` URL on the provider's official domain, without a port, query string, fragment or user name/password:

| Provider | Allowed hosts |
| --- | --- |
| Azure | `<resource>.openai.azure.com`, `<resource>.cognitiveservices.azure.com`, `<resource>.services.ai.azure.com` |
| Amazon Bedrock | `bedrock-runtime.<region>.amazonaws.com`, `bedrock-runtime-fips.<region>.amazonaws.com` |

A path is allowed, for example `https://my-resource.openai.azure.com/openai`.

### Google Vertex

Paste the JSON key of a Google Cloud **service account** that can call Vertex AI in your project into **Service Account JSON**.

![Google Vertex BYOK key](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/XfvrYPz/byok-vertex-key.png)

- `project_id` is required and must be a valid Google Cloud project ID.
- Only `type`, `project_id`, `private_key_id`, `private_key`, `client_email` and `client_id` are used; other fields in the JSON are ignored.

## Billing

When your key serves a request, the provider bills that usage to your provider account. ZenMux charges a platform service fee for BYOK requests, currently **0%**, so requests served by your keys cost you nothing on ZenMux.

Requests served by ZenMux endpoints (for example, when your Prioritized keys fail and the request falls back to them) are billed as usual.

## Security

- Keys are encrypted when you save them and are never shown again in plaintext; the console only displays a masked version.
- ZenMux sends your key only to that provider's official endpoint, or to the base URL you configured within the allowed domains above.

## Viewing BYOK Usage

In the [request logs](https://zenmux.ai/platform/logs), the `byok` field of each request shows whether it was served by one of your keys (`true`) or by ZenMux endpoints (`false`).

## FAQ

### Why wasn't my key used?

Check that:

- the key is turned on in the key list;
- its **Models** setting includes the requested model, and its **API Keys** setting includes the API key you call with;
- the key passes **Test** (an invalid key without **Always use for this provider** is skipped);
- the provider serves the model (see **View supported models**) and is allowed by your [Provider Routing](./provider-routing.md).

### Does BYOK change the API I call?

No. You call the same ZenMux endpoints with the same ZenMux API key; only the credentials used upstream change.
