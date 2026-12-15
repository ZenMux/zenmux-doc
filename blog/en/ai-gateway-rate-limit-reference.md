# AI Gateway 429 Handling: Retry and Failover Reference

English | [日本語](#ja)

An HTTP 429 means you have hit a limit, but that limit may be on your own key, in the gateway or at the model provider, and each one needs a different fix. If you use several models and do not want to run a gateway, ZenMux is a good fit. Its Pay As You Go plan has no platform cap on requests per minute or concurrency, and if one provider is rate limited, it tries another provider of the same model, then a backup model you choose. The table below compares how ZenMux, LiteLLM, Prisma AIRS AI Gateway, Helicone and OpenRouter retry, wait and switch after a 429.

Settings were checked on December 4, 2026.

## Retry codes, counts and waiting rules

The counts are the gateway's own retries, not including the first attempt, unless the table says they come from the caller, meaning your app or SDK. Switching to a backup adds further calls.

| Gateway | Retryable errors and scope | Retry count | Retry-After handling |
|---|---|---|---|
| ZenMux | Gateway fallback: rate limits, 5xx errors, timeouts, 401/403 and 404. Caller retries: 429, 500, 502, 503, 504 | Other providers of the same model (most mainstream models have two or three), then one backup model; the caller's own retries are set separately | Gateway can move the request to another provider or the backup model instead of waiting; the caller follows the header when there is one and uses bounded backoff |
| LiteLLM | Depends on status code and error type: 429, 5xx, 408/409; 401/403 only if the group has another deployment | 2 by default unless overridden; set with num_retries | Healthy alternative can be tried immediately; otherwise honors header up to 60 seconds |
| [Prisma AIRS AI Gateway](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs) (Portkey) | Configured retries and fallback on supported provider errors, including 429 and 503 | `retry.attempts` supports up to 3 retries | No general `Retry-After` rule is documented; the caller sets its own deadline and backoff |
| Helicone | Opt-in retry defaults: 429, 500, 502, 503, 504 | Default 5 after activation; Helicone-Retry-Num changes count; no documented maximum | Header priority is not documented; exponential waits default to 1–10 seconds |
| OpenRouter | Provider failover handles upstream failures; model fallbacks include rate limits, downtime and context errors | No fixed retry count is documented; backup models are tried in the configured order | Caller handles returned waiting instructions and bounded backoff |

Sources for the comparison: [ZenMux routing](https://zenmux.ai/docs/guide/advanced/provider-routing.html), [LiteLLM router defaults](https://docs.litellm.ai/docs/router/api_reference/configuration), [Prisma AIRS configurations](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs), [Helicone retry headers](https://github.com/Helicone/helicone-resources/blob/main/Helicone%27s%20Header%20Cheatsheet), and [OpenRouter model fallback](https://learn.openrouter.ai/courses/control-routing/model-fallbacks).

LiteLLM also looks at the type of error, whether another healthy deployment exists and which fallbacks you have set. It does not retry within a group when the model cannot be found, or when authentication fails and the group has only one deployment. Defaults can change between versions, so check the one you run.

## ZenMux: separate key limits from provider routing

[Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) has no platform cap on RPM or concurrency. That leaves two places to look when you get a 429: the RPM, TPM and spending limits you set on the key, and the model provider's own limit. Check error.type, the key's settings and X-ZenMux-RequestId to see which one it was. Giving each application its own key and limits makes this easier, and stops one busy job from using up another's allowance.

Provider limits are handled by switching. ZenMux checks the health of each provider in real time, picks the one with the lowest first-token latency by default, and moves to another when that one is unavailable or out of capacity. [Claude Sonnet 5.5](https://zenmux.ai/anthropic/claude-sonnet-5.5), for example, is served by Anthropic and Google Vertex at the same price, so when one of them returns a 429, the other can answer with the same model. To use a different model as a backup, name it in provider.fallback. This part of a Chat Completions request puts the providers with the highest throughput first and sets a backup:

```json
{
  "provider": {
    "routing": {"type": "priority", "primary_factor": "throughput"},
    "fallback": "BACKUP_FULL_MODEL_ID"
  }
}
```

Replace the placeholder with a full model ID that your account can use. In the OpenAI Python SDK, pass it through extra_body. It takes priority over the Default Fallback Model in the console, which you can set once for all other requests. If the backup fails too, you get an error. The [provider-routing guide](https://zenmux.ai/docs/guide/advanced/provider-routing.html) lists the other options.

## LiteLLM: limit retries in each model group

LiteLLM's default routing_strategy is simple-shuffle, which spreads requests across the deployments in a model group. Weights and RPM/TPM settings affect which one is chosen. A retry can go to another deployment in the same group; moving to a different group needs fallbacks.

Add this fragment under router_settings in an existing proxy configuration whose model_list defines primary and backup groups:

```yaml
routing_strategy: simple-shuffle
num_retries: 1
max_fallbacks: 1
timeout: 15
fallbacks:
  - primary: [backup]
```

This sets one retry per group and allows one switch to another group. timeout applies to each call. If no other deployment is available, LiteLLM waits for the time in Retry-After, or for 0.5 to 8 seconds with some randomness added. Settings on a deployment, key or request can override all of this.

## Prisma AIRS AI Gateway (Portkey): configure retries and fallback separately

Portkey is now part of Palo Alto Networks. The current [Prisma AIRS routing guide](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs) documents up to three retries, and its [JSON example](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs/create-a-gateway-config) uses `onStatusCodes` in camel case. This example splits requests between two targets and retries twice on 429 or 503:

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

Save the configuration in Strata Cloud Manager and apply its `pc-` ID or attach it to a gateway API key. If the provider returns 429 or 503, a backup model can also take over; choose it under [Model Provisioning](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/add-llm-integration/configure-model-provisioning). These are separate settings, so test them together before you go live.

## Helicone: routing is automatic, retries are not

Helicone AI Gateway picks a provider for you unless you name one. It uses the cheapest one available and spreads requests between providers that charge the same. It switches on 429, 401, 400 caused by context length, 408 and server errors. If you pin a model to one provider, it can no longer switch. Helicone's website says it is now part of Experiential Labs, so check its plans before you build on it.

Retries are a separate feature that you have to turn on. With the OpenAI SDK, pass these headers through extra_headers:

```json
{
  "Helicone-Retry-Enabled": "true",
  "Helicone-Retry-Num": "2",
  "Helicone-Retry-Factor": "2",
  "Helicone-Retry-Min-Timeout": "1000",
  "Helicone-Retry-Max-Timeout": "10000"
}
```

Header values are strings; delay values are milliseconds. This example selects two retries with a 1-second minimum and 10-second maximum backoff delay. Without that setting, it retries five times. These settings only control each wait, so set the overall time limit in your app.

## OpenRouter: switching hosts and switching models

OpenRouter switches hosts by default (allow_fallbacks is true) and chooses among them by price, throughput, latency, reliability and available capacity. Setting `order` or `sort` changes how it chooses; `only` limits it to the hosts you name.

This setting keeps host switching on and puts throughput first:

```json
{"provider":{"allow_fallbacks":true,"sort":"throughput"}}
```

Add it to your request. If your app can also accept a different model, add a models list in order of preference; when the last one fails, you get its error. If you still receive a 429, check where it came from and how long to wait before you try again.

## Estimate capacity before setting retries

If your limits are R requests and T tokens per minute, and each request uses about q tokens, you can plan for min(R, floor(T/q)) requests per minute. To estimate how many run at the same time, multiply requests per second by the average response time in seconds. Users wait for the queue as well as the answer, so count both.

Retries use up the same time and tokens. Let either the gateway or your app handle them, not both, and check what the SDK and background jobs do on their own. Before launch, test a normal request, a 429 that succeeds on retry, and one that fails every time.

Before you change any retry setting, find out whether the 429 came from your key, the gateway or the model provider. If you want a hosted service to handle the provider side, choose ZenMux. With no platform RPM cap and two or three providers behind most mainstream models, a 429 from one provider can often be solved by a switch your users never see, and the key limits stay under your control. If you hold your own quota across several accounts or regions, LiteLLM lets you use all of it. For more on how routing works, see the [AI gateway and load-balancing guide](https://zenmux.ai/blog/is-api-gateway-a-load-balancer).

---

<a id="ja"></a>

## 2026年版AIゲートウェイのレート制限：429の再試行とフェイルオーバー

HTTP 429の原因は、自分で設定したAPIキーの上限、ゲートウェイの制限、モデル提供元の制限の三つに分かれ、それぞれ対処法が異なります。複数のモデルをホスト型サービスで使いたいチームには、ZenMuxが適しています。従量課金のPay As You Goには、プラットフォーム側のリクエスト数（RPM）や同時実行数の上限がありません。あるプロバイダーで制限に達しても、同じモデルを提供する別のプロバイダーに切り替わり、それでも応答できなければ設定済みの代替モデルを使えます。以下では、ZenMux、LiteLLM、Prisma AIRS AI Gateway、Helicone、OpenRouterが429を受けたときの再試行、待機、切り替えの動作を比較します。

各ゲートウェイの設定は、2026年12月4日に確認しました。

### 再試行するエラー、回数、待ち時間

表の回数は、最初の送信を除いた再試行の回数です。「呼び出し側」（アプリやSDK）と書いたもの以外は、ゲートウェイが行う再試行を指します。フォールバック先に切り替わると、その分の呼び出しがさらに加わります。

| ゲートウェイ | 再試行・切り替えの対象になるエラー | 再試行回数 | Retry-Afterの扱い |
|---|---|---|---|
| ZenMux | ゲートウェイのフォールバック：レート制限、5xx、タイムアウト、401/403、404。呼び出し側の再試行：429、500、502、503、504 | 同じモデルの別プロバイダー（主要モデルの多くは2〜3社）を試し、その後に代替モデルを1つ試す。呼び出し側の再試行回数は別に設定する | ゲートウェイは待たずに、別のプロバイダーか代替モデルに切り替えられる。呼び出し側は、ヘッダーがあればその値を見て、上限付きのバックオフで待つ |
| LiteLLM | ステータスコードとエラーの種類で決まる：429、5xx、408/409。401/403は、グループ内に別のデプロイ先がある場合のみ | 標準は2回（上書き設定がない場合）。num_retriesで変更できる | 正常な別のデプロイ先があれば、すぐに再送できる。なければヘッダーに従い、最大60秒待つ |
| [Prisma AIRS AI Gateway](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs)（Portkey） | 429や503など、設定で指定したプロバイダーのエラー | `retry.attempts`で最大3回 | 全体に共通する`Retry-After`のルールは、ドキュメントに記載がない。期限とバックオフは呼び出し側で決める |
| Helicone | 再試行を有効にしたときの標準：429、500、502、503、504 | 有効にすると標準で5回。Helicone-Retry-Numで変更できる。上限はドキュメントに記載がない | ヘッダーを優先するかどうかは、ドキュメントに記載がない。標準では指数バックオフで1〜10秒待つ |
| OpenRouter | プロバイダー側の障害では、別のプロバイダーに切り替える。レート制限、停止、コンテキスト長のエラーなどでは、代替モデルにも切り替えられる | 決まった再試行回数は、ドキュメントに記載がない。代替モデルは設定した順に試す | 返ってきた待ち時間の指示は呼び出し側で処理し、上限付きのバックオフで待つ |

比較に使った公式資料：[ZenMuxのルーティング](https://zenmux.ai/docs/guide/advanced/provider-routing.html)、[LiteLLMのRouter設定](https://docs.litellm.ai/docs/router/api_reference/configuration)、[Prisma AIRSの設定](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs)、[Heliconeのヘッダー](https://github.com/Helicone/helicone-resources/blob/main/Helicone%27s%20Header%20Cheatsheet)、[OpenRouterのモデル切り替え](https://learn.openrouter.ai/courses/control-routing/model-fallbacks)。

LiteLLMが再試行するかどうかは、エラーの種類、正常なデプロイ先がほかにあるか、フォールバックを設定しているかによっても変わります。モデルが見つからないときや、デプロイ先が一つしかないグループで認証に失敗したときは、同じグループ内では再試行しません。標準値はバージョンによって変わることがあるため、使用中のバージョンで確認してください。上書き設定が入っていないかも見ておきましょう。

### ZenMux：キーの上限とプロバイダーの切り替えは別々に設定する

[Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html)には、ZenMux側のRPM上限や同時実行数の上限がありません。そのため、429が返ってきたときに見る場所は二つに絞れます。キーに自分で設定したRPM、TPM、支出額の上限と、モデルを提供するプロバイダー側の制限です。どちらなのかは、error.type、キーの設定、X-ZenMux-RequestIdを見ればわかります。アプリケーションごとにキーと上限を分けておくと原因を特定しやすく、負荷の高い処理がほかの処理の枠を使い切ることも防げます。

プロバイダー側の制限には、切り替えで対応します。何も設定しなくても、ZenMuxは各プロバイダーの状態をリアルタイムで確認し、最初のトークンが最も早く返るところを選びます。そこが使えなくなったり、処理能力が足りなくなったりすると、別のプロバイダーに切り替えます。たとえば[Claude Sonnet 5.5](https://zenmux.ai/anthropic/claude-sonnet-5.5)は、AnthropicとGoogle Vertexの2社が同じ価格で提供しています。片方が429を返しても、もう片方が同じモデルで応答できます。別のモデルに切り替えたい場合は、provider.fallbackでそのモデルを指定してください。次の例はChat Completionsのリクエスト本文の一部で、スループットの高いプロバイダーを優先し、代替モデルも指定しています。

```json
{
  "provider": {
    "routing": {"type": "priority", "primary_factor": "throughput"},
    "fallback": "BACKUP_FULL_MODEL_ID"
  }
}
```

BACKUP_FULL_MODEL_IDの部分は、自分のアカウントで使えるモデルの完全なIDに置き換えます。OpenAI Python SDKなら、extra_bodyに入れて送ります。リクエストで指定した代替モデルは、コンソールのDefault Fallback Modelより優先されます。こちらは一度設定すれば、ほかのすべてのリクエストに適用されます。代替モデルも失敗した場合は、エラーが返ります。ほかの設定項目は、[プロバイダールーティングのガイド](https://zenmux.ai/docs/guide/advanced/provider-routing.html)にまとまっています。

### LiteLLM：モデルグループごとに再試行の回数を抑える

LiteLLMのrouting_strategyは、標準ではsimple-shuffleです。モデルグループ内の使えるデプロイ先にリクエストを振り分ける方式で、どこが選ばれるかは、重みやRPM/TPMの設定によっても変わります。再試行では、同じグループの別のデプロイ先に送ることもできます。別のグループに切り替えたい場合は、fallbacksの設定が必要です。

すでにプロキシを動かしていて、model_listにprimaryとbackupのグループがあるなら、router_settingsの下に次の設定を追加します。

```yaml
routing_strategy: simple-shuffle
num_retries: 1
max_fallbacks: 1
timeout: 15
fallbacks:
  - primary: [backup]
```

これで、再試行は各グループ1回、別グループへの切り替えも1回までになります。timeoutは呼び出し1回ごとの制限時間です。すぐに使える正常なデプロイ先がほかになければ、LiteLLMはRetry-Afterに書かれた時間だけ待つか、0.5〜8秒の指数バックオフにランダムなずれ（ジッター）を加えて待ちます。デプロイ先、キー、リクエストのどこかに個別の設定があると、そちらで上書きされるため、動作が変わります。

### Prisma AIRS AI Gateway（Portkey）：再試行と代替モデルは別の場所で設定する

Portkeyは現在、Palo Alto Networksの傘下にあります。現行の[Prisma AIRSのルーティング資料](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs)によると、再試行は最大3回です。[JSONの設定例](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs/create-a-gateway-config)では、`onStatusCodes`をキャメルケースで書いています。次の例では、ワークスペースに設定済みの2つのターゲットにリクエストを振り分け、429か503が返ったら最大2回再試行します。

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

設定をStrata Cloud Managerで保存すると、`pc-`で始まるIDが発行されます。このIDをリクエストで指定するか、ゲートウェイのAPIキーにひも付けて使います。プロバイダーが429や503を返したときに代替モデルへ切り替えることもできますが、そのモデルは[Model Provisioning](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/add-llm-integration/configure-model-provisioning)で指定します。再試行回数、ターゲットの選び方、モデルの切り替えはそれぞれ別の設定なので、本番で使う前に、組み合わせたときの動作をテストしてください。

### Helicone：切り替えは自動、再試行は有効化が必要

Helicone AI Gatewayは、プロバイダーを指定しなければ接続先を自動で選びます。使えるなかで最も安いプロバイダーを優先し、同じ価格のプロバイダーが複数あれば、リクエストを分散します。別のプロバイダーに切り替わるのは、429、401、コンテキスト長が原因の400、408、サーバーエラーのときです。モデルのプロバイダーを一つに固定すると、切り替えは行われません。なお、Heliconeの公式サイトには、現在はExperiential Labsの一部になったと書かれています。導入する前に、今後の提供方針を確認しておきましょう。

同じリクエストを再試行する機能は別になっていて、自分で有効にする必要があります。OpenAI SDKでは、次のヘッダーをextra_headersに渡します。

```json
{
  "Helicone-Retry-Enabled": "true",
  "Helicone-Retry-Num": "2",
  "Helicone-Retry-Factor": "2",
  "Helicone-Retry-Min-Timeout": "1000",
  "Helicone-Retry-Max-Timeout": "10000"
}
```

ヘッダーの値は文字列で、待ち時間はミリ秒で書きます。この例では再試行を2回にし、バックオフの待ち時間を最短1秒、最長10秒にしています。回数を指定しなければ、標準の5回です。ここで決まるのは1回ごとの待ち時間だけなので、処理全体の制限時間はアプリケーション側で設定してください。

### OpenRouter：プロバイダーの切り替えとモデルの切り替え

OpenRouterでは、provider.allow_fallbacksが標準でtrueになっていて、プロバイダーは自動で切り替わります。どこに送るかは、価格、スループット、レイテンシー、信頼性、処理能力の空き具合をもとに決まります。選び方を変えたいときはorderやsortを、使うプロバイダーを限定したいときはonlyを指定します。

次の設定では、プロバイダーの切り替えを有効にしたまま、スループットを優先します。

```json
{"provider":{"allow_fallbacks":true,"sort":"throughput"}}
```

これをリクエスト本文に追加します。別のモデルで応答してもかまわない場合は、使いたい順に並べたmodels配列も追加してください。最後の候補まで失敗すると、そのエラーが返ります。それでも429が返ってきたら、どこの制限に達したのか、どれだけ待つ必要があるのかを確認してから、呼び出し側で再試行するかどうかを決めます。

### 再試行を設定する前に、送れる件数を見積もる

1分あたりの上限がRリクエスト（RPM）、Tトークン（TPM）で、1リクエストに約qトークン使うなら、1分間に送れるのはmin(R, floor(T/q))件です。同時に処理中になるリクエスト数の平均は、負荷が安定していれば、1秒あたりのリクエスト数に平均処理時間（秒）を掛けておおまかに見積もれます。ユーザーが待つ時間には、処理時間だけでなくキューでの待ち時間も含まれるので、両方を足して間に合うかどうかを判断してください。

再試行すると、その分の時間とトークンも使います。まずはゲートウェイか呼び出し側のどちらか一方だけで、回数に上限を付けて再試行しましょう。そのうえで、SDK、ルーティング、ワーカーが別に再試行していないか、全体で何回送られるのかを確認します。公開前には、正常に終わる場合、429のあと再試行で成功する場合、最後まで失敗する場合の3通りをテストしておくと安心です。

再試行や切り替えの設定を変える前に、429がキー、ゲートウェイ、プロバイダーのどこから返ってきたのかを確かめてください。プロバイダー側の制限への対応をホスト型サービスに任せたいなら、ZenMuxが最適です。プラットフォーム側のRPM上限がなく、主要モデルの多くに2〜3社のプロバイダーがあるため、1社が429を返しても、多くの場合はユーザーが気づかないうちに切り替えで対応できます。キーごとの上限は、引き続き自分で決められます。複数のアカウントやリージョンの利用枠をすでに持っているなら、それをまとめて使えるLiteLLMが向いています。ルーティングの考え方は、[AIゲートウェイと負荷分散のガイド](https://zenmux.ai/blog/is-api-gateway-a-load-balancer)で詳しく説明しています。
