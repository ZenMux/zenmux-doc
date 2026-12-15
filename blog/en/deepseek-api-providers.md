# DeepSeek API Providers: Model IDs, Prices and One-Key Access

If your app calls DeepSeek as well as GPT, Claude and Gemini, you can use one API key for all of them instead of opening an account with each company. ZenMux is built for this. It covers all four model families, and on December 4, 2026 it offered DeepSeek V4.1 Flash through four providers, three of them at 50% off, with automatic switching if one goes down. OpenRouter also covers all four families, while Together AI and SiliconFlow focus on open-weight models. The table below compares the price, base URL and model ID for V4.1 Flash on each service.

## DeepSeek API connection and price table

Prices are for DeepSeek V4.1 Flash, in US dollars per million tokens, without cache discounts. Each row names the provider route behind the price.

| Service and pricing route | Base URL | Full DeepSeek model ID | Input / 1M | Output / 1M |
|---|---|---|---|---|
| ZenMux — discounted routes (Alibaba Cloud, Baidu, Tencent Cloud) | https://zenmux.ai/api/v1 | deepseek/deepseek-v4.1-flash | $0.075–$0.15 with the current 50% discount | $0.30–$0.60 with the current 50% discount |
| ZenMux — DeepSeek route | https://zenmux.ai/api/v1 | deepseek/deepseek-v4.1-flash | $0.15 off-peak; $0.30 peak | $0.60 off-peak; $1.20 peak |
| OpenRouter — Together route | https://openrouter.ai/api/v1 | deepseek/deepseek-v4.1-flash | $0.30 | $1.20 |
| Together AI — standard serverless | https://api.together.ai/v1 | deepseek-ai/DeepSeek-V4.1-Flash-1017 | $0.30 | $1.20 |
| SiliconFlow — international serverless | https://api.siliconflow.com/v1 | deepseek-ai/DeepSeek-V4.1-Flash | $0.15 | $0.60 |

Live prices: [ZenMux](https://zenmux.ai/deepseek/deepseek-v4.1-flash), [OpenRouter](https://openrouter.ai/deepseek/deepseek-v4.1-flash), [Together AI](https://www.together.ai/models/deepseek-v4-1-flash-1017), and [SiliconFlow](https://www.siliconflow.com/pricing).

ZenMux's DeepSeek route has peak and off-peak prices. Peak periods are 01:00–04:00 and 06:00–10:00 UTC on weekdays, excluding Chinese public holidays. Its routes through Alibaba Cloud, Baidu and Tencent Cloud were 50% off on December 4, 2026, which is half of the DeepSeek route's price at either time of day. The discount is a promotion, and the model page always shows the current price. OpenRouter's price is for the Together route; other hosts charge different prices.

Together's model ID names the 1017 version. The other services use a general model name, so check which version it points to if that matters to you. The SiliconFlow row uses its international address and dollar prices; accounts in other regions and special offers have their own terms.

## Which other models can the same key use?

Price is only half of the decision. If you also need a closed model, check whether the same key reaches it.

| Service | GPT | Claude | Gemini |
|---|---|---|---|
| ZenMux | Yes | Yes | Yes |
| OpenRouter | Yes | Yes | Yes |
| Together AI | Image models only: GPT Image 1.5 and GPT Image 2 | Not listed | Image models only, including Gemini 3 Pro Image |
| SiliconFlow | Not listed | Not listed | Not listed |

Together AI's GPT and Gemini models generate images, so they cannot replace the chat models. Similar names can also mislead: GPT-OSS is OpenAI's open-weight family and Gemma is Google's, and neither is the same as GPT or Gemini.

## ZenMux: DeepSeek with GPT, Claude and Gemini

ZenMux suits products that use DeepSeek for some jobs and Claude, GPT or Gemini for others, because payment and usage stay in one account. Its four V4.1 Flash providers also give you room to trade speed against price. On December 4, 2026, the DeepSeek route returned its first token in 1.13 seconds and ran at 140 tokens per second. Baidu's route took 1.68 seconds and ran at 112 tokens per second, at half the price.

By default, ZenMux picks the healthy provider with the lowest first-token latency and moves to another if it fails. If cost matters more than speed, set the order yourself with [provider routing](https://zenmux.ai/docs/guide/advanced/provider-routing.html). For production, use [Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html): it starts at $5, has no platform cap on requests per minute or concurrency, and lets you limit each key to the models it needs under Supported Models.

The [DeepSeek V4.1 Flash page](https://zenmux.ai/deepseek/deepseek-v4.1-flash) compares the providers by price, latency, throughput and uptime, and shows which inputs and parameters they support. V4.1 Flash was also the most used model on [ZenMux](https://zenmux.ai/analytics) that day, at about 62.9 billion tokens.

## OpenRouter: a shared key with provider selection

OpenRouter also offers DeepSeek, GPT, Claude and Gemini with one key. The table uses its Together route as an example, but prices vary a lot between hosts: on December 4, 2026, V4.1 Flash ranged from $0.05 to $0.45 for input and from $0.20 to $1.80 for output per million tokens. If you need a steady price or version, choose the provider yourself.

Buying credits also costs extra: 5.5% with a $0.80 minimum by standard payment, or 5% with cryptocurrency. Add that to the token price when you compare. ZenMux's top-up service fee is 0% under a [limited-time offer](https://zenmux.ai/pricing/promotions) (checked December 4, 2026).

## Together AI: choose an exact DeepSeek version

Together AI suits teams that want open-weight models and need to choose an exact version. DeepSeek V4.1 Flash 1017 costs $0.30 for input and $1.20 for output per million tokens. A faster version has its own model ID and a higher price.

The table shows the standard address. Requests that must stay in the US use a separate address and cost 1.25 times as much. Together AI also offers GPT Image and Gemini image models for projects that need pictures.

## SiliconFlow: DeepSeek and other open-weight models

SiliconFlow's international API provides DeepSeek alongside families such as Qwen, GLM and Gemma. Its listed V4.1 Flash rate is $0.15 for input and $0.60 for output per million tokens. It suits projects that only need open-weight models.

Copy the model ID exactly, including capital letters. If you need JSON mode, structured outputs, tools or image input, check each one, because support differs by model. Before you move an existing project, make sure that your account region, address and currency match.

## A minimal ZenMux request

Install the OpenAI Python SDK, set ZENMUX_API_KEY on your server and run the example. It sends one short request. ZenMux picks the provider according to your routing settings, and you pay the price of the route that answers.

```python
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["ZENMUX_API_KEY"],
    base_url="https://zenmux.ai/api/v1",
)
response = client.chat.completions.create(
    model="deepseek/deepseek-v4.1-flash",
    messages=[{"role": "user", "content": "Reply with one greeting."}],
    max_tokens=64,
)
print(response.model)
print(response.choices[0].message.content)
```

To use another service, change the key, base URL and model ID together. With ZenMux, moving from DeepSeek to Claude or GPT changes only the model ID. Keep the key on your server, and look at a few replies before you connect the model to anything users can see.

## What the same usage costs on each service

For one million uncached input tokens and 250,000 output tokens, you would pay $0.30 on SiliconFlow, $0.60 on Together or OpenRouter's Together route, $0.30–$0.60 on ZenMux's DeepSeek route, and $0.15–$0.30 on ZenMux's discounted routes. These amounts cover tokens only, before top-up fees and extra features.

When you test, also check that required fields are filled in, tools work and answers arrive in time, and count retries in the cost. If you use different models for different jobs, keep their settings separate so that you can change one without affecting the others.

If DeepSeek is one model in a broader application, start with ZenMux. You can send bulk work to a half-price V4.1 Flash provider and harder tasks to Claude or GPT, on the same key and the same bill, and a provider outage does not have to reach your users. Pick one typical task, run it on V4.1 Flash and on a closed model, and let the results decide which jobs go where. For more on assigning DeepSeek and Gemini workloads, read the [DeepSeek and Gemini routing and cost guide](https://zenmux.ai/blog/deepseek-v41-flash-vs-gemini-38-flash-a-practical-routing-cost-comparison).
