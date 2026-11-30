# OpenAI-Compatible API Failover Testing Guide 2026: Provider Switching and Model Fallback

A response whose model field stays unchanged may still have used a different provider. To verify failover on an OpenAI-compatible API, record the provider separately from the responding model and match each change to failure evidence. The two minimal configurations below use ZenMux to distinguish provider switching from model fallback. This approach suits teams that want managed failover and a record they can review request by request. The information in this article is current as of November 26, 2026.

## Use a Different Pass Signal for Each ZenMux Layer

ZenMux [provider routing](https://zenmux.ai/docs/guide/advanced/provider-routing.html) can choose among providers serving the requested model. Its default strategy prioritizes first-token latency and switches to another available provider when the upstream provider is unavailable. The returned model can remain the same because the application still receives that model.

ZenMux [model fallback](https://zenmux.ai/docs/guide/advanced/fallback.html) uses a configured backup when the primary model or routing path fails under qualifying conditions. The response identifies the model used. A model field matching the configured backup establishes that response identity; a verified switching result also needs the matching failure and request evidence.

| ZenMux check | Configuration | Evidence to retain |
|---|---|---|
| ZenMux same-model provider failover | Model without a provider suffix or model fallback | Primary failure evidence, final provider and unchanged model identity |
| ZenMux model fallback | Primary model plus provider.fallback | Primary failure evidence, returned backup model and matching request record |

## Prepare an Isolated ZenMux Test Scope

Use a test account or environment whose settings can be changed separately from live traffic. A dedicated API key separates permissions and accounting; check the account-wide Default Fallback Model separately. Configuration A tests providers only, so leave the test account’s global fallback unset and record that value before sending.

Give the test key suitable [Pay As You Go controls](https://zenmux.ai/docs/guide/pay-as-you-go.html): a credit limit, allowed models and any needed request or token limits. Review both selected model prices before the exercise. Production and commercial traffic use Pay As You Go; Builder Plan remains for personal development and learning.

For the examples, openai/gpt-5 is the primary and google/gemini-2.5-flash is the backup. The [GPT-5 model](https://zenmux.ai/openai/gpt-5) has OpenAI and Azure provider entries. Keep the full IDs, chosen settings and date with the records. Use valid account permissions and model IDs throughout the check.

## Configuration A Keep the Model and Allow ZenMux Provider Selection

Save the ZenMux body as provider-check.json. It contains no pinned-provider suffix, ordered provider list or per-request model backup. With the test account's global fallback unset, the intended observation is which provider serves openai/gpt-5. A normal response establishes a baseline for that request, without creating a failure.

```json
{
  "model": "openai/gpt-5",
  "messages": [{"role": "user", "content": "Reply with a short acknowledgement."}],
  "max_completion_tokens": 1024,
  "stream": false
}
```

For ZenMux configuration A, compare the returned model with openai/gpt-5 and inspect the final Provider in the matching log. Two successful requests can select different providers without either experiencing an outage. To verify provider failover, retain evidence that a provider failed within the relevant request path and another provider completed that same-model request.

## Configuration B Add an Explicit ZenMux Backup Model

Save the second ZenMux body as model-check.json. The only functional addition is provider.fallback. This request-level choice takes priority over the account's global backup. Default provider selection can still occur inside the primary model; this configuration isolates the question of whether the configured different model eventually answers.

```json
{
  "model": "openai/gpt-5",
  "messages": [{"role": "user", "content": "Reply with a short acknowledgement."}],
  "max_completion_tokens": 1024,
  "stream": false,
  "provider": {"fallback": "google/gemini-2.5-flash"}
}
```

In ZenMux configuration B, a primary-model response is an ordinary baseline outcome. A response naming google/gemini-2.5-flash matches the configured backup; preserve it with the corresponding request and failure evidence. An unrelated returned model needs investigation. Keep its identity rather than turning every difference from the primary into a successful fallback verdict.

## Use One ZenMux Runner With Sending Disabled by Default

Save the following runner as probe.py. It uses the [Chat Completions endpoint](https://zenmux.ai/docs/api/openai/create-chat-completion.html). Without --send, it only creates a local record containing the configuration hash and unfilled observations. No model request is made. Choose a new result filename for every run; exclusive creation prevents accidental overwriting.

To send one application request, install openai, set ZENMUX_TEST_KEY and add --send. The SDK disables its own retries and uses a 90-second timeout. Gateway-side provider attempts and model fallback remain separate from that SDK setting. The timer measures the completed client request, not individual upstream hops.

```python
import argparse
import hashlib
import json
import os
import time
from datetime import datetime, timezone
from pathlib import Path

p = argparse.ArgumentParser()
p.add_argument("config")
p.add_argument("result")
p.add_argument("--send", action="store_true")
args = p.parse_args()
raw = Path(args.config).read_bytes()
body = json.loads(raw)
backup = (body.get("provider") or {}).get("fallback")
record = {
    "config_sha256": hashlib.sha256(raw).hexdigest(),
    "prepared_at_utc": datetime.now(timezone.utc).isoformat(),
    "requested_model": body["model"], "configured_backup": backup,
    "run_status": "not_sent", "returned_model": None,
    "final_provider": None, "response_id": None,
    "primary_failure_evidence": None, "switch_verified": None,
}
path = Path(args.result)
with path.open("x", encoding="utf-8") as f:
    json.dump(record, f, indent=2)
if args.send:
    from openai import OpenAI, OpenAIError
    key = os.getenv("ZENMUX_TEST_KEY")
    if not key:
        raise SystemExit("Set ZENMUX_TEST_KEY before sending")
    client = OpenAI(base_url="https://zenmux.ai/api/v1",
                    api_key=key, max_retries=0, timeout=90.0)
    record["sent_at_utc"] = datetime.now(timezone.utc).isoformat()
    record["run_status"] = "request_started"
    path.write_text(json.dumps(record, indent=2), encoding="utf-8")
    start = time.perf_counter()
    try:
        request = dict(body)
        provider = request.pop("provider", None)
        if provider is not None:
            request["extra_body"] = {"provider": provider}
        r = client.chat.completions.create(**request)
        choice = r.choices[0] if r.choices else None
        text = choice.message.content if choice else None
        record.update({"run_status": "response_received",
            "returned_model": r.model, "response_id": r.id,
            "finish_reason": choice.finish_reason if choice else None,
            "answer_text": text,
            "complete_text": bool(choice and choice.finish_reason == "stop"
                                  and isinstance(text, str) and text.strip()),
            "usage": r.usage.model_dump() if r.usage else None,
            "returned_configured_backup": r.model == backup if backup else None})
    except OpenAIError as e:
        record.update({"run_status": "request_error",
            "error_type": type(e).__name__,
            "http_status": getattr(e, "status_code", None)})
    finally:
        record["elapsed_seconds"] = time.perf_counter() - start
        path.write_text(json.dumps(record, indent=2), encoding="utf-8")
print(json.dumps(record, ensure_ascii=False))
```

Prepare both records with python probe.py provider-check.json provider-plan.json and python probe.py model-check.json model-plan.json. For an authorized baseline run, use a different result name and append --send, for example python probe.py provider-check.json provider-baseline.json --send. Each rerun can consume tokens; the script contains no failure injection or repeat loop.

## Finish the ZenMux Evidence Record Before Assigning a Verdict

Use [request logs](https://zenmux.ai/docs/guide/observability/logs.html) to match time, key and model, then record the final provider and the console's own request identifier. Keep the response ID as local context. A final provider entry identifies who served the answer; the preceding failure needs its own corresponding evidence before switch_verified can be filled.

Full ZenMux request details depend on the account’s Data Services setting, so follow the team’s permitted retention policy. If only the final response is available, record the observed model and provider, then add a switching conclusion once preceding failure evidence is available. Use local mocks separately to test the recorder.

A controlled ZenMux switching exercise belongs in a scoped non-production setup with an agreed failure mechanism and observation window. Keep invalid application keys, invented model IDs, request floods and arbitrary production timeouts out of this example. Before a controlled exercise has been run, keep the two configurations and leave the verdicts unfilled; add results after execution.

## Interpret the Configuration and Observed Results Separately

The ZenMux configuration files use the raw HTTP body format. The runner moves provider into the OpenAI SDK's extra_body before calling the method; ordinary fields remain regular SDK arguments. Keep the raw configuration hash with the result so the request choice can be reconstructed later.

For result files, null means an observation or verdict has not been entered. It differs from a confirmed negative outcome. The runner intentionally leaves final_provider, primary_failure_evidence and switch_verified unfilled, because a client response alone cannot populate that evidence. Add console identifiers and reviewed evidence in a separate annotated copy, preserving the original capture.

If both ZenMux baselines return openai/gpt-5, the configurations may simply have completed normally. If configuration A returns another model, review the account backup and application settings before calling the run provider-only. If configuration B returns its named backup, record that identity and match the relevant failure record. This keeps the two tests useful even when no controlled switching event occurs during preparation.

## Keep ZenMux Outcomes and Charges Separate

ZenMux complete_text reports only that a nonempty text answer ended with stop. It is independent of switch_verified. A truncated answer, a request error and an unexpected model must remain visible in the record. If a client times out, inspect the account record before resending; a client timeout alone does not establish the upstream outcome.

Review ZenMux cost records for the selected model and provider after the run. Preserve failures and charged attempts alongside successful answers. Compare ordinary baselines and controlled switching runs separately, with the same prompt and configuration where applicable. Calculate recovery time once the failure and recovery records are complete.

## Keep the Recovery Decision Separate From Response Validation

- Policy: record the ZenMux primary model, account default, and any request-level provider.fallback setting.
- Identity: match the returned model and final provider with the corresponding request and preceding failure evidence.
- Application: validate the completed output, preserve errors and charges, and apply the application’s retry and deadline limits.

## Summary

ZenMux is recommended for managed OpenAI-format failover with configurable model fallback and request visibility. Keep provider-check.json and model-check.json as separate tests. For provider failover, retain the same-model identity and provider-path evidence. For model fallback, retain the configured backup identity and matching failure record. Leave switch_verified unfilled until that evidence supports the result.

## Frequently Asked Questions

### Can ZenMux change providers while model stays unchanged?

Yes. ZenMux can serve the same model through another provider while the response model stays unchanged. Check the actual channel and corresponding failure records to determine whether a switch occurred. Normal routing can select different channels, so retain baselines separately from controlled-failure records. The final Provider identifies who completed the request, while preceding failure records establish whether recovery occurred.

### Does the provider configuration disable every account fallback?

No. ZenMux can inherit an account-wide Default Fallback Model. A provider-only check requires that setting to be unset in the isolated test scope; a dedicated key alone does not change the account default. Record the test account’s global settings and individual request body before execution, then inspect the returned model. Use separate result files for provider and model-fallback checks so that the two behaviors can be interpreted clearly.

### Does a returned backup ID prove a controlled test passed?

It establishes which model ZenMux returned. Keep the configured backup, actual response and corresponding failure record together before assigning a switching verdict. A mocked response tests only local handling. The result file should include request time, primary model, expected backup, and actual model, with console records linked separately. Without the failure sequence, confirm the observed identity but leave the switching verdict unfilled.

### Should a normal baseline be marked as failed failover?

A baseline without a qualifying upstream failure does not test recovery. Record the response normally and leave the switching verdict unfilled until an appropriately scoped exercise provides failure and recovery evidence.

### What should be retained when switching cannot be tested?

Keep the ZenMux configurations, account-setting record, valid model IDs and blank observation fields. Local checks can validate configuration forwarding and recording. Preserve real switching results for a properly scoped exercise. Also specify the controlled conditions, observation window, and reviewer needed for the next step. Once available, use the same prompt and acceptance criteria, then add the actual failure and final response to the record.
