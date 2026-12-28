# DeepSeek API Pricing per Million Tokens for Multi-Model API Providers (2026)

With the 50% discount on ZenMux, DeepSeek V4.1 Flash cost $0.075 to $0.15 per million uncached input tokens through both DeepSeek and Alibaba Cloud. For cache reads, Alibaba Cloud’s rates were five times DeepSeek’s. ZenMux lets you look up the provider that handled each request. The Python calculator uses that provider’s rates to estimate the cost of uncached input, cache reads and output separately.

*Prices checked December 16, 2026. All rates are in US dollars per million tokens.*

## Quick start

Save the calculator and price data below as `estimate.py` and `prices.csv` in the same directory. Run the commands below from that directory with Python 3.10 or later. The calculator runs offline using the Python standard library and needs no API key.

<details>
<summary><code>estimate.py</code></summary>

```python
#!/usr/bin/env python3
"""Offline USD estimate for text input, cache reads and output. Python 3.10+."""
import argparse
import csv
import re
from datetime import date
from decimal import Decimal, localcontext
from pathlib import Path

DEFAULT = Path(__file__).resolve().with_name("prices.csv")
CATEGORIES = ("uncached", "read", "output")
KEY = ("checked", "model", "provider")
RATES = tuple(f"{name}_{side}" for name in CATEGORIES for side in ("low", "high"))


def count(value):
    if not re.fullmatch(r"-?[0-9]{1,30}", value):
        raise argparse.ArgumentTypeError("Expected an integer token count")
    return int(value)


def read_prices(path, checked, model, provider):
    """Select one complete, dated provider row. Rates already include any discount."""
    if date.fromisoformat(checked).isoformat() != checked:
        raise ValueError("Use YYYY-MM-DD for checked")
    with path.open(encoding="utf-8-sig", newline="") as f:
        rows = csv.DictReader(f, strict=True)
        fields = rows.fieldnames or []
        if len(set(fields)) != len(fields) or not set(KEY + RATES).issubset(fields):
            raise ValueError("Missing or duplicate CSV columns")
        matches = [row for row in rows
                   if tuple(row[k] for k in KEY) == (checked, model, provider)]
    if len(matches) != 1:
        raise ValueError(f"Expected one price row, found {len(matches)}")
    row = matches[0]
    if None in row:
        raise ValueError("Extra fields in price row")
    prices = {}
    for category in CATEGORIES:
        pair = []
        for side in ("low", "high"):
            raw = (row[f"{category}_{side}"] or "").strip()
            if not re.fullmatch(r"[0-9]{1,30}(?:\.[0-9]{1,30})?", raw):
                raise ValueError(f"Invalid rates for {category}")
            pair.append(Decimal(raw))
        if pair[0] > pair[1]:
            raise ValueError(f"Invalid rates for {category}")
        prices[category] = pair
    return prices, (row.get("terms") or "").strip()


def estimate(total_input, cached, output, prices):
    if not 0 <= cached <= total_input or output < 0:
        raise ValueError("Require 0 <= cached <= input and output >= 0")
    counts = {"uncached": total_input - cached, "read": cached, "output": output}
    # Exact decimal arithmetic for the accepted count and rate lengths.
    with localcontext() as ctx:
        ctx.prec = 100
        lines = {k: [counts[k] * rate / 1_000_000 for rate in prices[k]]
                 for k in CATEGORIES}
        lines["total"] = [sum(line[i] for line in lines.values()) for i in (0, 1)]
    return counts, lines


def report(counts, lines):
    # Use one scale for every line and retain fractions smaller than a cent.
    scale = max(4, max(len(format(x, "f").partition(".")[2].rstrip("0"))
                       for pair in lines.values() for x in pair))
    for name, (low, high) in lines.items():
        label = f"{name} {counts[name]}" if name in counts else name
        amount = f"{low:.{scale}f}"
        if high != low:
            amount += f" to {high:.{scale}f}"
        print(f"{label}: {amount}")


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("model", help="Full model ID from prices.csv")
    parser.add_argument("provider", help="Provider slug from the same row")
    parser.add_argument("checked", help="Price check date, YYYY-MM-DD")
    parser.add_argument("--input", required=True, type=count,
                        help="Total text input, including cache reads")
    parser.add_argument("--cached", required=True, type=count,
                        help="Cache reads already counted in --input")
    parser.add_argument("--output", required=True, type=count, help="Total output tokens")
    parser.add_argument("--prices", type=Path, default=DEFAULT, help="Alternative CSV path")
    args = parser.parse_args()
    try:
        prices, terms = read_prices(args.prices, args.checked, args.model, args.provider)
        counts, lines = estimate(args.input, args.cached, args.output, prices)
    except (ValueError, csv.Error, OSError) as exc:
        parser.error(str(exc))
    print(args.model, args.provider, args.checked, "USD")
    if terms:
        print(f"rates: {terms}")
    report(counts, lines)


if __name__ == "__main__":
    main()
```

</details>

<details>
<summary><code>prices.csv</code></summary>

```csv
checked,model,provider,uncached_low,uncached_high,read_low,read_high,output_low,output_high,terms
2026-12-16,deepseek/deepseek-v4.1-flash,deepseek,0.075,0.15,0.0015,0.003,0.30,0.60,50% discount applied
2026-12-16,deepseek/deepseek-v4.1-flash,alibaba,0.075,0.15,0.0075,0.015,0.30,0.60,50% discount applied
2026-12-16,deepseek/deepseek-v4-pro,deepseek,0.66,1.32,0.022,0.044,1.98,3.96,listed
2026-12-16,deepseek/deepseek-v3.2,siliconflow,0.293,0.293,0.0293,0.0293,0.4395,0.4395,listed
```

</details>

Start with one million input tokens, all served from cache by DeepSeek. Setting the output count to zero isolates the cost of reading those tokens:

```bash
python3 estimate.py deepseek/deepseek-v4.1-flash deepseek 2026-12-16 \
  --input 1000000 --cached 1000000 --output 0
```

With the December 16 price file, the command printed:

```text
deepseek/deepseek-v4.1-flash deepseek 2026-12-16 USD
rates: 50% discount applied
uncached 0: 0.0000
read 1000000: 0.0015 to 0.0030
output 0: 0.0000
total: 0.0015 to 0.0030
```

The uncached count is zero because `--input` already includes the tokens in `--cached`. The script subtracts the cached count before applying the uncached input rate.

The script calculates both ends of the range with the same token counts. It uses the lower prices for the first estimate and the higher prices for the second.

## DeepSeek API rates by model and provider

The four rows in `prices.csv` pair three DeepSeek models with their providers on ZenMux. The provider column gives the exact value to pass as the second argument:

| Model on ZenMux | Provider | Uncached input | Cache read | Output |
|---|---|---|---|---|
| [DeepSeek V4.1 Flash](https://zenmux.ai/deepseek/deepseek-v4.1-flash/)<br>50% off | deepseek | $0.075 to $0.15 | $0.0015 to $0.003 | $0.30 to $0.60 |
| [DeepSeek V4.1 Flash](https://zenmux.ai/deepseek/deepseek-v4.1-flash/)<br>50% off | alibaba | $0.075 to $0.15 | $0.0075 to $0.015 | $0.30 to $0.60 |
| [DeepSeek V4 Pro](https://zenmux.ai/deepseek/deepseek-v4-pro) | deepseek | $0.66 to $1.32 | $0.022 to $0.044 | $1.98 to $3.96 |
| [DeepSeek V3.2](https://zenmux.ai/deepseek/deepseek-v3.2) | siliconflow | $0.293 | $0.0293 | $0.4395 |

The V4.1 Flash rates already include the 50% discount. The linked model page lists current promotional terms and provider prices.

The first argument identifies the model, and the second selects the provider’s rates. The V3.2 prices in this file come from SiliconFlow, so the first two arguments are deepseek/deepseek-v3.2 and siliconflow.

To repeat the cache test with Alibaba Cloud, change the second argument from deepseek to alibaba. The script printed the following total for the same million cached tokens:

```text
total: 0.0075 to 0.0150
```

### Fixed rates for DeepSeek V3.2

SiliconFlow charges a single rate for each of the three categories. This command prices one million uncached input tokens:

```bash
python3 estimate.py deepseek/deepseek-v3.2 siliconflow 2026-12-16 \
  --input 1000000 --cached 0 --output 0
```

The last line reads total: 0.2930. The low and high prices both equal 0.293, so the script prints a single amount.

## Reading Token Counts from the Response

A non-streaming Chat Completions response includes a usage object. The table maps its token counts to the three command-line arguments:

| Argument | Chat Completions response field | Token count |
|---|---|---|
| --input | usage.prompt_tokens | All input, including cache reads |
| --cached | usage.prompt_tokens_details.cached_tokens | Cached portion of the input |
| --output | usage.completion_tokens | All output, including any reasoning tokens in this total |

Some responses also report reasoning_tokens under completion_tokens_details. If completion_tokens already includes those tokens, adding them again would overstate the output cost.

### Calculating costs from a saved response

Save a non-streaming response as `response.json` alongside the script. The Bash example below uses jq to extract the three counts. It assumes DeepSeek served V4 Pro at the rates checked on December 16. For a different call, change model, provider and checked to match its pricing record.

```bash
(
  set -eu
  model=deepseek/deepseek-v4-pro
  provider=deepseek
  checked=2026-12-16
  input=$(jq -er '.usage.prompt_tokens' response.json)
  cached=$(jq -er '.usage.prompt_tokens_details.cached_tokens' response.json)
  output=$(jq -er '.usage.completion_tokens' response.json)
  python3 estimate.py "$model" "$provider" "$checked" \
    --input "$input" --cached "$cached" --output "$output"
)
```

A cached_tokens value of 0 means the entire prompt missed the cache. If the field is missing, jq -e returns an error and set -e stops the subshell before Python runs. You can then check the cache count in the request log.

To see which counts are available without printing the prompt or reply, run this command. A missing cache count appears as null:

```bash
jq '.usage | {
  prompt_tokens,
  completion_tokens,
  cached: .prompt_tokens_details.cached_tokens
}' response.json
```

### Input counts in ZenMux request logs

If Data Services was enabled for the call, search [ZenMux Request Logs](https://zenmux.ai/docs/guide/observability/logs.html) by request ID. Open the matching record and click Input Tokens. The breakdown separates uncached text input (prompt) from cache reads (input_cache_read).

For text requests with these two input categories, add them together to get the total input. Pass the counts to the calculator as follows:

```text
--input  = prompt + input_cache_read
--cached = input_cache_read
--output = Output Tokens
```

A separate cache write fee changes the calculation. When the bill includes cache writes or other items, calculate those charges separately and add them to the script’s total before comparing it with the full bill.

If you use the [Get Generation API](https://zenmux.ai/docs/api/platform/get-generation.html) to retrieve billing details, query it three to five minutes after the request finishes.

## Cost breakdown

Each rate covers one million tokens. The script multiplies each count by its rate and divides by one million. It applies the following formula once for each end of the range:

```text
uncached = total_input - cached
input_usd = uncached * input_rate / 1_000_000
read_usd = cached * read_rate / 1_000_000
output_usd = output * output_rate / 1_000_000
total_usd = input_usd + read_usd + output_usd
```

The script uses decimal arithmetic and displays at least four decimal places. It adds more places when a smaller charge requires them. Rounding the first cache example to cents would turn both estimates into $0.00.

### The same input without a cache hit

Set `--cached` to 0 in the first command and leave both the input and output totals unchanged:

```bash
python3 estimate.py deepseek/deepseek-v4.1-flash deepseek 2026-12-16 \
  --input 1000000 --cached 0 --output 0
```

The uncached estimate ranges from $0.0750 to $0.1500. At both ends of DeepSeek’s promotional range, a cache read costs 2% of the uncached input rate.

### Multiple requests under one API key

A shopping app might use DeepSeek to rewrite a search query and GPT to answer the customer. ZenMux deducts both charges from the same Pay As You Go balance. To price the rewrite, look up the DeepSeek call by request ID.

You can combine counts by category across requests with the same model, provider and rate tier. If a retry went to a different provider, price that attempt separately.

## Price file format and unit checks

Each row in `prices.csv` identifies one set of rates by date, model ID and provider. Here are the header and the SiliconFlow row:

```csv
checked,model,provider,uncached_low,uncached_high,read_low,read_high,output_low,output_high,terms
2026-12-16,deepseek/deepseek-v3.2,siliconflow,0.293,0.293,0.0293,0.0293,0.4395,0.4395,listed
```

To add a provider, copy all three rates from its row on the model page. Enter plain numbers without currency symbols. If the page shows a dash for a rate, leave that row out until the provider publishes the missing price.

The terms column describes the rates in that row. The calculator prints the note and uses the values as entered, so a discount already included in the file applies once.

If a provider changes prices during the day, save the two schedules in separate files. Use `--prices` to select the one that applied when the request ran. The calculator stops if it finds more than one matching row.

### Selecting a price file

By default, `estimate.py` reads `prices.csv` from the script’s directory. If you run the script from a directory containing a historical report, `--prices` ./prices.csv selects the file alongside that report.

The checked column records the date of the price check. For an older request, use the rates that applied when the call ran.

### Output rate check

Pricing one million output tokens with zero input makes the output subtotal equal to the published rate. This check catches misplaced decimal points and swapped columns:

```bash
python3 estimate.py deepseek/deepseek-v4-pro deepseek 2026-12-16 \
  --prices ./prices.csv --input 0 --cached 0 --output 1000000
```

The output subtotal matches the V4 Pro rate. Both input subtotals are zero:

```text
uncached 0: 0.0000
read 0: 0.0000
output 1000000: 1.9800 to 3.9600
total: 1.9800 to 3.9600
```

## Troubleshooting

The first four messages come from `estimate.py`. The last row covers discrepancies between the estimate and a settled bill:

| Message or symptom | What to check |
|---|---|
| Expected one price row, found 0 | Match the full model ID, provider slug and date to one CSV row. |
| Expected one price row, found 2 | Split the two price schedules into separate files and select one with --prices. |
| Require 0 <= cached <= input and output >= 0 | Use nonnegative integers. The cached count cannot exceed the total input. |
| Invalid rates for read | Enter two nonnegative decimal rates with the lower value first. Use the same value twice for a fixed rate. |
| Settled cost outside the estimate | Match the request ID, provider and rate date. Check for cache writes or other charges. |

## Summary

Pass the full prompt token count to `--input` and the cached portion to `--cached`. The calculator subtracts cache reads before pricing the rest of the input. When several models share one API key, ZenMux lets you check the cost of each DeepSeek call individually. Find the request by ID, use the matching provider’s rates in `prices.csv` and compare the estimate with the settled amount under Cost.

## FAQ

### Can I use total_tokens as the input count?

No. total_tokens includes both input and output. Use prompt_tokens for `--input` and completion_tokens for `--output`.

### Do I need a DeepSeek API key to run the calculator?

No. The calculator reads token counts from the command line and rates from the local CSV file. It makes no API calls.

### What if I know the input and output totals but not the cache count?

Set `--cached` to 0 to estimate the cost with no cache hits. To reconstruct the charge for a particular request, look up its cache reads in ZenMux Logs.

### Can I use the supplied prices for a direct DeepSeek account?

No. The supplied rates cover the listed providers on ZenMux. For a direct account, put the applicable DeepSeek rates in a separate CSV file and select it with `--prices`.

### Which amount should I use for a settled request?

Use the amount marked Settled in the request’s Cost breakdown. The calculator gives a range when the CSV contains more than one rate for a category.

### Why did my purchased balance drop by less than the request cost?

ZenMux applies Reward Credits before Purchased Credits. Hover over Cost to see how much came from each balance.
