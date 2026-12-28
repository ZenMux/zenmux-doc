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
