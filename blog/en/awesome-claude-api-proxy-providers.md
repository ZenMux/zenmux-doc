# Awesome Claude API Providers and Proxy Services (2026)

If you want Claude and GPT usage on one Pay As You Go balance, start with [ZenMux](#zenmux). Some Claude API proxies quote a low fee for routing while Anthropic still bills you for tokens. This directory groups 18 ways to access Claude by service type and identifies the account that pays for inference in each case.

*Provider listings and billing terms checked December 16, 2026. Prices are in US dollars.*

## Claude API Providers and Proxy Services by Billing Account

If you already use Claude, the name on your last invoice or top-up receipt can help you find the right section.

- [Direct Claude API access](#direct-claude-api-access) · Anthropic prepaid credits and monthly invoices
- [Cloud platforms](#cloud-platforms-for-claude) · Amazon Bedrock, Claude Platform on AWS, Google Cloud and Microsoft Foundry
- [Claude API gateways](#claude-api-gateways) · ZenMux, OpenRouter, Vercel, Cloudflare and Portkey
- [Self-hosted proxies](#self-hosted-claude-api-proxies) · LiteLLM, Bifrost and Kong
- [Five checks before paying](#five-checks-before-paying-for-a-cheap-claude-api-proxy) · Model version, billing account, token rates, top-up fees and request details

Some gateways appear twice because they offer two ways to pay. With `credits`, the gateway deducts inference costs from your balance. With `BYOK` (bring your own key), the provider bills the account that owns the key.

## Direct Claude API Access

Both options use Anthropic’s Messages API. The payment arrangement determines whether you buy credits in advance or receive an invoice at the end of the month.

### Anthropic Console credits

Anthropic serves Claude directly and deducts the cost of each API call from the organization’s available credits.

`direct` `prepaid` · Claude Console, Billing

### Anthropic monthly invoicing

For organizations with a monthly invoicing agreement, Anthropic totals the account’s usage at the end of each calendar month and issues an invoice.

`direct` `invoice` · Claude Console, Usage and Billing

An organization’s bill can exceed the usage recorded by one application. Anthropic also bills the organization for prompts that members run in the Console playground.

## Cloud Platforms for Claude

Your cloud bill can include both usage charges and marketplace purchases. On AWS and Google Cloud, the service your application calls determines where the Claude charge appears.

### Amazon Bedrock

For on-demand Claude inference, Amazon Bedrock charges the AWS account at the rate for the selected model and endpoint type.

`AWS` `Bedrock` · Amazon Bedrock pricing, Anthropic models

### Claude Platform on AWS

Anthropic calculates the cost by model and feature, applies any negotiated discount and reports the charge to AWS Marketplace in Claude Consumption Units (CCUs).

`AWS` `marketplace` · AWS Cost Explorer for totals, Claude Console for model usage

### Claude Models on Google Cloud

Google bills for Claude on Agent Platform. Anthropic bills for its own Claude service through Google Cloud Marketplace.

`Google Cloud` · Cloud Billing, Agent Platform or Google Cloud Marketplace

### Claude in Microsoft Foundry

Anthropic converts Claude usage charges into CCUs and reports them to Azure Marketplace for inclusion on the Azure invoice.

`Azure` `marketplace` · Azure Cost Management, Marketplace charges

For Claude Platform on AWS and Claude in Microsoft Foundry, one CCU represents $0.01 of spend. Input and output tokens carry different prices, so the same CCU total can cover different amounts of text. To see the split for Claude Platform on AWS, open the model breakdown in Claude Console.

## Claude API Gateways

The eight entries below fall into two groups. The first four draw on gateway credits, and the next four use a key from your model provider.

### ZenMux

ZenMux charges the official token rates for each model and deducts both Claude and GPT usage from one Pay As You Go balance.

`credits` `multi-model` · [ZenMux Request Logs](https://zenmux.ai/docs/guide/observability/logs.html), Provider and Cost

On December 16, 2026, ZenMux listed Anthropic and Google Vertex for [Claude Sonnet 5.5](https://zenmux.ai/anthropic/claude-sonnet-5.5). Both offered standard rates of $2 per million input tokens and $10 per million output tokens. Cache reads cost $0.10 per million tokens.

The model catalog lists the providers available for Sonnet 5.5. To see who handled a particular request, search ZenMux Logs by request ID or filter by API key, model and time. ZenMux records request details when [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) is enabled.

### OpenRouter credits

OpenRouter routes each Claude request to an eligible provider and deducts the cost of inference from the account’s credits.

`credits` · OpenRouter Activity

### Vercel AI Gateway credits

When Vercel supplies the provider credentials, AI Gateway charges the provider’s list price against the team’s credits.

`credits` · Vercel AI Gateway, usage by model

### Cloudflare Unified Billing

Cloudflare deducts Claude inference charges from prepaid Unified Billing credits at provider rates and adds a 5% fee when you buy those credits.

`credits` · Cloudflare AI Gateway, Unified Billing

### Portkey with an Anthropic integration

When a Portkey workspace uses your Anthropic key, Anthropic charges the organization that owns the key for Claude usage.

`BYOK` · Portkey Model Catalog for the integration, Claude Console for usage

### OpenRouter with a provider key

Your provider bills you directly. On Standard and Business, OpenRouter values BYOK usage at list price and charges a 5% fee on the portion above $25,000 each month.

`BYOK` · Provider invoice and OpenRouter billing records

### Vercel AI Gateway with a provider key

On Vercel’s paid tier, the provider bills calls made with your key. A retry that succeeds with Vercel’s credentials draws on AI Gateway Credits.

`BYOK` · AI Gateway Settings, No Fallback to Vercel Keys

### Cloudflare with an Anthropic key

For Anthropic Messages requests, Cloudflare first looks for an Anthropic key in the `x-api-key` header. If it finds none, it checks for a key stored under the `default` alias.

`BYOK` · Cloudflare stored keys and Claude Console usage

On this endpoint, Cloudflare doesn’t accept a bearer token in `Authorization` as an Anthropic key. If no provider credentials match and Unified Billing fallback is enabled, the charge comes out of Cloudflare credits.

## Self-Hosted Claude API Proxies

When you run the proxy yourself, you pay for the infrastructure that hosts it. The account you connect to each deployment pays for Claude inference.

### LiteLLM Proxy with Anthropic

LiteLLM maps a local model name to the Anthropic API, and Anthropic bills the organization that owns the configured key.

`self-hosted` `Anthropic` · LiteLLM model list and Anthropic key owner

### LiteLLM Proxy with Bedrock

When LiteLLM routes a request to Claude on Bedrock, AWS bills the account used to invoke that deployment.

`self-hosted` `AWS` · LiteLLM model list, AWS account and Bedrock region

### Bifrost with Anthropic

Bifrost uses the Anthropic key in its provider configuration, so the associated Anthropic organization pays for the call.

`self-hosted` `Anthropic` · Bifrost provider settings and Claude Console

### Kong Gateway with AI Proxy

Kong’s AI Proxy plugin sends the configured Anthropic key with each chat request, and Anthropic charges the organization that owns it.

`self-hosted` `Anthropic` · AI Proxy configuration, upstream authentication

One LiteLLM alias can point to both the Anthropic and Bedrock deployments above. Calls to that alias can therefore appear on two bills. To locate a charge, identify the deployment LiteLLM selected and the account it used for that call.

## Five Checks Before Paying for a Cheap Claude API Proxy

The $0.10 rate for Claude Sonnet 5.5 covers a million tokens read from cache. To price a complete request, check which other charges apply.

1. Model and endpoint. Check which exact Claude model version the price is for. On a cloud platform, match the quote to the global or regional endpoint your application calls. Some versions have different rates depending on where the request runs.
2. Billing account. Find out who supplies the key that reaches Anthropic. If you supply it, the proxy fee may cover routing while Anthropic charges your organization for input and output tokens.
3. Token category. Suppose employees send the same handbook with different questions. For Sonnet 5.5, writing a five-minute cache entry costs $2.50 per million tokens. A hit brings the rate for the matching text down to $0.10 per million. New questions and replies still incur input and output charges. Batch rates apply to requests submitted through the batch service.
4. Top-up fees. Compare your payment with the credits added to your balance. As of December 16, 2026, ZenMux waives its standard 5% top-up fee for [Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) accounts. The top-up receipt records what you paid, while the request log shows how much each call consumed.
5. Request details. Open a completed call in ZenMux Logs and confirm the model and provider. Click Input Tokens to see cache reads and writes, then hover over Cost for itemized charges and settlement status. For a [Get Generation](https://zenmux.ai/docs/api/platform/get-generation.html) lookup, allow three to five minutes after the call finishes for billing details to appear.

## Summary

To compare Claude API proxies, check what each quote covers. With BYOK, the cost of a Claude request includes both the provider’s token charges and any gateway fee. If your application uses Claude alongside GPT, ZenMux lets you pay for both from one balance. Its request logs show what each call cost and how many input tokens came from cache.

## FAQ

### Does the proxy fee cover Claude inference?

Not always. On ZenMux, the Pay As You Go balance covers Claude inference. If a proxy uses your own Anthropic key, Anthropic bills your organization for the tokens.

### Why are there two AWS entries for Claude?

Amazon Bedrock bills Claude as an AWS service. With Claude Platform on AWS, Anthropic prices the usage and AWS Marketplace collects the charge.

### Can a gateway and a provider both charge for the same call?

Yes. With BYOK, the provider can charge for the tokens while the gateway charges a separate processing fee.

### Who pays for inference if the gateway switches keys?

The account that supplied the credentials for the successful call pays for inference. If Vercel retries with its own keys and succeeds, it deducts the charge from AI Gateway Credits.

### Can a model ID identify the provider that served a Claude request?

No. Several providers can serve the same model ID. If Data Services was enabled for the call, the Provider field in ZenMux Logs identifies the provider that processed it.

### Does a low cache-read price apply to a new question?

No. A cache hit covers the matching prefix of the prompt. The new question adds input tokens and Claude’s reply adds output tokens.
