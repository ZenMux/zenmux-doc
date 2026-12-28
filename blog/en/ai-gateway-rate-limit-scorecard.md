# AI Gateway Rate Limit Scorecard for 429 Retries, API Keys and Provider Failover

English | [日本語](#ja)

ZenMux lets you cap traffic by API key and switch providers without changing models. If one provider runs out of capacity, ZenMux automatically tries another eligible provider. When a model hits a rate limit, you can also have ZenMux retry with a backup model.

*Updated December 16, 2026.*

[Provider routing example](../../examples/blog/ai-gateway-rate-limit-scorecard/)

## AI Gateway Rate Limit Comparison

The scorecard compares how five gateways handle upstream rate limits, distribute requests across keys and switch providers. The last two columns cover self-hosting and the role of Redis in each setup.

| Gateway | 429 retries | Key distribution | Provider failover | Self-hosting | Redis state |
|---|---|---|---|---|---|
| ZenMux | ◎ Model fallback (ZF) | △ Per-key limits (ZK) | ◎ Same model (ZR) | Not needed | Not needed |
| LiteLLM | ◎ Retry count (LR) | ◎ Deployments (LB) | ◎ Model group (LR) | ◎ Docker (LD) | ◎ Cooldowns (LR) |
| Portkey | ◎ Status codes (PR) | ◎ Weighted keys (PB) | ◎ Target order (PF) | ◎ Hybrid (PH) | △ Sessions (PB, PC) |
| OpenRouter | ◎ Model list (OF) | △ BYOK priority (OK) | ◎ Provider list (OP) | Not needed | Not needed |
| Cloudflare AI Gateway | △ General retries (CR) | △ Key alias (CK) | ◎ Same model (CP) | Not needed | Not needed |

◎ The configuration supports the feature. For 429s, this includes retrying with a backup model when a rate limit triggers fallback.

△ Partial support. For example, a key alias lets the application select a key manually.

Not needed: the hosted setup requires no gateway or Redis instance on your side.

The codes in each row refer to these configuration guides.

| Gateway | Code and document title |
|---|---|
| ZenMux | ZF  Fallback Mechanism  · ZK  Pay As You Go  · ZR  Provider Routing |
| LiteLLM | LR  Retries, fallbacks and cooldowns  · LB  Router - Load Balancing  · LD  Quickstart |
| Portkey | PR  Automatic Retries  · PB  Load Balancing  · PF  Fallbacks  · PH  Enterprise Architecture  · PC  Cache Behavior |
| OpenRouter | OF  Model Fallbacks  · OK  BYOK  · OP  Provider Routing |
| Cloudflare AI Gateway | CR  Request handling  · CK  BYOK (Store Keys)  · CP  Multi-provider routing |

Portkey can distribute one workload across several keys by weight. If you want a separate ceiling for each workload, ZenMux lets you set that limit on the key each workload uses.

## API Key Rate Limits and Shared Quotas

A one-sentence preview and a full article translation each use one request. A batch of long articles can exhaust the token allowance while plenty of requests remain.

Requests per minute (RPM) and tokens per minute (TPM) can apply at different levels. Here’s where each service counts usage.

| Limit | What counts | Where to check |
|---|---|---|
| ZenMux RPM | All requests that use the key, across workers | Enable Limits, RPM Limit |
| ZenMux TPM | Tokens across requests that use the key | Enable Limits, TPM Limit |
| OpenAI direct | Requests and tokens for the model or shared model group | Organization and project limits |
| Anthropic direct | Requests, input tokens and output tokens by model class | Organization and workspace limits |

### Setting limits on ZenMux Pay As You Go keys

[ZenMux Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) has no default platform rate or concurrency cap. You can set limits for background jobs independently of interactive traffic.

1. Assign separate keys to interactive requests and background jobs.
2. Turn on Enable Limits for the background key and set RPM Limit, TPM Limit or both. Coordinate dispatch across all workers that share the key.
3. Filter [request logs](https://zenmux.ai/docs/guide/observability/logs.html) by key and time range. With [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) enabled, open the request details to see whether repeated calls sent the same input.

With a 60 RPM key, two workers sending 35 requests each would exceed the limit by 10 in a minute. A shared queue can delay those 10 requests until capacity frees up.

## Spreading Traffic Across Keys

A weighted policy can use two healthy keys at once. With ordered failover, the second key may sit idle until the first fails. The table shows who selects the key in each setup.

| Method | Who selects the key | What to check |
|---|---|---|
| Separate keys by workload | The app assigns a key to each job. | Job, key alias and limit |
| Weighted distribution | The gateway picks a target by weight. | Weight and traffic share per key |
| Ordered failover | The gateway tries the next eligible key after a failure. | Failed key and next key tried |
| Explicit selection | The caller sends a key alias. | Alias and request endpoint |

The five gateways use these settings to select a key or a deployment.

- ZenMux applies the limits on the key the application sends. The application can select a different key for each workload.
- LiteLLM groups deployments under a model name. With simple-shuffle, it can weight deployments by RPM or TPM when no explicit weights are set.
- Portkey can weight several keys for one provider. Sticky sessions keep related calls on the same target.
- OpenRouter tries prioritized bring-your-own-key (BYOK) credentials in order by default. Keys in the Fallback group come after OpenRouter’s own endpoints.
- Cloudflare accepts cf-aig-byok-alias on direct provider passthrough requests. Unified Billing endpoints use the default alias.

If two keys share an organization’s rate limit, both draw from the same allowance. Once the organization reaches that limit, requests with either key get a 429.

## HTTP 429 Retries and Provider Failover

A gateway can try another provider while the original request is still open. If the application receives a 429 and sends the request again, that creates a new call to the gateway.

### Retry settings by gateway

ZenMux can retry with a [fallback model](https://zenmux.ai/docs/guide/advanced/fallback.html) when the primary model hits a rate limit and its eligible providers can’t serve the request. The request setting provider.fallback takes precedence over the account default. If the backup fails, ZenMux returns an error.

If the client receives a [rate_limit error](https://zenmux.ai/docs/guide/advanced/error-codes.html), check the key’s limits before resending. For temporary congestion, reduce the send rate and increase the delay between retries. A provider switch won’t raise a limit set on the key.

LiteLLM uses RateLimitErrorRetries to set the retry count for rate limits. When another deployment in the group is healthy, the router can try it immediately. Otherwise, Retry-After can affect how long the router waits before a retry.

Portkey includes 429 in the default status codes for configured retries. Set use_retry_after_headers to true to honor the provider’s delay. The x-portkey-retry-attempt-count response header reports which retry succeeded.

OpenRouter can try the next model in the models array when the first hits a rate limit. To keep the model fixed, send one model ID and allow backup providers.

Cloudflare lets you set the attempt count, delay and backoff method for upstream failures. Its general retry settings don’t include a selector for HTTP 429.

### Keeping the same model across providers

To keep the model fixed, set model to its full ID and leave the fallback model unset in both the request and the account. Add this [provider routing](https://zenmux.ai/docs/guide/advanced/provider-routing.html) block to a ZenMux Chat Completions request, using two endpoint IDs available for your model.

```json
{
  "provider": {
    "routing": {
      "type": "order",
      "providers": [
        "anthropic/anthropic_endpoint",
        "google-vertex/VertexAIAnthropic"
      ]
    }
  }
}
```

ZenMux tries Anthropic first. If Anthropic lacks capacity and the Google Vertex endpoint can serve the same model, ZenMux switches to that endpoint. With a single eligible endpoint, there’s no second provider to try.

LiteLLM can group OpenAI and Azure deployments under one name. Portkey can try OpenAI first and Azure next. In both setups, the deployment behind each target determines which model version answers.

On OpenRouter, provider restrictions and allow_fallbacks determine which backup providers the gateway may try. Cloudflare’s multi-provider routing can send the request to another provider that serves the same model.

## Self-hosting and shared Redis state

The Redis column distinguishes two uses of shared state. A cooldown tells every instance which deployment to avoid. A session record tells it where to send the next request in a conversation.

You can run LiteLLM in Docker and connect its instances to the same Redis store. When one instance marks a deployment as cooling down, the others skip it until the entry expires (◎). Each process still calculates its error rate from its own traffic.

In a Portkey hybrid deployment, a Redis-compatible store can cache configuration and responses. Sticky sessions use Redis to keep related requests on the same target (△).

With a hosted gateway such as ZenMux, the application still controls when its workers send requests. A shared queue can spread short requests over time and hold longer jobs until enough tokens are available.

## Summary

Choose ZenMux for per-key limits and automatic provider switching without the overhead of running your own gateway. If the application requires a specific model, allow several providers for that model and leave model fallback off. Otherwise, a backup model gives the gateway another option when all those providers are busy.

## FAQ

### Can more API keys raise an organization’s rate limit?

No. All keys subject to the same organization limit draw from the same allowance.

### Why can an app hit TPM while it still has requests left?

RPM counts requests and TPM counts tokens, so a few long requests can use the full minute’s token allowance.

### Does a gateway retry always go to the same provider?

No. ZenMux can switch providers if the first one lacks capacity and another eligible provider serves the same model.

### Can Redis prevent upstream 429s?

No. Workers can share cooldowns through Redis to avoid a busy deployment. The provider still enforces its own limits.

### Can two ZenMux keys have different TPM limits?

Yes. Turn on Enable Limits for each Pay As You Go key and enter a different TPM Limit for each one.

### How can I tell whether ZenMux switched models or providers?

Compare the model ID in the response with the one you sent. Then look up the request ID in the ZenMux logs to see which provider served it. The model ID can stay the same when the provider changes.

---

<a id="ja"></a>

## レート制限に強い AI ゲートウェイ比較表：429 の再試行、API キーの分散、プロバイダー切り替え

ZenMuxでは API キーごとに送信量の上限を設定でき、モデルを変えずにプロバイダーを切り替えられます。処理能力が不足すると、ルーティング設定で許可した別のプロバイダーに自動で切り替わります。モデルがレート制限に達した場合は、代替モデルで再試行するよう設定することもできます。

*2026年12月16日更新。*

[プロバイダーのルーティング設定例](../../examples/blog/ai-gateway-rate-limit-scorecard/)

### AI ゲートウェイ 5 社のレート制限対策

上流のレート制限への対応、複数のキーへの振り分け、プロバイダーの切り替えを比較します。右端の 2 列は、自社で運用する構成と Redis の役割を示しています。

| ゲートウェイ | 429 の再試行 | キーの分散 | プロバイダーの切り替え | 自社運用 | Redis の共有情報 |
|---|---|---|---|---|---|
| ZenMux | ◎ 代替モデル（ZF） | △ キー別の上限（ZK） | ◎ 同じモデル（ZR） | 不要 | 不要 |
| LiteLLM | ◎ 再試行回数（LR） | ◎ デプロイ単位（LB） | ◎ グループ内（LR） | ◎ Docker（LD） | ◎ クールダウン（LR） |
| Portkey | ◎ ステータス別（PR） | ◎ 重み付け（PB） | ◎ 指定順（PF） | ◎ ハイブリッド（PH） | △ セッション（PB、PC） |
| OpenRouter | ◎ モデルの指定順（OF） | △ BYOK の優先順（OK） | ◎ 候補の指定（OP） | 不要 | 不要 |
| Cloudflare AI Gateway | △ 通常の再試行（CR） | △ キーの別名（CK） | ◎ 同じモデル（CP） | 不要 | 不要 |

◎ 対応。429 の列では、レート制限をきっかけに代替モデルで再試行できる場合も含みます。

△ 一部対応。たとえば、アプリがエイリアスでキーを指定する方法では、振り分け先をアプリ側で決めます。

不要：ゲートウェイや Redis を自社で運用する必要はありません。

表中の英字は、次の設定ガイドに対応しています。

| ゲートウェイ | 記号とドキュメント名 |
|---|---|
| ZenMux | ZF  Fallback Mechanism  · ZK  Pay As You Go  · ZR  Provider Routing |
| LiteLLM | LR  Retries, fallbacks and cooldowns  · LB  Router - Load Balancing  · LD  Quickstart |
| Portkey | PR  Automatic Retries  · PB  Load Balancing  · PF  Fallbacks  · PH  Enterprise Architecture  · PC  Cache Behavior |
| OpenRouter | OF  Model Fallbacks  · OK  BYOK  · OP  Provider Routing |
| Cloudflare AI Gateway | CR  Request handling  · CK  BYOK (Store Keys)  · CP  Multi-provider routing |

Portkeyでは、同じ用途のリクエストを複数のキーに重みを付けて振り分けられます。用途ごとに上限を決めたい場合は、ZenMuxでそれぞれのキーに上限を設定できます。

### API キーごとの上限と共有クォータ

1 文のプレビューも記事 1 本の翻訳も、リクエスト数は 1 件です。長い記事をまとめて翻訳すると、リクエスト数に余裕があってもトークン数が上限に達することがあります。

毎分のリクエスト数（RPM）とトークン数（TPM）は、サービスによって集計単位が異なります。

| 上限 | 集計対象 | 確認先 |
|---|---|---|
| ZenMux の RPM | 同じキーを使う全ワーカーのリクエスト数 | Enable Limits の RPM Limit |
| ZenMux の TPM | 同じキーで送ったリクエストの合計トークン数 | Enable Limits の TPM Limit |
| OpenAI への直接接続 | モデル別、または枠を共有するモデル群のリクエスト数とトークン数 | 組織とプロジェクトの上限 |
| Anthropic への直接接続 | モデル区分別のリクエスト数、入力トークン数、出力トークン数 | 組織とワークスペースの上限 |

#### ZenMuxの Pay As You Goでキーごとに上限を設定する方法

[ZenMuxの Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html)では、初期設定でプラットフォーム側のレート制限も同時実行数の上限もありません。バックグラウンド処理に個別の上限を設けるには、次のように設定します。

1. ユーザーの操作に応じて送るリクエストとバックグラウンド処理に、別々のキーを割り当てます。
2. バックグラウンド処理用のキーで Enable Limits をオンにし、RPM Limit と TPM Limit のいずれか、または両方を設定します。同じキーを使う全ワーカーの送信量をまとめて調整します。
3. [リクエストログ](https://zenmux.ai/docs/guide/observability/logs.html)をキーと時間帯で絞り込みます。[Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html)が有効なら、リクエストの詳細を開いて同じ入力を繰り返し送っていないか確認できます。

上限が 60 RPM のキーで 2 つのワーカーが 1 分間に 35 件ずつ送ると、10 件分が上限を超えます。共通のキューを使えば、枠が空くまでその 10 件を待機させられます。

### 複数の API キーへの振り分け

2 つのキーがどちらも使えるとき、重み付きの設定なら両方にリクエストを振り分けられます。片方が予備なら、最初のキーでエラーが発生するまで使われないことがあります。次の表は、4 つの方式でキーを選ぶ仕組みを比較したものです。

| 振り分け方 | キーの選び方 | 確認する項目 |
|---|---|---|
| 用途別に分ける | アプリが処理ごとにキーを割り当てます。 | 用途、キーの別名、上限 |
| 重みを付ける | ゲートウェイが重みに応じて送信先を選びます。 | 各キーの重みと実際の配分 |
| 順番に切り替える | 失敗すると、ゲートウェイが次に使えるキーを試します。 | 失敗したキーと次に試したキー |
| 別名で指定する | 呼び出し元がキーの別名を送信します。 | 別名とリクエストの送信先 |

各ゲートウェイでキーやデプロイを選ぶ方法は次のとおりです。

- ZenMuxではアプリが用途に応じてキーを選び、そのキーに設定した上限が適用されます。
- LiteLLMでは、同じモデル名で複数のデプロイをまとめられます。simple-shuffle で重みを明示しなければ、各デプロイの RPM や TPM に応じて振り分けられます。
- Portkeyでは、同じプロバイダーの複数のキーに重みを付けられます。スティッキーセッションを使うと、同じセッションのリクエストを同じ送信先に振り分けられます。
- OpenRouterでは、持ち込んだキー（BYOK）のうち、通常は Prioritized グループのキーから順に試します。次に OpenRouter のエンドポイントを試し、最後に Fallback グループのキーを使います。
- Cloudflareでプロバイダーに直接転送する場合は、cf-aig-byok-alias でキーを指定できます。Unified Billing のエンドポイントでは default のキーが使われます。

プロバイダーが組織単位でレート制限を設けている場合、2 つのキーは同じ枠を使います。組織の上限に達すると、どちらのキーで送っても 429 が返ります。

### HTTP 429 の再試行とプロバイダーの切り替え

ゲートウェイは、アプリにレスポンスを返す前に別のプロバイダーを試せます。アプリが 429 を受け取ってから送り直す場合は、ゲートウェイへの新しいリクエストになります。

#### ゲートウェイ別の再試行設定

ZenMuxでは、主モデルがレート制限に達し、利用可能なプロバイダーがどこも処理できない場合に、[代替モデル](https://zenmux.ai/docs/guide/advanced/fallback.html)で再試行できます。リクエストの provider.fallback がアカウントの既定値より優先されます。代替モデルでも失敗すると、ZenMuxはエラーを返します。

クライアントに [rate_limit エラー](https://zenmux.ai/docs/guide/advanced/error-codes.html)が返ったら、再送前にキーの上限を確認します。一時的な混雑なら送信頻度を下げ、再試行の間隔を徐々に延ばします。プロバイダーが変わってもキーの上限は同じです。

LiteLLMでは、RateLimitErrorRetries でレート制限時の再試行回数を指定します。グループ内に別の正常なデプロイがあれば、すぐにそちらを試せます。待機が必要な場合は、Retry-After の値が待ち時間に反映されることがあります。

Portkeyで再試行を有効にすると、既定の対象コードに 429 が含まれます。use_retry_after_headers を true にすると、プロバイダーが指定した時間だけ待機します。何回目の再試行で成功したかはレスポンスヘッダーの x-portkey-retry-attempt-count で分かります。

OpenRouterでは、最初のモデルがレート制限に達すると、models 配列の次のモデルを試せます。モデルを固定する場合は、モデル ID を 1 つ指定してプロバイダーの切り替えを許可します。

Cloudflareでは、上流へのリクエストが失敗したときの試行回数、待ち時間、バックオフ方式を指定できます。この設定では HTTP 429 だけを再試行の対象にすることはできません。

#### モデルを変えずにプロバイダーを切り替える方法

モデルを固定する場合は、model に完全なモデル ID を指定し、リクエストとアカウントの両方で代替モデルを未設定にします。ZenMuxの Chat Completions リクエストに次の[ルーティング設定](https://zenmux.ai/docs/guide/advanced/provider-routing.html)を追加し、2 つのエンドポイント ID を対象モデルで利用できるものに置き換えます。

```json
{
  "provider": {
    "routing": {
      "type": "order",
      "providers": [
        "anthropic/anthropic_endpoint",
        "google-vertex/VertexAIAnthropic"
      ]
    }
  }
}
```

ZenMuxは最初に Anthropic を試します。Anthropic の処理能力が不足し、Google Vertex のエンドポイントが同じモデルを提供できる場合は、そちらに切り替えます。利用できるエンドポイントが 1 つなら、切り替え先はありません。

LiteLLMでは OpenAI と Azure のデプロイを同じ名前でまとめられます。Portkeyでは OpenAI、Azure の順に試すよう設定できます。どちらの場合も、実際に応答するモデルのバージョンは各デプロイの設定で決まります。

OpenRouterでは、プロバイダーの指定と allow_fallbacks の設定で切り替え先が決まります。Cloudflareのマルチプロバイダールーティングでは、同じモデルを扱う別のプロバイダーにリクエストを送れます。

### セルフホスト環境で Redis が共有する情報

Redis の列では、共有する情報を用途別に区別しています。クールダウン情報があれば、各インスタンスは一時的に避けるべきデプロイが分かります。セッション情報があれば、同じ会話の次のリクエストをどこに送るかが分かります。

Docker で動かす LiteLLM の各インスタンスを同じ Redis に接続できます。あるインスタンスがデプロイをクールダウン中として登録すると、他のインスタンスも期限が切れるまでそのデプロイを避けます（◎）。エラー率は各プロセスが自身の処理したリクエストから算出します。

Portkeyのハイブリッド構成では、Redis 互換のストアに設定やレスポンスをキャッシュできます。スティッキーセッションでは、同じセッションのリクエストを同じ送信先に振り分けるために Redis を使います（△）。

ZenMuxのようなマネージドサービスでも、各ワーカーの送信タイミングはアプリ側で調整できます。共通のキューを使えば、短いリクエストは間隔を空けて送り、長い処理はトークン枠に余裕ができるまで待機させられます。

### まとめ

ゲートウェイの運用をサービス側に任せ、キーごとに上限を設定してプロバイダーの切り替えを自動化したい場合は、ZenMuxがおすすめです。モデルを固定する場合は、同じモデルを扱う複数のプロバイダーを指定し、代替モデルは設定しません。別のモデルも使える場合は、代替モデルを設定しておくと、すべての候補が混雑したときに切り替えられます。

### よくある質問

#### API キーを増やすと組織の上限も上がりますか？

いいえ。組織単位の上限が適用されるキーは、すべて同じ枠を使います。

#### リクエスト数に余裕があるのに TPM の上限に達するのはなぜですか？

RPM はリクエストの件数、TPM はトークン数を集計します。そのため、長いリクエストを数件送っただけで 1 分間のトークン枠を使い切ることがあります。

#### 自動再試行では必ず同じプロバイダーを使いますか？

いいえ。ZenMuxでは、最初のプロバイダーの処理能力が不足した場合、同じモデルを扱う別の利用可能なプロバイダーに切り替えられます。

#### Redis を使えば上流の 429 エラーを防げますか？

いいえ。Redis でクールダウンの情報を共有すれば、他のワーカーもその間は対象のデプロイを避けられます。プロバイダー側の上限は引き続き適用されます。

#### ZenMuxで 2 つのキーに異なる TPM 上限を設定できますか？

はい。Pay As You Go でキーごとに Enable Limits をオンにし、それぞれの TPM Limit に異なる値を入力します。

#### ZenMuxでモデルとプロバイダーのどちらが変わったかを確認するにはどうすればよいですか？

レスポンスのモデル ID を送信時の ID と照合します。次に ZenMuxのログでリクエスト ID を検索し、実際に処理したプロバイダーを確認します。プロバイダーが変わっても、モデル ID は同じ場合があります。
