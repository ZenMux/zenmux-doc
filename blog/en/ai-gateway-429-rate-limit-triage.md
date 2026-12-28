# AI Gateway Rate Limit Handling: HTTP 429 Triage and Retries (2026)

English | [日本語](#ja)

A 429 response can mean traffic rose too quickly or spending reached a cap. Run `triage429.py` offline to check the error code and headers from one request. [ZenMux Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) has no default rate or concurrency limits. Workers sharing a key can hit its RPM or TPM limit if you turn on Enable Limits and set that limit for the key.

*Updated December 16, 2026.*

## A ZenMux 429 response

ZenMux can return the same [rate_limit error](https://zenmux.ai/docs/guide/advanced/error-codes.html) for a gateway limit and an upstream provider limit.

```json
{
  "error": {
    "code": "429",
    "type": "rate_limit",
    "message": "Rate limit exceeded"
  }
}
```

<a id="triage-script"></a>

Save the following script as `triage429.py`.

<details>
<summary><code>triage429.py</code></summary>

```python
#!/usr/bin/env python3
"""Inspect one saved HTTP 429 response locally. Python 3.8+, no dependencies.

Usage: python3 triage429.py zenmux response.headers response.json
Exit 0: a 429 was parsed, including undetermined cases.
Exit 2: invalid arguments, unreadable files, missing status or final non-429.
"""
import argparse
import json
import re
from pathlib import Path

ENDPOINTS = ("zenmux", "openai", "anthropic", "cloudflare", "other")
STATUS = re.compile(r"^HTTP/\d+(?:\.\d+)?[ \t]+([1-5]\d\d)(?:[ \t]|$)")
FIELDS = {
    "retry-after", "x-zenmux-requestid", "x-request-id", "request-id", "cf-ray"
}
for metric in ("requests", "tokens", "project-tokens", "project-requests"):
    for part in ("limit", "remaining", "reset"):
        FIELDS.add("x-ratelimit-{}-{}".format(part, metric))
for metric in ("requests", "tokens", "input-tokens", "output-tokens"):
    for part in ("limit", "remaining", "reset"):
        FIELDS.add("anthropic-ratelimit-{}-{}".format(metric, part))


def final_headers(path):
    """Read the last HTTP response, ignoring proxy handshakes and redirects."""
    status, headers, active = None, {}, False
    for line in path.read_bytes().decode("iso-8859-1").split("\n"):
        line = line.rstrip("\r")
        if line.startswith("HTTP/"):
            match = STATUS.match(line)
            if not match:
                raise ValueError("Malformed HTTP status line.")
            status, headers, active = int(match[1]), {}, True
        elif not line:
            active = False
        elif active:
            name, colon, value = line.partition(":")
            name = name.lower()
            if colon and name in FIELDS:
                headers[name] = value.strip()
    if status is None:
        raise ValueError("Missing HTTP status line in the header file.")
    if status != 429:
        raise ValueError("Final status was {}, expected 429.".format(status))
    return status, headers


def obj(value):
    return value if isinstance(value, dict) else {}


def token(value):
    """Ignore free text, nested objects and unexpected values."""
    if type(value) is int:
        return str(value)
    if isinstance(value, str) and re.fullmatch(r"[a-zA-Z0-9_.-]{1,96}", value):
        return value
    return None


def error_fields(endpoint, raw):
    try:
        body = obj(json.loads(raw.decode("utf-8-sig")))
    except (ValueError, RecursionError):
        body = {}
    err = obj(body.get("error"))
    kind = token(err.get("type"))
    code = token(err.get("code"))
    detail = token(obj(err.get("details")).get("error_code"))
    if endpoint == "cloudflare":
        # Cloudflare responses may wrap codes in an errors array.
        codes = [code, token(body.get("code"))]
        if isinstance(body.get("errors"), list):
            codes.extend(token(obj(item).get("code")) for item in body["errors"])
        code = "2018" if "2018" in codes else next((c for c in codes if c), None)
    return kind, code, detail


def classify(endpoint, kind, code, detail):
    if endpoint == "zenmux":
        return "undetermined", "Check enabled key limits and trace the request ID."
    if endpoint == "cloudflare" and code == "2018":
        return "gateway", "Reduce Unified Billing traffic across this account."
    if endpoint == "openai":
        if code == "api_key_spend_limit_exceeded":
            return "key", "Check this API key's monthly spend limit before retrying."
        for scope in ("organization", "project"):
            if code == scope + "_spend_limit_exceeded":
                return "provider", "Check the {} spend limit before retrying.".format(scope)
        if code == "slow_down":
            return "provider", "Reduce the request rate and ramp up gradually."
        if code == "rate_limit_exceeded":
            return "provider", "Check the rate counters and honor Retry-After if present."
        if code == "insufficient_quota" or kind == "insufficient_quota":
            return "provider", "Check billing and available quota before retrying."
    if endpoint == "anthropic":
        if detail == "enforced_spend_limit_reached":
            return "provider", "Pause until spending access resumes."
        if detail == "ramp_limit_exceeded":
            return "provider", "Reduce the request rate and ramp up gradually."
        if kind == "rate_limit_error":
            return "provider", "Check spend and rate limits before retrying."
    return "undetermined", "Check the destination and request logs before retrying."


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("endpoint", choices=ENDPOINTS)
    parser.add_argument("headers", type=Path)
    parser.add_argument("body", type=Path)
    args = parser.parse_args()
    try:
        status, headers = final_headers(args.headers)
        kind, code, detail = error_fields(args.endpoint, args.body.read_bytes())
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
    layer, action = classify(args.endpoint, kind, code, detail)
    print(json.dumps({
        "status": status, "layer": layer, "action": action,
        "type": kind, "code": code, "detail": detail, "headers": headers
    }, indent=2))


if __name__ == "__main__":
    main()
```

</details>

Run these commands in the same directory. They create a sample header file and JSON body, then run the script with Python 3.8 or later. The examples use a POSIX shell and require no API key.

```bash
printf '%s\n' 'HTTP/2 429' '' > sample.headers
cat > sample.json <<'JSON'
{"error":{"code":"429","type":"rate_limit","message":"Rate limit exceeded"}}
JSON
python3 triage429.py zenmux sample.headers sample.json
```

### Expected output

```json
{
  "status": 429,
  "layer": "undetermined",
  "action": "Check enabled key limits and trace the request ID.",
  "type": "rate_limit",
  "code": "429",
  "detail": null,
  "headers": {}
}
```

The response gives the error type but no clue about which limit fired. The script returns undetermined. If the saved headers include `X-ZenMux-RequestId`, you’ll find its value under headers in the output.

## Running triage429.py on a saved response

Pass the destination first, then the header and body files from the same request attempt. The script uses the Python standard library and makes no network calls.

```bash
python3 triage429.py zenmux response.headers response.json
```

Choose the first argument by the host that received the request. An OpenAI SDK client pointed at zenmux.ai takes zenmux.

| Argument | Destination | What the script checks |
|---|---|---|
| zenmux | ZenMux | A generic rate_limit needs a log lookup. |
| openai | OpenAI API, direct | The error code distinguishes a key cap from a project or organization cap. |
| anthropic | Anthropic API, direct | The error type and the Messages API error.details.error_code field |
| cloudflare | Cloudflare AI Gateway | Unified Billing error code 2018 |
| other | Another gateway or unknown destination | The script reports undetermined. |

### Saving the response with curl

Add the following options to the curl command you already use. If your application retries, give each attempt a separate pair of files.

```text
--dump-header response.headers --output response.json
```

- `response.headers` must include the HTTP status line. If curl saves several header blocks, the script reads the last one. It exits with status 2 if the final HTTP status is missing or differs from 429.
- `response.json` holds the original response body. If it’s empty or contains HTML, the script can still read the status and headers.
- The script exits with status 0 after parsing a 429, including one with layer set to undetermined. Read layer and action before deciding whether to retry.

Keep the captured files private. Headers can contain cookies, and error messages can repeat user input. The script omits cookies and message text, but its output can include request IDs.

## Error codes for keys, gateways and providers

The layer field points to the key, gateway or provider. If the response lacks a specific signal, the script returns undetermined. The action field explains what to check next.

The table pairs each error signal with the script’s layer value and the next step.

| Destination and signal | layer | Next step |
|---|---|---|
| ZenMux<br>rate_limit | undetermined | Check the key settings and look up the request ID. |
| OpenAI<br>api_key_spend_limit_exceeded | key | Check the project key’s monthly spending cap. |
| OpenAI<br>slow_down | provider | Reduce the rate, then increase it gradually. |
| Cloudflare<br>Unified Billing 2018 | gateway | Reduce traffic across gateways in the same account. |
| Anthropic<br>enforced_spend_limit_reached | provider | Pause until spending access resumes. |
| Anthropic<br>ramp_limit_exceeded | provider | Reduce the rate and ramp up gradually. |

### Cloudflare Unified Billing

Cloudflare error 2018 applies across all gateways in one account. Moving the same traffic to another gateway under that account still consumes the shared allowance.

### OpenAI API key spending limits

To test a monthly spending limit on an OpenAI project key, reuse the sample status line and save this error code in a new file.

```bash
printf '%s\n' '{"error":{"code":"api_key_spend_limit_exceeded"}}' > key.json
python3 triage429.py openai sample.headers key.json
```

The script returns "layer": "key". For organization_spend_limit_exceeded and project_spend_limit_exceeded, it returns "layer": "provider". The cap applies to the whole organization or project, so a new key in the same scope won’t help.

### Anthropic Messages API

Anthropic can return rate_limit_error for a sudden traffic spike or a monthly spending cap. On the Messages API, check error.details.error_code. A missing Retry-After header alone can’t tell you which limit applied.

This example simulates an organization reaching its tier’s monthly cap. The script copies the nested error code to detail and returns “Pause until spending access resumes.”

```bash
cat > spend.json <<'JSON'
{
  "error": {
    "type": "rate_limit_error",
    "details": {"error_code": "enforced_spend_limit_reached"}
  }
}
JSON
python3 triage429.py anthropic sample.headers spend.json
```

If the nested code is ramp_limit_exceeded, Anthropic has limited how quickly traffic can increase. Reduce the request rate and bring it back up gradually.

## Rate limit headers and retry timing

OpenAI reports reset intervals as durations. Anthropic uses timestamps for its reset fields. The script preserves the original values and converts header names to lowercase.

These fields help distinguish a burst of requests from a spike in token usage.

| Response header | Meaning | What to check |
|---|---|---|
| OpenAI<br>x-ratelimit-remaining-requests | Requests remaining | Combined request rate across workers |
| OpenAI<br>x-ratelimit-remaining-tokens | Tokens remaining | Size of recent inputs and requested outputs |
| OpenAI<br>x-ratelimit-reset-tokens | Time until the token limit resets | Duration and unit, such as 3s |
| Anthropic<br>anthropic-ratelimit-requests-reset | Reset time in RFC 3339 format | Time remaining until the stated timestamp |
| Anthropic<br>anthropic-ratelimit-input-tokens-remaining | Rounded input token allowance | Long inputs or repeated context |
| Anthropic<br>anthropic-ratelimit-output-tokens-remaining | Rounded output token allowance | Length of recent responses |

For a project token limit, OpenAI can also return x-ratelimit-remaining-project-tokens and x-ratelimit-reset-project-tokens. A project can exhaust its own allowance while the organization still has tokens available.

### Retry-After

When a temporary limit produces Retry-After in seconds, count the delay from when the response arrived. If the value is an HTTP date, wait until that time. If the limit is temporary and no delay is given, use exponential backoff with jitter and cap the wait.

For example, if Retry-After is 30 and the response arrived 18 seconds ago, wait at least 12 more seconds. The script reports the header value as received, so it still prints 30.

An SDK may have retried before your application saw the 429. If both layers retry, each new application call can start another round of SDK attempts.

Choose one component to manage retries. Count all attempts against the same deadline and stop when there’s too little time for another call.

## ZenMux key limits and provider routing

If `triage429.py` returns undetermined for ZenMux, compare the request log with the key settings. A worker can hit a shared key’s limit on its first call if other workers have already used the allowance.

1. Find `X-ZenMux-RequestId` in the saved headers. If [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) was enabled at the time, search [Request Logs](https://zenmux.ai/docs/guide/observability/logs.html) for that ID. Check the time, model and provider if available.
2. In the Pay As You Go key settings, check Enable Limits. If it’s on and an RPM or TPM limit is set, compare that limit with the per-minute totals across all workers using the key. Include SDK retries.
3. If you hit the requests-per-minute limit (RPM), stagger request starts across workers. For a tokens-per-minute limit (TPM), move large inputs to a later window or reduce the tokens sent per minute.
4. Check [provider routing](https://zenmux.ai/docs/guide/advanced/provider-routing.html) if the upstream provider is at capacity. ZenMux automatically switches to another available provider for the same model when the route allows it. A route pinned to one provider has no alternative.

### Resuming a partial code review

Suppose a bot posts comments on the parser and then hits a 429 while reviewing the tests. Compare the queued commit SHA with the pull request’s current head. If they match, resume at the first unfinished file. If a comment went unacknowledged, check whether it was posted before sending it again.

## Summary

Check the budget when spending reaches a cap, and slow down traffic when the limit is temporary. Choose ZenMux if several workers share a key and your application needs to keep the same model during upstream congestion. You can cap traffic per key and let ZenMux switch between eligible providers as capacity changes.

## FAQ

### Does HTTP 429 alone identify an upstream rate limit?

No. Both the gateway and the provider can return 429. Check the error code and the request log for the same attempt.

### Why does the script need the destination name?

Each service defines its own error fields. The destination tells the script which rules apply, even if you used the same SDK for every call.

### Can I use the script if the response body is HTML?

Yes. The script reads the status and selected headers. The JSON error fields are null, and layer is undetermined.

### Does a remaining token count of zero prove the key hit its limit?

No. The counter may apply to a project or organization. Anthropic also rounds its remaining input and output token counts to the nearest thousand.

### Should I retry every 429 after a delay?

No. Retry a temporary limit if the wait fits within your deadline. If you’ve reached a spending cap, wait until the allowance resets or the cap changes.

### Can switching providers resolve a ZenMux key limit?

No. The limit applies to the key across providers. Adjust the combined request or token rate of all workers sharing that key.

---

<a id="ja"></a>

## AIゲートウェイのレート制限対策：HTTP 429エラーの切り分けと再試行（2026年版）

リクエストが急増したときも、支出が上限に達したときも、HTTP 429が返ることがあります。triage429.pyを使うと、1件のレスポンスに含まれるエラーコードとヘッダーをオフラインで調べられます。[ZenMuxのPay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html)では、初期設定でリクエストのレートや同時実行数に上限はありません。共有キーでEnable LimitsをオンにしてRPMやTPMの上限を設定した場合は、複数のワーカーの合計でその上限に達することがあります。

*2026年12月16日更新。*

### ZenMuxの429エラーの例

ZenMuxでは、ゲートウェイ側とプロバイダー側のどちらで制限がかかっても、次のような[rate_limitエラー](https://zenmux.ai/docs/guide/advanced/error-codes.html)が返ることがあります。

```json
{
  "error": {
    "code": "429",
    "type": "rate_limit",
    "message": "Rate limit exceeded"
  }
}
```

[`triage429.py`](#triage-script) を保存したディレクトリで、以下のコマンドを実行します。サンプルのヘッダーと本文を別々のファイルに保存し、Python 3.8以降で解析します。コマンドの実行にはPOSIX互換シェルを使います。APIキーは不要です。

```bash
printf '%s\n' 'HTTP/2 429' '' > sample.headers
cat > sample.json <<'JSON'
{"error":{"code":"429","type":"rate_limit","message":"Rate limit exceeded"}}
JSON
python3 triage429.py zenmux sample.headers sample.json
```

#### 想定される出力

```json
{
  "status": 429,
  "layer": "undetermined",
  "action": "Check enabled key limits and trace the request ID.",
  "type": "rate_limit",
  "code": "429",
  "detail": null,
  "headers": {}
}
```

この例では、エラーの種類は分かりますが、どこで制限がかかったかは特定できないため、layerはundeterminedになります。保存したヘッダーにX-ZenMux-RequestIdが含まれていれば、出力のheadersでその値を確認できます。

### 保存したレスポンスをtriage429.pyで調べる方法

第1引数に送信先を指定し、続けて同じリクエストで保存したヘッダーと本文のファイルを渡します。スクリプトはPythonの標準ライブラリだけで動作し、外部と通信しません。

```bash
python3 triage429.py zenmux response.headers response.json
```

第1引数はリクエストの送信先ホストに合わせます。OpenAI SDKを使っていても、送信先がzenmux.aiならzenmuxを指定します。

| 引数 | 送信先 | 判定に使う情報 |
|---|---|---|
| zenmux | ZenMux | rate_limitだけでは特定できないため、ログと照合 |
| openai | OpenAI APIに直接送信 | エラーコードからキー、プロジェクト、組織のどの上限に達したかを判定 |
| anthropic | Anthropic APIに直接送信 | エラーの種類とMessages APIのerror.details.error_code |
| cloudflare | Cloudflare AI Gateway | Unified Billingのエラーコード2018 |
| other | その他のゲートウェイ、または送信先が不明 | 判定結果はundetermined |

#### curlでレスポンスを保存する方法

普段使っているcurlコマンドに次のオプションを追加します。アプリ側で再試行する場合は、リクエストを送るたびに保存先のファイル名を変えてください。

```text
--dump-header response.headers --output response.json
```

- response.headersにはHTTPステータス行が必要です。ヘッダーが複数組ある場合は、最後の組を読み取ります。ステータス行が見つからない場合や最後のステータスが429以外の場合は、終了コード2で処理を終了します。
- response.jsonにはレスポンス本文をそのまま保存します。本文が空でもHTMLでも、ステータスとヘッダーは読み取れます。
- 429を解析できた場合、layerがundeterminedでも終了コードは0です。再試行するかどうかはlayerとactionを見て判断します。

保存したファイルはアクセスを制限したディレクトリで管理してください。ヘッダーにはCookie、エラーメッセージにはユーザーの入力が含まれることがあります。スクリプトはCookieとメッセージ本文を出力しませんが、リクエストIDは出力に含まれる場合があります。

### APIキー、ゲートウェイ、プロバイダー別のエラーコード

layerには、制限がかかった箇所を示すkey、gateway、providerのいずれかが入ります。レスポンスから判別できない場合はundeterminedになります。次に確認する項目はactionに表示されます。

主なエラーと、スクリプトが返すlayerおよび対応の目安をまとめました。

| 送信先とエラー | layer | 次の対応 |
|---|---|---|
| ZenMux<br>rate_limit | undetermined | キーの設定を確認し、リクエストIDでログを検索します。 |
| OpenAI<br>api_key_spend_limit_exceeded | key | プロジェクトのAPIキーに設定した月間支出上限を確認します。 |
| OpenAI<br>slow_down | provider | 送信頻度を下げてから、徐々に戻します。 |
| Cloudflare<br>Unified Billing 2018 | gateway | 同じアカウント内のゲートウェイ全体で送信量を減らします。 |
| Anthropic<br>enforced_spend_limit_reached | provider | 支出制限が解除されるまで呼び出しを休止します。 |
| Anthropic<br>ramp_limit_exceeded | provider | 送信頻度を下げてから、徐々に戻します。 |

#### CloudflareのUnified Billing

Cloudflareのエラーコード2018は、同じアカウント内の全ゲートウェイで共有する上限に達したことを示します。送信先を同じアカウントの別のゲートウェイに変えても、同じ利用枠を消費します。

#### OpenAI APIキーの月間支出上限

OpenAIのプロジェクトで発行したAPIキーが月間支出上限に達した場合を試します。先ほどのステータス行を使い、次のエラーコードを新しいファイルに保存します。

```bash
printf '%s\n' '{"error":{"code":"api_key_spend_limit_exceeded"}}' > key.json
python3 triage429.py openai sample.headers key.json
```

この例では "layer": "key" が返ります。organization_spend_limit_exceededまたはproject_spend_limit_exceededの場合は "layer": "provider" になります。上限は組織またはプロジェクト全体に適用されるため、同じ組織やプロジェクト内でキーを追加しても、その上限は変わりません。

#### Anthropic Messages API

Anthropicでは、トラフィックが急増したときも、月間支出上限に達したときもrate_limit_errorが返ることがあります。Messages APIではerror.details.error_codeを確認します。Retry-Afterヘッダーがないという情報だけでは、どちらの制限かは判別できません。

次の例は、利用ティアごとの月間支出上限に達した場合のものです。スクリプトはerror.details.error_codeの値をdetailに入れ、actionに「Pause until spending access resumes.」と表示します。

```bash
cat > spend.json <<'JSON'
{
  "error": {
    "type": "rate_limit_error",
    "details": {"error_code": "enforced_spend_limit_reached"}
  }
}
JSON
python3 triage429.py anthropic sample.headers spend.json
```

同じ項目がramp_limit_exceededなら、リクエストの急増を受けてAnthropicが制限をかけています。送信頻度を下げ、徐々に戻してください。

### レート制限ヘッダーと再試行のタイミング

OpenAIのリセット値は回復までの時間を、Anthropicのリセット値は回復する時刻を表します。スクリプトはヘッダー名を小文字にそろえ、値は元のまま出力します。

リクエスト数とトークン使用量のどちらが急増したかを調べるには、次の項目を確認します。

| レスポンスヘッダー | 意味 | 確認する項目 |
|---|---|---|
| OpenAI<br>x-ratelimit-remaining-requests | 残りのリクエスト数 | 全ワーカーの合計送信頻度 |
| OpenAI<br>x-ratelimit-remaining-tokens | 残りのトークン数 | 直近の入力と指定した出力の長さ |
| OpenAI<br>x-ratelimit-reset-tokens | トークン枠の回復までの時間 | 3sなど、数値と時間の単位 |
| Anthropic<br>anthropic-ratelimit-requests-reset | RFC 3339形式のリセット時刻 | 指定時刻までの残り時間 |
| Anthropic<br>anthropic-ratelimit-input-tokens-remaining | 入力トークンの残量（丸め後） | 長い入力や繰り返し送った文脈 |
| Anthropic<br>anthropic-ratelimit-output-tokens-remaining | 出力トークンの残量（丸め後） | 直近の応答の長さ |

プロジェクトにトークン上限がある場合、OpenAIはx-ratelimit-remaining-project-tokensとx-ratelimit-reset-project-tokensを返すことがあります。組織全体には余裕があっても、特定のプロジェクトではすでに上限に達している場合があります。

#### Retry-Afterの読み方

一時的なレート制限でRetry-Afterに秒数が指定されている場合は、レスポンスを受け取った時点から数えます。日時が指定されている場合は、その時刻まで待ちます。一時的な制限で待ち時間の指定がない場合は、待ち時間に上限を設け、ランダムなばらつきを加えながら再試行の間隔を指数的に延ばします。

たとえばRetry-Afterが30で、受信から18秒たっていれば、あと12秒以上待ちます。スクリプトは受信時の値をそのまま返すので、表示は30のままです。

アプリが429を受け取る前に、SDKがすでに再試行している場合があります。両方で再試行を有効にすると、アプリから呼び出すたびにSDK側でも再試行が始まります。

再試行はアプリかSDKのどちらか一方で管理します。すべての試行に共通の期限を設け、次の呼び出しを終える時間が残っていなければ打ち切ります。

### ZenMuxのキー別上限とプロバイダーの切り替え

triage429.pyでZenMuxのレスポンスを調べてundeterminedと出たら、リクエストログとキーの設定を照合します。上限を設定したキーを複数のワーカーが共有していると、あるワーカーは最初の1件で429を受け取ることがあります。

1. リクエストの特定：保存したヘッダーでX-ZenMux-RequestIdを探します。リクエスト時に[Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html)が有効だった場合は、そのIDで[リクエストログ](https://zenmux.ai/docs/guide/observability/logs.html)を検索します。時刻とモデルを確認し、プロバイダー名が記録されていれば、そちらも確認します。
2. キーの設定：Pay As You GoのキーでEnable Limitsをオンにし、RPMまたはTPMの上限を設定しているか確認します。設定済みなら、そのキーを使う全ワーカーのリクエスト数やトークン数を1分単位で集計し、SDKの再試行分も含めて上限と照合します。
3. 送信量の調整：1分あたりのリクエスト数（RPM）が上限に達したら、ワーカーごとに送信時刻をずらします。1分あたりのトークン数（TPM）が上限に達したら、大きな入力を次の時間帯に回すか、1分間に送るトークン数を減らします。
4. プロバイダーの確認：プロバイダーの処理能力が不足している場合は、[ルーティング設定](https://zenmux.ai/docs/guide/advanced/provider-routing.html)を確認します。同じモデルを扱う別のプロバイダーに空きがあり、ルートの設定で切り替えが許可されていれば、ZenMuxが自動で切り替えます。1社だけに固定したルートには、切り替え先がありません。

#### 中断したコードレビューの再開

ボットがパーサーへのコメントを投稿した後、テストコードのレビュー中に429が返ったとします。キューに保存したコミットSHAをプルリクエストの最新のコミットSHAと照合し、一致していれば、レビューが終わっていない最初のファイルから再開します。コメントの投稿結果が分からない場合は、再送する前に投稿済みかどうかを確認します。

### まとめ

支出上限に達した場合は予算を確認し、一時的なレート制限なら送信頻度を下げます。複数のワーカーでキーを共有し、プロバイダーが混雑しても同じモデルを使い続けたい場合は、ZenMuxが適しています。キーごとに上限を設定でき、プロバイダーの処理能力が不足したときには、ZenMuxがルート上で利用できる別のプロバイダーに切り替えます。

### よくある質問

#### HTTP 429だけでプロバイダー側の制限だと判断できますか？

いいえ。ゲートウェイとプロバイダーのどちらも429を返すことがあります。エラーコードと、そのリクエストに対応するログを確認してください。

#### 送信先を指定するのはなぜですか？

サービスごとにエラーの形式が異なるためです。同じSDKを使っていても、スクリプトは実際の送信先に合わせて判定方法を切り替えます。

#### レスポンス本文がHTMLでも解析できますか？

はい。ステータスと対象のヘッダーを読み取ります。JSONのエラー項目はnull、layerはundeterminedになります。

#### トークンの残量が0なら、キーの上限に達したと判断できますか？

いいえ。プロジェクトや組織全体の残量を示している場合があります。また、Anthropicは入力と出力のトークン残量をそれぞれ1,000トークン単位に丸めて返します。

#### 429エラーが出たら、毎回しばらく待って再試行すべきですか？

いいえ。一時的な制限で、待っても処理期限に間に合う場合は再試行します。支出上限に達していたら、利用枠がリセットされるか、上限が変更されるまで待ちます。

#### プロバイダーを切り替えるとZenMuxのキーに設定した上限は解除されますか？

いいえ。プロバイダーを切り替えても、そのキーの上限は変わりません。キーを共有するワーカー全体で、リクエスト数やトークン使用量を調整してください。
