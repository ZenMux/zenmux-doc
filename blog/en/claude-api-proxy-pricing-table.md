# Claude API Proxy Pricing: Token Rates, Fees and Monthly Cost

Claude Sonnet 5.5 has the same token price at Anthropic, ZenMux, OpenRouter and Vercel: $2 per million input tokens and $10 per million output tokens. The difference is in the extra costs, such as buying credits, optional features or running your own gateway. For production use, ZenMux keeps those costs low: its top-up service fee is 0% under a limited-time offer, so $400 of Claude usage costs $400 before tax, and requests can switch between Anthropic and Google Vertex AI at the same price. If the project also calls GPT, Gemini or DeepSeek, they run on the same account. The table below lists the extra costs of each service, and the calculator works out a full month.

Rates and terms were checked on December 4, 2026.

## Claude API prices and fees at a glance

Prices are for Claude Sonnet 5.5 text, in US dollars per million tokens, without caching. Cached prompts, batch requests and optional features are priced separately.

| Service | Input / output per 1M tokens | Additional costs | Best fit |
|---|---|---|---|
| ZenMux | $2 / $10 | 0% top-up service fee under a limited-time offer; taxes apply | Teams that want two Claude providers at one price, with GPT, Gemini and DeepSeek on the same account |
| Anthropic API | $2 / $10 | Some features cost extra; taxes apply | Teams that only need Claude |
| OpenRouter | $2 / $10 on standard routes | Credit purchase: 5.5%, minimum $0.80; crypto: 5% | Developers who want a wide model catalog |
| LiteLLM, self-hosted with Anthropic | Upstream Anthropic rates: $2 / $10 | Hosting, operations and any selected commercial license | Teams that want to keep their own Anthropic account and run the gateway |
| Vercel AI Gateway | From $2 / $10 | Payment processing fees may apply; add-ons cost extra | Apps already on Vercel |

Published rates and payment terms: [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing), [ZenMux Sonnet route](https://zenmux.ai/anthropic/claude-sonnet-5.5), [OpenRouter platform fee](https://openrouter.ai/blog/simplifying-our-platform-fee/), and [Vercel AI Gateway](https://vercel.com/docs/ai-gateway/pricing).

## ZenMux: compare the model and provider together

The [ZenMux Sonnet 5.5 page](https://zenmux.ai/anthropic/claude-sonnet-5.5) lists two providers, Anthropic and Google Vertex AI. Both charge $2 / $10, with cache reads at $0.10 and cache writes at $2.50–$4, the same as buying from Anthropic directly. The page also shows each provider's time to first token, throughput and uptime. By default, ZenMux picks the provider that starts answering fastest and [moves to the other](https://zenmux.ai/docs/guide/advanced/provider-routing.html) if it fails or runs short of capacity, so trouble at one provider does not have to stop your application.

The current [promotion](https://zenmux.ai/pricing/promotions) sets the top-up service fee at 0%: the full amount you top up goes into your balance, where one credit equals $1. It is a limited-time offer.

Use [Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) for production and commercial work; it starts at $5 and has no platform limit on requests per minute or concurrency. The Builder Plan covers personal development and learning. If a service calls Claude as well as GPT, Gemini or DeepSeek, one account means one integration and one place to check spending.

## Anthropic API: the direct-price baseline

[Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) charges $2 per million input tokens and $10 per million output tokens for Sonnet 5.5. If you only need Claude, use this direct price as the starting point for comparison.

Prompt caching changes the input calculation: Sonnet 5.5 cache reads cost $0.10 per million tokens, five-minute writes $2.50 and one-hour writes $4. Estimate these categories separately from uncached input. Tool definitions, tool results and conversation history also contribute to billed tokens.

## OpenRouter: add the credit-purchase fee

OpenRouter's Sonnet 5.5 routes include standard $2/$10 pricing. When you buy credits, it adds a 5.5% fee (at least $0.80), or 5% if you pay with cryptocurrency. Regional routing can have different model rates.

For one $400 credit purchase, the 5.5% fee is $22, so you pay $422 before tax. Small repeated purchases can incur the minimum more than once. When you compare costs, assume the same number of top-ups on each service.

## LiteLLM: budget for the gateway you operate

LiteLLM forwards requests to a model provider and tracks spending along the way. If that provider is Anthropic, the token bill is the same as paying Anthropic directly. On top of it come servers, maintenance and any paid features you use.

If you already run a gateway, the extra hosting cost may be small. A new one also needs regular updates and monitoring. Add those costs to the same month's token bill so that the comparison is fair.

## Vercel AI Gateway: separate tokens and add-ons

Vercel AI Gateway charges provider list rates with zero token markup. Sonnet 5.5 starts at $2/$10. Payment-processing fees may apply, and enabled gateway add-ons can introduce separate surcharges.

In the calculator below, enter the extra amount you expect to pay, based on your payment method and the add-ons you turn on.

## Calculate monthly costs locally

Suppose you use 100 million uncached input tokens and 20 million output tokens a month. On Sonnet 5.5 that comes to $400 before any fees. The calculator adds each service's fees to that amount; for LiteLLM, you enter your own operating budget.

Save the following as monthly_cost.py. It uses Python 3's standard library, runs locally and requires five arguments: monthly input tokens, output tokens, ZenMux payment fees in USD, Vercel fees/add-ons in USD, and LiteLLM monthly operating costs in USD. Enter the amounts you actually expect to pay.

```python
import json
import sys
from decimal import Decimal, ROUND_HALF_UP

if len(sys.argv) != 6:
    raise SystemExit(
        "Usage: monthly_cost.py INPUT OUTPUT ZENMUX_FEE "
        "VERCEL_EXTRAS LITELLM_OPERATIONS"
    )
input_tokens, output_tokens = map(int, sys.argv[1:3])
extras = [Decimal(value) for value in sys.argv[3:]]
if min(input_tokens, output_tokens) < 0 or any(
    not value.is_finite() or value < 0 for value in extras
):
    raise ValueError("Use finite, non-negative amounts")
input_rate, output_rate = Decimal("2"), Decimal("10")
base = (
    input_tokens * input_rate + output_tokens * output_rate
) / Decimal("1000000")
zenmux_fee, vercel_extras, litellm_operations = extras
openrouter_fee = max(base * Decimal("0.055"), Decimal("0.80"))
if base == 0:
    openrouter_fee = Decimal("0")
totals = {
    "ZenMux": base + zenmux_fee,
    "Anthropic API": base,
    "OpenRouter": base + openrouter_fee,
    "LiteLLM + Anthropic": base + litellm_operations,
    "Vercel AI Gateway": base + vercel_extras,
}
for service, total in totals.items():
    print(json.dumps({
        "service": service,
        "monthly_usd": str(total.quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        ))
    }))
```

Run python monthly_cost.py 100000000 20000000 0 0 40 for a first try. This run enters 0 for ZenMux, which matches its current 0% top-up service fee, 0 for Vercel and a $40 LiteLLM operating budget. Change the last two to suit your own setup. You should see $400 for ZenMux, $400 for Anthropic, $422 for OpenRouter, $440 for LiteLLM and $400 for Vercel.

The OpenRouter calculation assumes one standard credit purchase equal to the month's inference cost. The estimates exclude taxes, unused balances, discounts, caching and tool charges. For a different model or provider price, update the two rate constants and rerun the calculation.

## Include retries and completed work

Monthly usage should include the tokens spent on retries and follow-up requests. If an answer is cut off, you may have to ask again, and you still pay for the first attempt. So look at how many tasks were finished as well as the monthly total: an output limit set too low can mean more retries and a higher bill.

ZenMux gives you two ways to keep this under control. With [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) on, you can check each type of usage in the [billing details](https://zenmux.ai/docs/guide/observability/pricing.html) and see where tokens go on retries. ZenMux also checks your calls every day and returns [compensation credits](https://zenmux.ai/docs/guide/observability/insurance.html) for upstream failures, high latency and substandard output, all common reasons to retry. The [cost-per-task guide](https://zenmux.ai/blog/reducing-llm-cost-optimization-per-task) explains how retries change the real cost of a task.

Sonnet 5.5 costs the same $2/$10 per million tokens on all the standard routes above, so the difference lies in the extra fees and the work of running each option. If you run Claude in production, ZenMux is the route to choose: under the current 0% top-up fee offer you pay Anthropic's list price, a second provider stands behind every Sonnet request, and there is no gateway to host. To see your own monthly figure, put your expected tokens into the calculator, retries included.
