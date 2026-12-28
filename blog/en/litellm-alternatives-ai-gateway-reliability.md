# AI Gateway Stability Checklist for LiteLLM Alternatives (2026)

English | [日本語](#ja)

When testing LiteLLM alternatives, simulate a provider outage and check for missed or duplicate tasks. ZenMux handles provider switching while your application keeps its classifier and assignment rules. If both gateways accept the same OpenAI-compatible request and model ID, you can [connect to ZenMux](https://zenmux.ai/docs/guide/quickstart.html) by changing base_url and the API key.

*Updated December 16, 2026.*

[Sample test tickets](../../examples/blog/litellm-alternatives-ai-gateway-reliability/)

## AI Gateway Health Checks

A gateway can pass every health check and still leave a ticket unassigned. In staging, connect test queues to the same classifier, parser and assignment rules you use in production. Copy the checklist into a GitHub issue and run it once on each gateway.

### Two test tickets

Send two separate requests. Use the first line as the instruction for both. For each request, append the text after invoice: or login: and omit the label. Give each ticket a new ID and keep the expected answer out of the prompt.

```text
Return exactly one category: billing or access.
invoice: I need a copy of last month's invoice.
login: My sign-in link expired before I could use it.
```

The invoice request belongs in billing and the expired sign-in link belongs in access. A broken classifier that always returns the same category can get one ticket right by chance. Using both tickets catches that error.

- [ ] For a self-hosted gateway, check the worker’s readiness endpoint. For an external service, check the relevant component on its status page.
- [ ] Submit both tickets through the application worker with a dedicated test API key. The model calls may incur charges.
- [ ] Search both queues by ticket ID. Each ID should appear once in the correct queue and never in the other.

LiteLLM’s /health/readiness checks worker readiness without calling a model. The /health endpoint can send a billable request to each deployment, so use the readiness endpoint for frequent probes.

Use these health checks and settings to test each gateway from the application.

| Document | What to check |
|---|---|
| ZenMux · Quick Start | OpenAI SDK base_url, API key and full model ID |
| LiteLLM · Health Checks | Worker readiness at /health/readiness and deployment checks at /health |
| Bifrost Deployment Requirements | GET /health and checks on the config, log and vector stores |
| Portkey Status | AI Gateway component status and a test call to api.portkey.ai |
| Kong · AI Proxy Advanced: Health check and circuit breaker | Upstream health checks and circuit breaker settings |
| Cloudflare · Getting started | Account ID, cf-aig-gateway-id and a test request |
| Vercel Status · AI Gateway | AI Gateway component status and a client request |

## Failover Tests

Disable automatic retries in the client so you can see how the gateway handles a failure. Use a new ticket ID for each run. Test provider switching first, then allow a change of model.

### A. Switch providers and keep the same model

Choose a model available from two approved providers. In a dedicated ZenMux test account, clear the global fallback model and omit provider.fallback from the request. Use [provider routing](https://zenmux.ai/docs/guide/advanced/provider-routing.html) to set the order of the two providers.

- [ ] Test each provider separately with the same input. Both should return the expected category.
- [ ] Restore the provider order. During a planned failover drill, trace the first provider’s failure and the second provider’s response to the same gateway request.
- [ ] Match the returned model ID to the requested ID and verify that the application assigned the ticket to the right queue exactly once.

If the log identifies only the final provider, mark the switch as unverified. The gateway could have selected that provider on the first attempt.

### B. Retry with a backup model

Set provider.fallback to the full ID of a [backup model](https://zenmux.ai/docs/guide/advanced/fallback.html). An upstream timeout can trigger fallback once the eligible providers for the primary model have failed. If ZenMux rejects the caller’s API key, the request stops before either model receives it.

- [ ] After a qualifying failure, check that the response identifies the backup model and the parser accepts the expected category.
- [ ] Simulate a failed backup response in the app test. Check that the ticket stays unassigned and available for retry.

ZenMux returns an error if the backup also fails. Any further attempt comes from the application or its client library.

These settings determine which providers or models the gateway can try next.

| Document | What to check |
|---|---|
| ZenMux · Provider Routing · Fallback Mechanism | Provider order, provider.fallback and the account default |
| LiteLLM · Fallbacks (Provider Failover) | Primary model group and ordered backup groups |
| Bifrost · Retries & Fallbacks | Retry policy per provider, backup providers and their model IDs |
| Portkey · Fallbacks | Fallback strategy, status codes and target order |
| Kong · AI Proxy Advanced | Priority tiers across model groups |
| Cloudflare · Model aliases | Default order and fallback models in the alias pool |
| Vercel · AI Gateway Provider Routing and Fallbacks | Provider preference (order) and permitted providers (only) |

## Rate Limit Tests

[ZenMux Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) has no default platform rate or concurrency limit. Create two test keys, A and B. Turn on Enable Limits for A, set a low RPM Limit (requests per minute) and keep B’s settings unchanged.

- [ ] Disable automatic client retries. Send requests with A, each with a new ticket ID. Stop at the first HTTP 429 or when you reach the test budget, whichever comes first.
- [ ] If A receives a 429, submit a new ticket with B using the same model in the same rate limit window. Check whether the application assigns it correctly.
- [ ] Once A has capacity again, retry the rejected ticket once with its original ID. Check for a single assignment across both attempts.

A [429 response](https://zenmux.ai/docs/guide/advanced/error-codes.html) can come from ZenMux or an upstream provider. Compare A’s request count with its RPM Limit and check tokens per minute (TPM) as well. If both keys slow down, check whether the provider applies a shared quota.

The scope of a limit varies by gateway. Use these settings to identify which requests share a counter.

| Document | What to check |
|---|---|
| ZenMux · Pay As You Go | Per-key Enable Limits, RPM Limit and TPM Limit |
| LiteLLM · Rate limits · Shared state across proxy workers | Per-key counters and shared Redis state across workers |
| Bifrost · Virtual Keys | Per-key request and token limits and their reset intervals |
| Portkey · Enforce Budget Limits and Rate Limits for Your API Keys | Request or token limits for Enterprise and eligible Pro accounts |
| Kong · AI Rate Limiting Advanced | Token usage returned by the provider and the configured limit |
| Cloudflare · Rate limiting | Request count and fixed or sliding window |
| Vercel · AI Gateway Rate Limits | Lower per-model limits on the free tier and upstream limits on both tiers |

## AI Gateway Request Logs

Start with the application’s ticket ID. One ticket can generate several gateway requests, so record a separate attempt ID for each submission.

- [ ] Find the assignment or rejection in the application log. Match each attempt ID to the gateway request ID. On ZenMux, capture `X-ZenMux-RequestId` from the response headers.
- [ ] Look up the request in [ZenMux Request Logs](https://zenmux.ai/docs/guide/observability/logs.html) and compare the model, serving provider and latency with the application record. [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) enables access to request and response details.
- [ ] For Pay As You Go billing, save the generation ID returned by the API. Use it to [look up the charge](https://zenmux.ai/docs/api/platform/get-generation.html) 3 to 5 minutes after the request finishes.
- [ ] Have the on-call engineer repeat the lookup using their usual incident permissions and a ticket ID with customer details removed.

For example, an HTTP 200 response containing Billing department will fail a strict parser that accepts only `billing` or `access`, so the assignment log should show a rejected label.

The following records help trace an individual request across the gateway.

| Document | What to check |
|---|---|
| ZenMux · Request Logs · Data Services · Get generation | Request ID, provider, request details and billing by generation ID |
| LiteLLM · Spend Tracking | Request cost, model and key attribution |
| Bifrost · Built-in Observability | Provider, model, token usage and latency |
| Portkey · Fallbacks | Config ID for all requests under a policy and Trace ID for one request’s attempts |
| Kong · AI Gateway logs | Data plane log location and severity level |
| Cloudflare · Logging | Timestamp, provider, status, duration and cost |
| Vercel · AI Gateway Request Logs · AI Gateway | Provider attempts, latency, usage and cost |

## Rollback Test

During a rollback, new requests return to the previous gateway while the replacement finishes work already in progress. Give each in-flight task one owner throughout the switch.

- [ ] Save the previous endpoint, secret reference, model mapping and routing policy together. Check database compatibility before restarting an older worker.
- [ ] Agree on a rollback trigger before the drill. For example, roll back if a provider outside the approved list handles a request.
- [ ] Start a request on the new gateway. While it runs, switch incoming traffic back to the original gateway and submit a second request with a different task ID.
- [ ] Confirm that the new gateway handled the first request and the original gateway handled the second. Check for exactly one result per task ID at the expected destination.

Fix any missed or duplicate assignments before increasing traffic.

For Kong, run deck gateway diff against the saved configuration before using deck gateway sync. A sync can delete resources missing from the file within the selected scope.

These settings identify the route to restore and the dependencies it needs.

| Document | What to check |
|---|---|
| ZenMux · Quick Start · Provider Routing · Fallback Mechanism | Previous base_url, key reference, model ID, provider order and default fallback |
| LiteLLM · Blue/Green Deployment | Traffic reversal, in-flight requests and database schema compatibility |
| Bifrost Deployment Requirements | Image version, storage backups and encryption key reference |
| Portkey · Configs | Previous Config ID in x-portkey-config |
| Kong · deck gateway dump · diff · sync | Exported configuration, proposed changes and sync scope |
| Cloudflare · Using a dynamic route | Previous dynamic route name in the model field |
| Vercel · AI Gateway Provider Routing and Fallbacks | Previous order and only settings in providerOptions.gateway |

## Summary

Choose ZenMux if you want the platform to handle provider failover while your application keeps its existing classification and routing logic. Before moving traffic, verify that a backup can produce an answer the application accepts and that a rollback completes each pending task exactly once.

## FAQ

### Can a health check run without an API key?

Yes. LiteLLM’s /health/readiness accepts unauthenticated requests by default. A ZenMux inference request requires a valid ZenMux API key.

### Can the backup model return a different label format?

Yes, if the application converts the label before validation. A strict parser that accepts only `billing` or `access` rejects any extra text.

### Does a second API key guarantee independent capacity?

Not necessarily. ZenMux lets you set independent RPM and TPM limits for each key. Both keys can still draw on the same organization balance or share an upstream provider’s quota.

### Which ID should support share with engineering?

Share the ticket ID. The engineer can use the application’s attempt history to find each gateway request ID.

### What if the client times out during assignment?

Search the destination queue by ticket ID before retrying. The worker may have completed the assignment while the client was waiting.

### When can the old worker stop?

Stop it once it receives no new requests and every outstanding task has finished or passed to another worker.

---

<a id="ja"></a>

## LiteLLM の代替となる AI ゲートウェイの安定性チェックリスト（2026 年版）

LiteLLM の移行先を選ぶ際は、プロバイダーの障害を想定したテストを行い、処理の漏れや重複がないか確認します。分類器と振り分けルールはアプリ側に残したまま、プロバイダーの切り替えをプラットフォーム側で行いたい場合は、ZenMux が向いています。両方のゲートウェイが同じ OpenAI 互換のリクエスト形式とモデル ID に対応していれば、base_url と API キーを変更するだけで [ZenMux に接続できます](https://zenmux.ai/docs/guide/quickstart.html)。

*2026 年 12 月 16 日更新。*

[テスト用のチケット例](../../examples/blog/litellm-alternatives-ai-gateway-reliability/)

### AI ゲートウェイのヘルスチェック

ゲートウェイのヘルスチェックがすべて正常でも、チケットが未割り当てのまま残ることがあります。ステージング環境にテスト用のキューを用意し、本番と同じ分類器、パーサー、振り分けルールを使います。チェックリストを GitHub の Issue にコピーし、各ゲートウェイで一通り試します。

#### テスト用のチケット 2 件

リクエストは 2 回に分けて送ります。どちらも 1 行目を指示文にし、invoice: または login: の後に続く本文を 1 件ずつ加えます。チケットには別々の ID を付け、ラベルと正解はプロンプトに含めません。

```text
Return exactly one category: billing or access.
invoice: I need a copy of last month's invoice.
login: My sign-in link expired before I could use it.
```

請求書のチケットは billing、ログインリンクの期限が切れたチケットは access が正解です。常に同じカテゴリを返すようになった分類器でも、1 件だけなら偶然正解します。テストを 2 件にしているのはそのためです。

- [ ] 自社で運用する場合はワーカーのレディネスを確認します。外部サービスを利用する場合は、ステータスページで該当するコンポーネントの稼働状況を確認します。
- [ ] テスト専用の API キーを使い、アプリのワーカーから 2 件のチケットを送信します。モデルの呼び出しには料金がかかる場合があります。
- [ ] 両方のキューでチケット ID を検索します。各 ID が正しいキューに 1 件ずつ登録され、もう一方のキューに重複がなければ合格です。

LiteLLM の /health/readiness は、モデルを呼び出さずにワーカーの状態を確認します。/health は各デプロイに課金対象のリクエストを送る場合があるため、短い間隔で監視する場合は /health/readiness を使います。

各ゲートウェイのヘルスチェックとテストリクエストで使う設定は次のとおりです。

| ドキュメント | 確認項目 |
|---|---|
| ZenMux · Quick Start | OpenAI SDK の base_url、API キー、完全なモデル ID |
| LiteLLM · Health Checks | /health/readiness によるワーカーの状態確認、/health によるデプロイの確認 |
| Bifrost Deployment Requirements | GET /health、設定用ストア、ログ用ストア、ベクトルストア |
| Portkey Status | AI Gateway の稼働状況と api.portkey.ai へのテストリクエスト |
| Kong · AI Proxy Advanced: Health check and circuit breaker | 上流のヘルスチェックとサーキットブレーカーの設定 |
| Cloudflare · Getting started | アカウント ID、cf-aig-gateway-id、テストリクエスト |
| Vercel Status · AI Gateway | AI Gateway の稼働状況とクライアントからのリクエスト |

### フェイルオーバーの確認

障害時のゲートウェイの動作を確認するため、クライアントの自動再試行を止めます。テストごとに新しいチケット ID を使います。1 回目はモデルを固定してプロバイダーを切り替え、2 回目は代替モデルへの切り替えも許可します。

#### A. モデルを固定してプロバイダーを切り替える

利用を許可した 2 社が提供する同じモデルを選びます。ZenMux のテスト専用アカウントで既定の代替モデルを解除し、リクエストからも provider.fallback を外します。[プロバイダールーティング](https://zenmux.ai/docs/guide/advanced/provider-routing.html)で 2 社の優先順位を指定します。

- [ ] 同じ入力で 2 社を個別にテストし、どちらも想定したカテゴリを返すことを確認します。
- [ ] 指定した優先順に戻して切り替え訓練を行います。最初のプロバイダーでの失敗と次のプロバイダーの応答が、同じゲートウェイリクエストに対応することを追跡記録で確認します。
- [ ] リクエストとレスポンスのモデル ID が一致し、チケットが正しいキューに 1 回だけ登録されたことを確認します。

ログに最終的なプロバイダーしか残っていない場合は、切り替えを「未確認」とします。最初からそのプロバイダーが選ばれた可能性があるためです。

#### B. 代替モデルで再試行する

provider.fallback に[代替モデル](https://zenmux.ai/docs/guide/advanced/fallback.html)の完全な ID を指定します。タイムアウトなどで主モデルを提供する候補先がすべて応答できなかった場合、ZenMux は代替モデルで再試行します。ZenMux が呼び出し元の API キーを拒否した場合は、どちらのモデルにもリクエストは届きません。

- [ ] 切り替えの対象となる障害が発生したら、レスポンスのモデル ID が代替モデルの ID と一致し、パーサーが想定どおりのカテゴリを受け付けたことを確認します。
- [ ] アプリのテストで代替モデルも失敗する状況を再現します。チケットが未割り当てのまま残り、再処理できることを確認します。

代替モデルでも失敗した場合、ZenMux はエラーを返します。その後に再試行するかどうかは、アプリやクライアントライブラリの設定で決まります。

次に試すプロバイダーやモデルを決める設定は次のとおりです。

| ドキュメント | 確認項目 |
|---|---|
| ZenMux · Provider Routing · Fallback Mechanism | プロバイダーの優先順、provider.fallback、アカウントの既定値 |
| LiteLLM · Fallbacks (Provider Failover) | 主モデルグループと代替グループの優先順 |
| Bifrost · Retries & Fallbacks | 同じプロバイダーでの再試行、切り替え先のプロバイダーとモデルの組み合わせ |
| Portkey · Fallbacks | 切り替え条件、対象のステータスコード、送信先の優先順 |
| Kong · AI Proxy Advanced | モデルグループごとの優先順位 |
| Cloudflare · Model aliases | エイリアスに登録したモデルの既定の順序と代替モデル |
| Vercel · AI Gateway Provider Routing and Fallbacks | 優先順（order）と許可するプロバイダー（only） |

### レート制限の確認

[ZenMux の Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) では、初期設定でプラットフォーム側のレート制限も同時実行数の上限もありません。テスト用にキー A と B を用意します。A で Enable Limits をオンにして RPM Limit（1 分あたりのリクエスト数）を低く設定し、B の設定はそのままにします。

- [ ] クライアントの自動再試行を止め、毎回新しいチケット ID を使って A からリクエストを送ります。最初の HTTP 429 が返った時点か、テスト予算に達した時点で送信を止めます。
- [ ] A に 429 が返ったら、同じ集計期間内に B で同じモデルに新しいチケットを送り、正しいキューに振り分けられるか確認します。
- [ ] A の枠が空いたら、拒否されたチケットを元の ID で 1 回だけ再送します。最初の送信と再送を合わせて、登録が 1 件であることを確認します。

[429 エラー](https://zenmux.ai/docs/guide/advanced/error-codes.html) は ZenMux 側でも上流のプロバイダー側でも発生します。A のリクエスト数を RPM Limit と照合し、1 分あたりのトークン数（TPM）も確認します。両方のキーで処理が遅くなった場合は、プロバイダー側で利用枠を共有しているかを調べます。

どのリクエストをまとめて集計するかは、ゲートウェイごとに異なります。次の設定で集計範囲を確認できます。

| ドキュメント | 確認項目 |
|---|---|
| ZenMux · Pay As You Go | キーごとの Enable Limits、RPM Limit、TPM Limit |
| LiteLLM · Rate limits · Shared state across proxy workers | キー別のカウンターとワーカー間で共有する Redis の状態 |
| Bifrost · Virtual Keys | 仮想キーごとのリクエスト数とトークン数の上限、各リセット間隔 |
| Portkey · Enforce Budget Limits and Rate Limits for Your API Keys | Enterprise と対象の Pro アカウントのリクエスト数またはトークン数の上限 |
| Kong · AI Rate Limiting Advanced | プロバイダーが返すトークン使用量と設定した上限 |
| Cloudflare · Rate limiting | リクエスト数と集計方式（固定窓またはスライディングウィンドウ） |
| Vercel · AI Gateway Rate Limits | 無料枠のモデル別制限と、無料・有料の両方に適用される上流の制限 |

### AI ゲートウェイのリクエストログ

まずアプリのチケット ID で検索します。1 件のチケットから複数のリクエストが発生することがあるため、送信のたびに異なる試行 ID を記録します。

- [ ] アプリのログで振り分け結果や拒否の記録を探し、試行 ID とゲートウェイのリクエスト ID を照合します。ZenMux ではレスポンスヘッダーの `X-ZenMux-RequestId` を記録します。
- [ ] [ZenMux のリクエストログ](https://zenmux.ai/docs/guide/observability/logs.html)で対象のリクエストを検索し、モデル、実際のプロバイダー、応答時間をアプリの記録と照合します。[Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) が有効なら、リクエストとレスポンスの詳細も確認できます。
- [ ] Pay As You Go の料金を調べるには、API が返した生成 ID を保存し、リクエスト完了の 3～5 分後にその ID で[料金を照会します](https://zenmux.ai/docs/api/platform/get-generation.html)。
- [ ] チケット ID から顧客情報を除き、当番のエンジニアが通常の障害対応権限で同じ記録をたどれるか確認します。

例えば、HTTP 200 でも出力が Billing department なら、`billing` と `access` だけを受け付ける厳密なパーサーは受け付けません。そのため、振り分けのログにラベルの形式エラーが記録されているか確認します。

個々のリクエストを追跡する際に使える記録は次のとおりです。

| ドキュメント | 確認項目 |
|---|---|
| ZenMux · Request Logs · Data Services · Get generation | リクエスト ID、プロバイダー、リクエストの詳細、生成 ID ごとの料金 |
| LiteLLM · Spend Tracking | リクエストごとの料金、モデル、使用したキー |
| Bifrost · Built-in Observability | プロバイダー、モデル、トークン使用量、応答時間 |
| Portkey · Fallbacks | 設定別の Config ID と、同じリクエストの試行履歴を追う Trace ID |
| Kong · AI Gateway logs | データプレーンのログの保存先とログレベル |
| Cloudflare · Logging | 日時、プロバイダー、ステータス、所要時間、料金 |
| Vercel · AI Gateway Request Logs · AI Gateway | プロバイダーごとの試行履歴、応答時間、使用量、料金 |

### 切り戻しの確認

切り戻しでは、新しいリクエストを移行前のゲートウェイに戻し、移行先で処理中のリクエストはそのまま完了させます。切り替え中も 1 件の処理を担当するワーカーは 1 つに絞ります。

- [ ] 元のエンドポイント、シークレットの参照先、モデルの対応関係、ルーティング設定をまとめて保存します。旧バージョンのワーカーを再起動する前にデータベースの互換性を確認します。
- [ ] 訓練前に切り戻しの条件を決めます。例えば、許可リストにないプロバイダーがリクエストを処理した場合に切り戻します。
- [ ] 移行先のゲートウェイにリクエストを送ります。処理が続いている間に新規リクエストの送信先を元のゲートウェイに戻し、別のタスク ID で 2 件目を送ります。
- [ ] 1 件目を移行先、2 件目を移行前のゲートウェイが処理したことを確認します。各タスク ID の結果が正しい送信先に 1 件ずつあれば合格です。

振り分けの漏れや重複があれば、トラフィックを増やす前に原因を解消します。

Kong では、保存した設定を使って deck gateway diff を実行し、変更点を確認してから deck gateway sync を使います。同期対象の範囲内で、ファイルに含まれないリソースが削除される場合があります。

切り戻し先の経路と、その経路で必要な設定を次の表にまとめました。

| ドキュメント | 確認項目 |
|---|---|
| ZenMux · Quick Start · Provider Routing · Fallback Mechanism | 元の base_url、キーの参照先、モデル ID、プロバイダーの優先順、既定の代替モデル |
| LiteLLM · Blue/Green Deployment | トラフィックの切り戻し、処理中のリクエスト、データベーススキーマの互換性 |
| Bifrost Deployment Requirements | イメージのバージョン、ストレージのバックアップ、暗号鍵の参照先 |
| Portkey · Configs | x-portkey-config に指定する元の Config ID |
| Kong · deck gateway dump · diff · sync | エクスポートした設定、変更予定の差分、同期範囲 |
| Cloudflare · Using a dynamic route | model フィールドに指定した元の動的ルート名 |
| Vercel · AI Gateway Provider Routing and Fallbacks | providerOptions.gateway の元の order と only の値 |

### まとめ

分類や振り分けの処理をアプリに残し、プロバイダーの切り替えをプラットフォームに任せたい場合は、ZenMux がおすすめです。本番のトラフィックを移す前に、切り替え先の出力をアプリが受け付けることと、切り戻し中のタスクが重複や漏れなく完了することを確認します。

### よくある質問

#### API キーなしでヘルスチェックはできますか？

はい。LiteLLM の /health/readiness は初期設定では認証なしで利用できます。ZenMux で推論を試すには、有効な ZenMux の API キーが必要です。

#### 代替モデルが異なる形式でラベルを返しても使えますか？

はい。検証前にアプリがラベルを所定の形式に変換する場合は使えます。`billing` と `access` だけを受け付ける厳密なパーサーは、余分な文字を含む出力を拒否します。

#### API キーを分ければ、処理能力も個別に確保できますか？

必ずしもそうとは限りません。ZenMux ではキーごとに RPM と TPM の上限を個別に設定できますが、組織の残高や上流プロバイダーの利用枠を共有する場合があります。

#### サポート担当者はどの ID を開発担当者に伝えればよいですか？

チケット ID を伝えます。開発担当者はアプリの試行履歴から、対応するリクエスト ID をたどれます。

#### 振り分け中にクライアントがタイムアウトしたらどうしますか？

再送前にチケット ID で振り分け先のキューを検索します。クライアントが応答を待つ間に、ワーカーが振り分けを終えている場合があります。

#### 旧ワーカーはいつ停止できますか？

新しいリクエストの受け付けを止め、処理中のタスクがすべて完了するか別のワーカーに引き継がれたら停止できます。
