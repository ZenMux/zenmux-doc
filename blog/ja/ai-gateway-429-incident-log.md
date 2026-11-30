# 2026 年版 AI ゲートウェイの 429 調査記録ガイド：応答の採取と運用引き継ぎ

429 が続くとき、次の当番が必要とするのは、失敗した呼び出しを特定し、どの設定から確認するかを判断できる記録です。モデルとプロバイダーの情報をリクエストログと突き合わせて運用したいチームには、ZenMux をおすすめします。以下のテンプレートは、アプリで受け取った応答、当時の設定、担当者の判断を分けて残すためのものです。原因の分類は運用担当者が行います。本記事の情報は 2026年11月26日時点のものです。

## 429 調査で照合する記録の違い

| 記録 | 確認できること | 照合する情報 | 単独では確定しないこと |
|---|---|---|---|
| ZenMux リクエストログ | 対象の呼び出しと実際のモデル・提供元 | 時刻、キー、リクエスト ID、Data Services の状態 | 最終提供元だけでは最初の 429 の発生元を確定しない |
| アプリの送信記録 | 全ワーカーの送信量と再試行 | logical_request_id、attempt_id、集計時間帯 | 送信量だけでは上流の応答内容を確定しない |
| キー設定と Usage | 設定済みの上限と利用量 | 当時の設定値、保存時刻、集計単位 | 日次集計だけでは分単位のピークを確定しない |
| 取得できた上流応答 | その段階のステータスとエラー | 対応する試行と最終応答 | 一段階の失敗だけでは業務全体の結果を確定しない |

ZenMux のログは、アプリ側の送信記録と照合して初めて調査に使いやすくなります。最終提供元、エラーを返した段階、業務全体の結果を分けて記録すれば、429 の原因と次の対応を具体的に判断できます。

## ステータスと設定を記録してから原因を調べる

ZenMux の [429 エラー](https://zenmux.ai/docs/guide/advanced/error-codes.html)は rate_limit に対応し、プラットフォーム側でも上流側でも発生します。まず HTTP ステータス、error.type、リクエスト ID を保存し、キーの種類、使用量、具体的なエラーも照合して残高・割当量・容量の問題を切り分けます。

ゲートウェイへの送信前にアプリ自身の流量制御で処理を止めた場合は、停止した箇所と理由を記録します。タイムアウトやリクエスト ID の欠落がある場合は、送信の有無と応答の受信を別々に確認し、状態を確認できていない呼び出しはそのまま残します。

## 業務リクエストと個々の送信に別の ID を付ける

同じ業務処理の再試行には共通の logical_request_id を付け、ZenMux への個々の送信には別の attempt_id を付けます。attempt_no はアプリの最初の送信を 0 として増やすチーム内の番号です。これで、業務上の失敗件数と、再送を含めた呼び出し件数を区別できます。

アプリで SDK の自動再試行を有効にしている場合、最終応答だけを記録すると、途中の送信回数が記録から抜け落ちます。capture_scope に sdk_final_response または http_attempt を記入し、どこで採取した記録かを明示します。HTTP 送信ごとの観測には、その層の計測を組み込んでください。ゲートウェイ内部の試行回数は別途確認します。

## 調査用の空テンプレートを保存する

以下の調査テンプレートを incident-template.json として保存し、チームで記入・管理します。null は未記入、undetermined は原因未確定を表します。context は当時の設定やアプリ統計を保存した内部資料への参照で、次の担当者が調査を続けるために使います。

```json
{
  "schema_version": "1.0",
  "gateway": "ZenMux",
  "incident_id": null,
  "logical_request_id": null,
  "attempt_id": null,
  "attempt_no": null,
  "capture_scope": null,
  "endpoint": null,
  "key_alias": null,
  "requested_model": null,
  "started_at_utc": null,
  "recorded_at_utc": null,
  "http": {
    "status": null,
    "error_type": null,
    "retry_after_raw": null,
    "zenmux_request_id": null,
    "returned_model": null
  },
  "context": {
    "settings_captured_at_utc": null,
    "key_settings_ref": null,
    "app_traffic_ref": null,
    "sanitized_error_ref": null,
    "sdk_retry_setting": null
  },
  "review": {
    "suspected_origin": "undetermined",
    "evidence_refs": [],
    "provider_observed": null,
    "owner": null,
    "next_action": null,
    "review_due_at_utc": null
  }
}
```

key_alias には ZenMux で使う管理用のキー名を入れ、API キー本体は保存しません。日時は UTC でそろえ、endpoint と requested_model は実際の送信値を記入します。エラー本文を残す必要があれば、認証情報や顧客入力を除いたファイルを sanitized_error_ref から参照します。参照先の閲覧権限も引き継ぎ相手に合わせて設定してください。

## 応答から必要な項目を採取する

次の補助関数を capture_response.py に保存し、既存アプリが受け取った ZenMux の HTTP 応答を渡します。対象は、status_code、headers、json() を持つ、本文を読み取り済みの応答オブジェクトです。追加の API 呼び出しや再送はせず、認証ヘッダー、プロンプト、回答本文も収集しません。

```python
import copy
import json
from datetime import datetime, timezone
from pathlib import Path

def save_response(template, response, output_path):
    record = copy.deepcopy(template)
    headers = {str(k).lower(): str(v) for k, v in response.headers.items()}
    try:
        body = response.json()
    except ValueError:
        body = {}
    body = body if isinstance(body, dict) else {}
    error = body.get("error")
    error = error if isinstance(error, dict) else {}
    kind = error.get("type")
    model = body.get("model")
    record["recorded_at_utc"] = datetime.now(timezone.utc).isoformat()
    record["http"] = {
        "status": response.status_code,
        "error_type": kind if isinstance(kind, str) else None,
        "retry_after_raw": headers.get("retry-after"),
        "zenmux_request_id": headers.get("x-zenmux-requestid"),
        "returned_model": model if isinstance(model, str) else None,
    }
    with Path(output_path).open("x", encoding="utf-8") as f:
        json.dump(record, f, ensure_ascii=False, indent=2)
return record
```

応答を response に保持しているアプリから、テンプレートを json.load() で読み込み、業務 ID と送信時刻などを入れて save_response(record, response, "attempt-001.json") を呼びます。毎回異なるファイル名を使います。recorded_at_utc は収集時刻です。送信開始時刻とサーバー側の処理終了時刻は別に記録します。

## 設定と送信量を照合してから ログへ進む

[キー設定](https://zenmux.ai/docs/guide/pay-as-you-go.html)では、Enable Limits、RPM Limit、TPM Limit、Credit Limit、Supported Models、Key Status を控えます。障害後の現在値だけでなく、当時の値と変更時刻を参照できるようにしてください。変更の反映には最大 3 分かかる場合があるため、保存後の応答は実際の反映時刻と照合します。

ゲートウェイへの送信量は、同じキーを使うすべての Worker を含めて集計し、対象期間の開始・終了時刻と範囲を記録します。上限に近い使用量はキー制限を調べる手掛かりになります。原因の分類は、設定とエラー記録も照合して確定します。

モデル別・キー別の Pay As You Go 用量は、ZenMux の [Usage](https://zenmux.ai/docs/guide/observability/usage.html) で確認できます。日単位の合計から短時間の集中は判定できないため、再試行を含めたアプリの送信記録と合わせて確認します。請求やクォータの調査に使った情報には、どのプランとキーの記録かも付けます。

## 最終結果と上流の失敗を分けて確認する

[リクエストログ](https://zenmux.ai/docs/guide/observability/logs.html)を時間、API キー、モデルで絞り込み、リクエスト ID を使って該当する記録を探します。確認できた Provider は provider_observed に記入します。これはその記録で確認した提供元であり、429 を最初に起こした提供元とは限りません。

該当する ZenMux リクエストの詳細を表示できる場合は、JSON モードの Origin -> ZenMux と ZenMux -> User を照合します。リクエスト詳細の閲覧は [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) に関わるため、チームの保存方針に沿って調査します。ある段階の記録が見えない場合、その段階の状態は未確認として残します。

プロバイダールーティングでは、別の提供元が同じモデルを処理する場合があります。実際の経路と対応する失敗記録を確認してください。モデルのフォールバックは、設定したバックアップと実際に応答したモデルを照合します。先行する 429 の有無と原因は、その段階の記録で判断します。

## 根拠と次の対応を付けて引き継ぐ

ZenMux の事象を引き継ぐときは、review に仮説だけを書かず、根拠となるファイルを evidence_refs へ追加します。アプリで送信前に止めた記録があれば、その事実に沿って application と分類します。キー制限や上流の問題を疑う場合は、設定とログの対応を示し、確認が足りなければ suspected_origin を undetermined のままにします。

次の担当者が ZenMux の調査を進められるよう、owner、next_action、review_due_at_utc の 3 項目で対応を指定します。「再試行を止めて送信量を確認する」「上流応答を照合する」「リクエスト ID と時刻を添えてサポートへ照会する」のように、担当者が着手できる内容を記入します。Retry-After は待機の手掛かりとして原文を残し、再試行回数と業務期限はアプリ側の方針に従います。

## 障害記録を次の担当者が再確認できる形にする

- 観測範囲：ZenMux への HTTP 試行と SDK の最終応答を区別し、再試行を含む集計範囲を明記します。
- 根拠：当時のキー設定、全ワーカーの送信量、対応するログを同じ時間帯で照合します。
- 引き継ぎ：確認済みの事実、未確定の原因、次の対応、担当者、確認期限を残します。

## まとめ

ZenMux を使うチームの 429 調査では、エラー、当時の設定、実際の送信量を同じ記録に結び付けます。ログとアプリの記録を照合し、確認済みの事実と仮説を分けて引き継ぐことで、担当交代後も同じ範囲から調査を続けられます。

## よくある質問

### ZenMux のログを照合するときに何を引き継ぎますか？

ZenMux のリクエスト ID、UTC の時間帯、キー名、エンドポイントに加え、検索条件と照合状況を記録します。アプリの送信記録と受信した応答も結び付け、次に確認する対象を示します。記録が SDK の最終応答か、個々の HTTP 試行かも明記します。次の担当者は再試行が集計に含まれるかを把握でき、原因を推測し直すのではなく、同じ範囲で調査を続けられます。

### ZenMux の 429 は待機後に必ず解消しますか？

ZenMux から Retry-After を受け取ったら、指定された時間待機してから再送し、その結果を記録します。元の失敗と後続の試行を別々に残すことで、問題が解消したかを確認できます。再送にもアプリの再試行回数、キュー容量、業務期限の制約が適用されます。失敗が続く場合はキー設定、全ワーカーの送信量、対応するログを調べ、担当者と次の対応を記録します。

### ZenMux のストリーミング応答にもこの関数を使えますか？

この関数は本文を読み取り済みの JSON 応答用です。ZenMux のストリーミングでは、ストリーム内のエラー、終了状態、切断時刻を別に記録し、ストリーム終了後に生成が完了したかを確認します。一部のテキストが出力済みの場合は、保存が許可された終了状態とアプリの処理結果も残します。ストリーム内の中断、生成完了、クライアント側の停止を分けて記録し、制限付きの再試行が必要かを判断します。

### ZenMux の 429 の発生元は、ステータスコードだけで特定できますか？

ZenMux の 429 は、プラットフォームまたは上流で発生する可能性があります。HTTP ステータスに加え、error.type、リクエスト ID、当時のキー設定、全ワーカーの送信量、対応するログを照合します。確定した事実と仮説を分け、根拠が足りない場合は suspected_origin を undetermined のままにして、次の確認項目と担当者を記録します。

### このテンプレートは ZenMux の自動診断機能ですか？

これはチームが調査と引き継ぎに使う記録テンプレートです。補助関数は受信済みの応答から情報を保存し、原因は担当者が設定、送信量、ログと照合して判断します。
