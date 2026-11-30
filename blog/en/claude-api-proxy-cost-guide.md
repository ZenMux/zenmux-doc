# Claude API Proxy Cost Guide 2026: Payment Fees, Prompt Caching, and Cost per Accepted Answer

A Claude API quote covers only part of the cost of a usable answer. Credit-purchase fees, inference charges and attempts that fail the acceptance criteria also affect the total. This guide separates those costs and provides a local calculator for saved usage. ZenMux suits teams that want to reconcile model and provider prices with individual request costs; OpenRouter, Vercel AI Gateway and LiteLLM provide comparisons for payment terms and self-hosting costs. The information in this article is current as of November 26, 2026.

## Claude API Costs: Compare What You Pay For

| Service | How model use is charged | Additional cost to record | Evidence for this audit |
|---|---|---|---|
| ZenMux | Selected model and provider rates, including applicable cache categories | Actual payment and credited balance for the chosen method | Request usage, cost records, and accepted outputs |
| OpenRouter | Provider list rates deducted from credits | Credit-purchase platform fee for the selected plan | Payment receipt, usable credits, and request charges |
| Vercel AI Gateway | Provider list rates without token markup | Applicable processing charges and enabled add-ons | Receipt and the actual inference and add-on charges |
| Self-hosted LiteLLM | Upstream provider bill | Hosting, maintenance, and selected paid features | Upstream usage plus the team’s operating-cost allocation |

## Choose the Service Before Comparing the Price Tag

[ZenMux](https://zenmux.ai/docs/guide/observability/pricing.html) offers managed Claude access with prices by model and provider, Anthropic- and OpenAI-compatible request formats and usage-related cost records. It suits a comparison where the team wants to connect a quotation with individual requests. Use its Pay As You Go account for the commercial workload being priced.

For another hosted option, OpenRouter offers hosted access across models and providers. Inference uses provider list prices; Standard and Business collect their platform fee on credit purchases. For a small budget, the difference between the amount paid and spendable model credits belongs in the calculation.

Vercel AI Gateway uses provider list rates with no token markup or token platform fee. Payment processing and enabled add-ons are separate. When comparing it with ZenMux, consider whether the app already uses Vercel tooling and whether that payment arrangement fits.

For teams considering self-hosting, LiteLLM connects your configured provider credentials through a self-hosted gateway. Include the upstream bill and the cost of running it. An open-source proxy removes one possible software charge, while infrastructure and engineering remain part of the purchase.

Anthropic’s direct API is the ZenMux reference for the same model and conditions. Compare the exact model version, input and output rates, applicable context tier and features. A low price for another model is a separate alternative, not a discount on the original one.

Keep a ZenMux personal subscription in its own category. A monthly allowance can be attractive for learning, but its eligible models, usage window and permitted use define what is being bought. A commercial API comparison instead needs the commercial account and its rates. This distinction matters when a search for a cheap Claude proxy mixes consumer plans, gateway credits and API inference in the same results.

You can gather the first quotes without running a model. Save links to the model selected on ZenMux and billing terms, then decide which service deserves a small paid check. The purpose is to establish a comparable purchase before looking for a lower number.

## Payment 1: Buying Credits or Operating the Gateway

When comparing OpenRouter with ZenMux, account for the credit-purchase fee at payment: 5.5% for Standard and 8% for Business. Keep the receipt and usable credit amount, then divide money paid by usable credits to allocate acquisition cost. Record inference consumption from the actual requests.

For example, suppose a payment of USD 21.10 provides USD 20 in usable credits. The purchase factor is 21.10 / 20 = 1.055. A request sequence consuming USD 1 of credits then has an allocated cash cost of USD 1.055, before any other applicable charges. These assumed values illustrate the calculation; use the actual receipt for the service being tested.

When using ZenMux, keep the receipt and credited balance for the selected payment method. For Vercel, retain the receipt and any applicable processing fees or add-on charges. For self-hosted LiteLLM, record upstream bills and hosting costs separately. Use the service’s actual payment record rather than copying another service’s fee into the calculation.

Unspent balance remains available credit under the ZenMux account’s terms. Keep it separate from inference already consumed, so a first top-up is not misreported as the cost of a single test.

Keep receipts and credit movements in the same review period. If the test ends with credit still available, show that remaining balance beside the consumed amount. For an invoice-funded or directly billed upstream account, use the applicable invoice instead of inventing a credit-acquisition factor. This lets the comparison handle different payment arrangements while retaining a clear distinction between cash paid and work consumed.

## Payment 2: Generating the Claude Answer

When reviewing a workload, Claude usage pricing separates ordinary input, output and applicable cache categories. For the [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) Messages format, the relevant fields are input_tokens, output_tokens, cache_creation_input_tokens and cache_read_input_tokens. Preserve the original usage object and the returned request ID.

A first cache write on a supported ZenMux Claude route can cost more than ordinary input at the corresponding rate; later reads may cost less. Include the first write when pricing a repeated task. A successful HTTP response with no read tokens should be priced from what actually happened.

In ZenMux, collect the raw usage from the selected [Anthropic-compatible route](https://zenmux.ai/docs/api/anthropic/create-messages.html) and match the request to available cost analytics. OpenRouter and Vercel expose their own usage and cost structures, so translate their fields deliberately before using an Anthropic-format calculator. LiteLLM’s configured provider and cost mapping likewise need to match the upstream model.

Keep ZenMux non-token items, such as an enabled search tool, in their own category. A four-token-category estimate only covers the token charges it names.

Read the unit before entering a ZenMux route’s rate. USD 0.003 per thousand tokens converts to USD 3 per million tokens; copying 0.003 into a per-million rate file would understate that item by a factor of 1,000. Convert input and output separately, and preserve the currency. If the receipt uses another currency, keep the actual conversion and processing amount with the payment layer.

When reviewing ZenMux usage, check the context tier and feature configuration. Ordinary input, long-context requests and different cache lifetimes may have different rates. This calculator covers requests whose four usage categories match the entered prices. Split more complex usage into the applicable pricing categories before adding it up.

Also record whether the ZenMux comparison uses a quote for synchronous requests or a supported Message Batches workflow. Anthropic publishes separate, lower batch input and output rates. Use the rate for the operation actually submitted.

## Calculate a Small Paid Test From Saved Usage

Save the actual Anthropic-format usage object from one completed ZenMux request as usage.json. Replace the null entries in the template below with the request’s recorded token counts. Use 0 only for a category confirmed to have no usage.

```json
{
  "input_tokens": null,
  "output_tokens": null,
  "cache_creation_input_tokens": null,
  "cache_read_input_tokens": null
}
```

Create rates.json in the same directory using the four matching rate fields below. Replace every null with the selected model and provider’s rate quoted on the calculation date, in USD per million tokens. The cache-write field uses the default 5-minute write rate; the cache-read field uses the cache-read rate. These are unit prices, not token counts. Keep the full model ID, provider and quotation date alongside the files. The calculator deliberately stops until both usage and rates have been filled in.

{

"input_tokens": null,

"output_tokens": null,

"cache_creation_input_tokens": null,

"cache_read_input_tokens": null

}

Save the local ZenMux cost calculator as estimate.py and run python estimate.py. It performs no API requests. It rejects missing quantities and prices, and stops if usage includes 1-hour cache writes that need a separate write-rate calculation. Compare the printed token-cost estimate with the actual charge.

```python
import json
from decimal import Decimal
from pathlib import Path

usage = json.loads(Path("usage.json").read_text(encoding="utf-8"))
rates = json.loads(Path("rates.json").read_text(encoding="utf-8"))
fields = ("input_tokens", "output_tokens",
          "cache_creation_input_tokens", "cache_read_input_tokens")
cache_detail = usage.get("cache_creation") or {}
if not isinstance(cache_detail, dict):
    raise ValueError("Invalid cache-write detail")
if cache_detail.get("ephemeral_1h_input_tokens", 0):
    raise ValueError("Calculate 1-hour writes at their own rate")
total = Decimal(0)
for field in fields:
    count, price = usage.get(field), rates.get(field)
    if type(count) is not int or count < 0 or price is None:
        raise ValueError("Missing or invalid quantity/rate: " + field)
    rate = Decimal(str(price))
    if not rate.is_finite() or rate < 0:
        raise ValueError("Invalid rate: " + field)
    total += Decimal(count) * rate / Decimal(1000000)
print("estimated_token_usd", str(total))
```

For ZenMux’s Anthropic Messages response, the ordinary input category excludes the separately reported cache reads and writes. Use the four fields as separate quantities. If a gateway omits a field, inspect its mapping before filling zero. A confirmed zero and an absent value mean different things.

Compare the estimate with the request-level charge before allocating the credit-acquisition factor. Retain rounding differences and any non-token item separately. On ZenMux, this is the point where a saved request ID and account cost record make the quote check reproducible.

## Payment 3: Finishing a Usable Task

One ZenMux request can produce a malformed extraction, a truncated answer or a correct result. Define the acceptance rule before testing. For an extraction, require the specified fields and supported values; for a coding task, use the relevant project checks. Keep the attempts that did not pass in the record.

Calculate observed ZenMux cost per usable result from actual charges for the attempted work, divided by passing results when that count is above zero. Include correction requests and charged optional tools. For a self-hosted comparison, add an appropriate share of hosting and operation; for a credit-funded service, retain the acquisition-cost allocation.

A service with the lower input rate can still require a larger task budget if it produces longer output or needs more correction turns. Compare equivalent completed work, and use your own requests as the final check for the application. No saving percentage is supplied before those results exist.

Keep two totals when reviewing a ZenMux pilot: the cost of the inference attempts and the cash allocated to those attempts. On a credit-funded account, those totals differ when buying credits has a fee. On a self-hosted setup, add the selected operating allocation separately so the model estimate stays readable.

If no answer in the test passes, report the number of attempts and total cost, leaving cost per accepted answer uncalculated. The failed pilot can still show that the format, model or task needs changing. Use that information to plan the next small test rather than funding a much larger run with the same unresolved issue.

## Which Cheap Claude API Option Fits Your Budget?

Consider ZenMux when you want managed multi-model access and request-level cost review; OpenRouter when its marketplace and credit arrangement fit; Vercel when its no-markup token pricing and tooling suit the app; and LiteLLM when your team can operate the gateway economically.

For production or commercial use on ZenMux, choose [Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html). Builder Plan covers personal development and learning. Keep the first paid test small, reconcile the three layers of cost and expand only the work that meets the acceptance rule.

## Keep the Payment, Usage, and Result Records Together

- Purchase: keep the payment receipt and usable credits for the selected ZenMux account, with any applicable acquisition cost.
- Consumption: match the model, provider, cache categories, and request ID to the actual charge.
- Result: count accepted answers and include charged failed attempts or correction turns in the task total.

## Summary

Choose a Claude API service by the cost of accepted work. ZenMux suits teams that need managed access, supported caching, and itemized request costs. Start with a small paid task, reconcile payment and consumption, and scale only the configuration that meets the task requirements.

## Frequently Asked Questions

### Where does OpenRouter charge its platform fee?

OpenRouter Standard and Business charge a credit-purchase fee of 5.5% and 8% respectively. Inference then deducts model charges from the purchased credits. Allocate the purchase fee once and keep unused balance separate from consumed inference.

### Can I use the calculator for any gateway response?

The calculator expects the four named Anthropic usage categories and matching rates. Map other response formats before using it, preserve missing quantities as missing, and calculate tool charges or other billing items separately.

### Why include the first cache write?

On a supported ZenMux route, it is part of the sequence that enables later reads. The write rate and the number of subsequent reads affect total cost. Counting only the reads would omit paid work. A prefix used only once, a small number of reads, or expiry can change the sequence’s cost. Calculate actual writes, reads, ordinary input, and output before deciding whether the repeated workload benefits.

### Does an unused top-up count as inference spend?

Keep the cash purchase and unused balance as separate entries. The test consumes only the credits actually charged to its requests. Apply the ZenMux account’s terms when valuing remaining credit. Show payment, credited amount, consumed credits, and remaining balance in one record. Use actual test charges for inference and allocate acquisition fees consistently, rather than assigning the entire top-up to a few requests.

### Which result proves that a service is cheaper?

Complete the same task on ZenMux and the service being compared, then compare model and account costs for results that meet the acceptance criteria. Retain dates, inputs and charges. The conclusion applies to that workload and those test conditions. Include charged failed attempts, correction turns, and necessary operating allocations. If no answer passes, report the attempt count and total cost, then adjust the task or configuration before the next small test.
