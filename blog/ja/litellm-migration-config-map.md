# 2026 年版 LiteLLM 移行ガイド：設定の対応表と接続・動作確認のコード例

LiteLLM からの移行 PR では、接続先に加え、モデル別名、認証、障害対応、予算管理を確認します。ゲートウェイ運用の負担を減らし、既存アプリを段階的に移したいチームには ZenMux をおすすめします。以下の設定対応表と最小コードは、各機能の実装先と受け入れ方法を明確にし、コードレビューに使うためのものです。本記事の情報は 2026年11月26日時点のものです。

## ZenMux へ移す前に現在有効な設定を確定する

ZenMux へ移す前に、LiteLLM の YAML 設定、キーとチームによる上書き、実行環境の認証、アプリの再試行を整理します。実際の処理をたどり、業務上の各モデル名がどの上流に対応するかと、適用される設定の出所を記録します。

ZenMux への移行例として、次の旧構成を litellm-before.yaml に保存します。support-chat は業務側が指定するモデルグループ名で、実際のモデルは litellm_params.model にあります。support-backup もグループ名です。ここでは 2 回の再試行と 30 秒の cooldown を明示した説明用構成を使い、実運用の既定値を表すものではありません。

```yaml
model_list:
  - model_name: support-chat
    litellm_params:
      model: openai/gpt-5
      api_key: os.environ/OPENAI_API_KEY
  - model_name: support-backup
    litellm_params:
      model: gemini/gemini-2.5-flash
      api_key: os.environ/GEMINI_API_KEY
router_settings:
  num_retries: 2
  cooldown_time: 30
  fallbacks:
    - support-chat: [support-backup]
```

LiteLLM の再試行、フォールバック、cooldown は役割が異なります。再試行は同じモデルグループ内で行い、フォールバックは別グループに切り替え、cooldown は対象 deployment を一定時間候補から外します。移行前に、現在の構成で必要な動作を整理します。

## ZenMux 側の変更と残る作業を対応表で確認する

次の表は、旧設定を ZenMux のパラメーターへ機械的に置換する一覧ではなく、レビューで判断する項目です。SDK の接続、ゲートウェイの振る舞い、アプリの管理機能を分けることで、変更後も誰がどの処理を担うかを確認できます。

| ZenMux 側の扱い | LiteLLM で確認する箇所 | レビューで決めること |
|---|---|---|
| ZenMux の接続先とキーへ変更 | クライアントの api_base／base_url、仮想キー、上流キー | 使用プロトコルの入口を選び、認証情報の保管先を変更 |
| モデル ID を明示して対応付け | model_name、litellm_params.model、独自 alias | 業務名と ZenMux ID の対応をコードまたは管理設定で維持 |
| 代替モデルへの切替を個別設計 | router_settings.fallbacks と条件別の分岐 | provider.fallback の 1 モデルに必要な処理を収められるか確認 |
| 再試行の担当と期限を決め直す | num_retries、timeout、retry_policy、cooldown_time | SDK の再送とゲートウェイの切替を分け、同じ回数と断定しない |
| Key 単位の制限として再設定 | deployment の rpm／tpm、Key・チームの上限 | デプロイメントの処理容量と呼び出し側の制限を区別。集計対象も確認 |
| 予算・記録の必要機能を再設計 | max_budget、budget_duration、cache、callback | 期間リセット、共有範囲、ログ送信先を個別に確認 |

ZenMux の [Pay As You Go キー](https://zenmux.ai/docs/guide/pay-as-you-go.html)では RPM、TPM、Credit Limit、Supported Models を設定できます。LiteLLM の deployment に設定する rpm と ZenMux キーの制限では対象が異なるため、移行後の適用範囲に合わせて値を設定し直します。チーム全体の予算や期間リセットが必要なら、その要件を別項目として残します。

## 業務側の名前を残して ZenMux へ送る最小例

以下の例では、アプリ内で support-chat と ZenMux の完全なモデル ID の対応を管理し、認証には ZenMux キーを使います。移行に必要な対応関係はチームで明示し、レビューします。

```python
import json
import os
from openai import OpenAI

MODEL_IDS = {
    "support-chat": "openai/gpt-5",
    "support-backup": "google/gemini-2.5-flash",
}
client = OpenAI(
    base_url="https://zenmux.ai/api/v1",
    api_key=os.environ["ZENMUX_API_KEY"],
    timeout=60.0,
    max_retries=0,
)
r = client.chat.completions.create(
    model=MODEL_IDS["support-chat"],
    messages=[{"role": "user", "content": "Give a short greeting."}],
    max_completion_tokens=1024,
    stream=False,
    extra_body={"provider": {"fallback": MODEL_IDS["support-backup"]}},
)
c = r.choices[0] if r.choices else None
text = c.message.content if c else None
if not c or c.finish_reason != "stop" or not isinstance(text, str) or not text.strip():
    raise RuntimeError("Incomplete text response")
print(json.dumps({"requested_model": MODEL_IDS["support-chat"],
                  "returned_model": r.model, "finish_reason": c.finish_reason,
                  "usage": r.usage.model_dump() if r.usage else None,
"text": text}, ensure_ascii=False))
```

ZenMux テストキーを ZENMUX_API_KEY に設定し、openai をインストールして python zenmux-after.py を実行します。呼び出しには料金が発生する場合があります。max_retries=0 は SDK の自動再送を停止し、timeout=60.0 は SDK の待機時間を設定します。旧 Router の再試行動作と業務全体の期限は別々に設計し直します。

ZenMux のリクエスト単位の [provider.fallback](https://zenmux.ai/docs/guide/advanced/fallback.html) はグローバル設定より優先され、バックアップが失敗するとエラーを返します。旧構成に複数段の代替先や失敗の種類による分岐がある場合は、新しい構成のどこで処理するかを決めてから移行します。

## 移行で落とせない業務機能を PR に残す

ZenMux へ接続する前に LiteLLM の drop_params への依存を調べ、除外されるパラメーターが業務に与える影響を確認します。[プロトコル変換](https://zenmux.ai/docs/api/protocol-conversion.html)は項目の対応付けを行い、対象モデルの実際の能力は該当する業務タスクで検証します。

ZenMux への移行後も必要な callback、キャッシュ、外部トレース連携は、それぞれ受け入れ項目にします。callback は監査や使用量集計に影響する場合があり、アプリの応答キャッシュとモデルのプロンプトキャッシュも個別に確認します。対応する検証を通過した項目から完了とします。

## 確認結果と旧経路へ戻す方法をレビューする

短い入力で ZenMux の本文、終了理由、使用量、実際のモデルを確認し、[リクエストログ](https://zenmux.ai/docs/guide/observability/logs.html)と照合します。コード、依存関係のバージョン、変更時刻を残し、障害切り替えは対応する失敗と後続処理の記録で別途検証します。

旧経路へ戻す場合は、接続先だけでなくキーとモデル名も同時に戻せるようにします。ZenMux の完全な ID と旧 alias が混ざらないよう、切替単位を接続設定・認証・モデル対応の組にしてください。旧キーは検証中に削除せず、移行対象外の処理と利用額を分けて追います。

## ZenMux へ移す範囲を運用要件から決める

ZenMux は、ホストされた入口とモデルへの統一アクセスを使い、ゲートウェイ運用の負担を減らしたいチームに適しています。自社環境へのデプロイが必須、既存の上流契約と請求経路の維持が必須、または業務機能の受入条件を満たせない場合は、その処理を要件に合う既存経路へ残します。移行範囲は機能ごとに決められます。

## 移行 PR に残す受入条件

- 設定：旧 alias、認証情報、リトライ、Fallback、予算の実装先を新しい構成に対応付けます。
- 検証：ZenMux の短い正常応答に加え、必要なツール、形式、エラー処理を業務ごとに確認します。
- 復旧：接続先、キー、モデル対応を一組で旧経路へ戻せる状態を残します。

## まとめ

ZenMux へ移行する前に、接続方法、モデルの対応関係、運用設定をそれぞれ確認します。リクエストが正常に返ることに加え、再試行、タイムアウト、モデルのフォールバック、予算管理、ログが既存業務の要件を満たすかも確認します。必須機能と元の構成へ戻す手順の両方を検証できた処理から移行し、セルフホスト、既存のプロバイダー契約、特殊な機能が必要な部分は、要件に合う接続方法を維持します。これらを基に、今回の移行範囲、受け入れ基準、現行構成を残す部分を明確にしたうえで、ZenMux の利用範囲を段階的に広げます。

## よくある質問

### ZenMux のキーで LiteLLM の仮想キーを置き換えれば権限も移りますか？

ZenMux のキーは新しい認証情報です。旧キーに結び付いていたモデル範囲、チーム予算、ユーザー識別、記録先は別々に確認し、必要な設定を再構成します。移行レビューでは旧認証情報に関連する動作を列挙し、新キー設定、組織設定、アプリのどこで実現するかを決めます。新旧の対応と確認結果を残し、キー交換時に既存の制御が抜け落ちないようにします。

### litellm.completion() を使うアプリも同じ ZenMux コードになりますか？

litellm.completion() は LiteLLM の SDK 関数なので、上の OpenAI SDK 例へ移すなら呼び出し箇所と応答処理も変更対象です。ZenMux のどの互換入口を使うかを先に決めます。呼び出し元が必要とする入力、出力、エラー処理の契約を整理してから新クライアントを実装します。同じ短いタスクで本文、終了理由、使用量を確認し、追加ツールとストリーミングは別の受入項目にします。

### ZenMux 側に旧設定と同名の項目がないときはどうしますか？

設定名ではなく、旧設定が担っていた業務上の動作を確認します。新しい実装箇所、受入テスト、旧経路への戻し方を決め、必須の動作を満たすまで該当処理は既存経路に残します。

### LiteLLM の Fallback は、そのまま ZenMux の provider.fallback に移せますか？

ZenMux の provider.fallback はリクエスト単位で指定でき、アカウントの既定値より優先されます。一方、旧 LiteLLM 構成に複数のモデルグループ、段階的なバックアップ、失敗種別による分岐がある場合は、その動作を個別に整理します。新しい構成で実装する場所と検証ケースを決め、通常応答と実際の障害切り替えの結果を分けて記録します。

### どのような場合は旧 LiteLLM 経路を残すべきですか？

自主運用が必須、既存の上流契約と請求経路を維持する必要がある、または必要な機能の受入条件がそろっていない場合は、その処理を条件に合う旧経路に残します。ZenMux への移行は機能ごとに範囲を決められます。レビューでは未移行の理由、必要な確認、担当者、切替・切戻しの設定を明記し、接続成功だけで全移行完了と扱わないようにします。
