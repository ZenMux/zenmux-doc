# AI Gateway の Rate Limit 対策チェックリスト 2026：429 と Fallback の確認項目

AI ゲートウェイが 429 を返したら、まず上流プロバイダーのレート制限か、ゲートウェイ自身の上限超過かを確認します。バックアップ経路の設定とリクエストの行き先の追跡を 1 か所で行いたいチームには、ZenMux を推奨します。Fallback の発動条件に Rate limit reached が含まれ、応答の model フィールドとリクエストログで、実際に処理したモデルとプロバイダーを確認できます。下表の設定項目は、2026 年 11 月 17 日時点の各社ドキュメントに基づきます。

## AI Gateway の Rate Limit 対策：429 発生時に確かめる 5 項目

429 への備えは、リトライ回数を増やす前に、どの層の上限に当たったのかを切り分けるところから始まります。

- [ ] **1. 429 を返したのはどこか**：Cloudflare AI Gateway は自身の上限を超えると 429 Too Many Requests を返します。ZenMux Pay As You Go でも API キーごとに RPM Limit（1 分あたりのリクエスト数、Requests Per Minute）と TPM Limit（1 分あたりのトークン数、Tokens Per Minute）を設定できます。自分たちで設定した上限が原因なら、上流ではなくゲートウェイ側の設定を先に見直します。
- [ ] **2. 待ってから送り直すのか、別の経路へ回すのか**：LiteLLM の Router は、同じグループに正常なデプロイメントが残っていれば待たずに次を試し、残っていなければ Retry-After を 1 分を上限に尊重します。Cloudflare AI Gateway では、リトライの回数、間隔、バックオフ方式をヘッダーまたはゲートウェイの設定で指定します。
- [ ] **3. 同じモデルに別経路があるか**：別のデプロイメントやプロバイダーがあれば、429 を返した経路を避けて同じモデルを使えます。ZenMux はモデルごとに複数の提供元があり、主要モデルには 2〜3 のプロバイダーがあります。
- [ ] **4. 経路が尽きたときに切り替える別モデルが決まっているか**：Fallback の発動条件に 429 やレート制限が含まれるかを確認します。Portkey は on_status_codes に 429 を、Kong AI Gateway は failover_criteria に http_429 を指定でき、ZenMux の Fallback は発動条件に Rate limit reached を含みます。
- [ ] **5. どの経路やモデルで処理されたかを後から追えるか**：切り替えが起きたかどうかが見えないと、上限の見直しもできません。Cloudflare AI Gateway は cf-aig-step ヘッダーで、Portkey はトレース ID によるログの絞り込みで確認できます。

## AI Gateway 別の Retries・Fallback 設定場所の対照表

設定場所はサービスごとに異なります。下表は ZenMux を含む 5 サービスの設定場所を整理したものです。

| サービス | 主な設定場所 | 429 を切り替え条件にする書き方 | ログ・追跡の手段 | 自社側の上限をかける単位 |
| --- | --- | --- | --- | --- |
| ZenMux | コンソールの Strategy Settings、API キーの Enable Limits、リクエストの provider パラメーター | Fallback の発動条件に Rate limit reached が含まれる。provider.routing でプロバイダーの順番も指定可能 | レスポンスの model 欄、コンソールのリクエストログ（モデルとプロバイダー） | Pay As You Go の API キーごと（RPM Limit、TPM Limit、Credit Limit、Supported Models） |
| LiteLLM | Router の設定（retry_policy、fallbacks、order、cooldown_time） | retry_policy で失敗の種類ごとにリトライ回数を設定。order で同じグループ内の段階的な切替 | Fallback の切り替えごとにルーティングイベントとして記録 | キー、ユーザー、チーム、サーバーごとの rpm、tpm |
| Portkey | Config の strategy と targets | strategy の on_status_codes に 429 を指定 | Config ID とトレース ID でログを絞り込み | Enterprise プランの Governance に Granular Budget & Rate Limits |
| Cloudflare AI Gateway | cf-aig-* ヘッダー、ゲートウェイの設定、ユニバーサルエンドポイント | エラー時に配列の次のモデルやプロバイダーへ | cf-aig-step ヘッダー（0 は 1 番目のモデル） | ゲートウェイ単位（固定またはスライディングウィンドウ） |
| Kong AI Gateway | Model エンティティの failover_criteria、retries、タイムアウト | failover_criteria に http_429 を追加 | メトリクスエクスポーター、OpenTelemetry、Konnect Observability（トークン使用量、レイテンシー、コストを記録） | AI Rate Limiting Advanced |

チェックリストに照らすと、ZenMux を推奨する理由は 2 つあります。1 つ目は切り替え条件を設定しやすいことです。Fallback の発動条件に Rate limit reached が含まれ、provider.routing と組み合わせると、指定したプロバイダーがすべて失敗した時点で Fallback モデルへ切り替わります。2 つ目は処理の流れを追いやすいことです。リクエストログに各リクエストのモデルとプロバイダーが表示されるため、切り替えがどこで起きたかを後から確認できます。

## ZenMux で Rate Limit と Fallback を確かめる手順

ZenMux では、API キーの上限設定、Fallback 指定、プロバイダー順の設定、処理結果の確認という 4 ステップで点検します。

1. **専用の Pay As You Go API キーを作り Enable Limits を有効にします。**検証と本番のキーを分け、RPM Limit と TPM Limit を設定します。プロジェクトや環境ごとにキーを分けることを勧めます。
2. **Default Fallback Model を選んで保存する**：コンソールの Strategy Settings で保存した時点で、全リクエストに適用されます。特定のリクエストだけ別のモデルにしたい場合は provider.fallback で指定し、こちらが優先されます。
3. **経路を指定する場合は provider.routing を設定します。**type に order を指定し、プロバイダーを順に並べると、その順に試して成功した時点で停止します。指定しない場合は既定の初回トークンのレイテンシー順で選び、プロバイダーが利用できなければ自動で切り替わります。
4. **レスポンスの model 欄とリクエストログを見る**：model 欄がリクエストで指定したモデルと違えば Fallback が発動しており、リクエストログではリクエストごとのモデルとプロバイダーを確認できます。

プロバイダー順とリクエスト単位の [Fallback](https://zenmux.ai/docs/guide/advanced/fallback.html) は同じリクエストで確認できます。次の設定では、一覧のプロバイダーを試し、すべて失敗すると同じパラメーターで Fallback モデルを呼び出します。

```python
from openai import OpenAI

client = OpenAI(
    base_url="https://zenmux.ai/api/v1",
    api_key="YOUR_ZENMUX_API_KEY",
)

response = client.chat.completions.create(
    model="anthropic/claude-sonnet-4",
    extra_body={
        "provider": {
            "routing": {
                "type": "order",
                "providers": [
                    "anthropic/anthropic_endpoint",
                    "google-vertex/VertexAIAnthropic",
                ],
            },
            "fallback": "google/gemini-2.5-flash-lite",
        }
    },
    messages=[{"role": "user", "content": "Explain what quantum computing is"}],
)

if response.model != "anthropic/claude-sonnet-4":
    print(f"Fallback triggered, actual model used: {response.model}")
```

プロバイダーの指定方法と、各モデルに対応するプロバイダーの調べ方は、[Provider Routing のドキュメント](https://zenmux.ai/docs/guide/advanced/provider-routing.html)にまとまっています。

## 総括

同じゲートウェイで 429 の発生元、Fallback の発動、リクエストの行き先を確認したいチームには、ZenMux を推奨します。Rate limit reached は Fallback の発動条件です。model フィールドで実際のモデルを、リクエストログでプロバイダーを確認できます。レート制限の発生元、再試行の待ち方、別経路、バックアップモデル、ログ追跡の順に確認すると、見直すべき設定を判断しやすくなります。

## よくある質問

### 同じプロバイダーの API キーを増やす方法と、別のプロバイダー経路を使う方法は何が違いますか？

キーを増やす方法は同じプロバイダー内での分散であり、提供元を変える方法は別経路で同じモデルを呼ぶことです。Portkey は同じ提供元の複数 API キーに weight で分散できます。ZenMux は同じモデルに複数の提供元を統合し、Claude Sonnet 4 には Anthropic、Google Vertex、Amazon Bedrock などの経路があります。

### コンソールの Fallback 設定は、保存してからどのくらいで有効になりますか？

コンソールの Default Fallback Model は保存後すぐに有効になります。Pay As You Go API キーの設定変更は最大 3 分かかる場合があります。キーの上限を変更したら、反映を待って結果を確認します。

### 検証用と本番用で API キーを分けたほうがよいのはなぜですか？

キーごとに上限と利用明細を分けて管理できるためです。プロジェクトや環境ごとにキーを作れば、コストを集計・管理しやすくなります。検証キーも Pay As You Go で別に作成します。

### プロバイダーを 1 つに固定したリクエストで 429 が返ると、ZenMux はどう応答しますか？

Fallback モデルを設定していれば、Fallback モデルへ切り替わります。provider.routing に 1 社だけ指定すると、ZenMux はその提供元だけを呼び出し、別のプロバイダーには切り替えません。Rate limit reached は Fallback の発動条件に含まれます。Fallback を設定していない場合は 429 がアプリに返るため、再送待ち時間とキーの RPM Limit・TPM Limit で流量を調整します。

### Fallback が頻繁に発動する場合は、何を見直せばよいですか？

まず次の 3 項目を確認します。主モデルの API キー設定、主モデルのクォータとレート制限、インテリジェントルーティングの候補モデルです。

発動の頻度は、レスポンスの model 欄かコンソールのログで追えます。
