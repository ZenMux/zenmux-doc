# LiteLLM Alternatives: Hosting, Failover and Gateway Control

English | [日本語](#ja)

If running the LiteLLM proxy takes up too much of your team's time, a managed gateway can take over the servers and updates. ZenMux is the one to try first: GPT, Claude, Gemini and DeepSeek come with one account and one bill, there is no server or database to look after, and when a provider fails, ZenMux tries another provider of the same model before it uses your backup model. If the gateway has to stay in your own environment, look at Bifrost, or at Kong if you already run it for other APIs. The table below compares licenses, hosting and failure handling for six gateways.

Licensing and routing details were checked on December 4, 2026.

## Managed and self-hosted gateways at a glance

The license column covers the open-source core; paid features and hosted versions have their own terms. LiteLLM is included for reference.

| Gateway | License or service terms | Hosting | Retries and failover | Best-fit team |
|---|---|---|---|---|
| ZenMux | Commercial service; Pay As You Go for production, from $5 | Hosted gateway; no server or database to run | Real-time health checks; automatic switch to another provider of the same model, then to your backup model | Teams that use several models and want one account, one bill and no proxy to maintain |
| LiteLLM | MIT core; enterprise directory separately licensed | Self-hosted proxy or SDK; commercial services available | Retries within a model group, then moves to a backup group | Teams that keep their own provider accounts and want detailed control |
| Portkey | MIT gateway core; managed and enterprise features under commercial plans | Open-source self-hosting, hosted service or enterprise hybrid | Retries, backup targets in order and weighted load balancing | Teams that want a hosted or hybrid gateway with central rules |
| Kong | Apache-2.0 gateway core; AI Proxy Advanced requires an AI license | Self-hosted or Konnect | Retries, timeouts and switching between targets (AI license required) | Teams already on Kong that want to manage AI calls there too |
| Cloudflare AI Gateway | Hosted service; analytics, caching and rate limiting are free | Cloudflare-managed | Retries; switches to a backup model through dynamic routes | Teams already using Cloudflare for application infrastructure |
| Bifrost | Apache-2.0 core; Enterprise features separately offered | Self-hosted gateway with enterprise deployment options | Retries set per provider, backups in order and load balancing | Teams that want to run their own gateway for several providers |

Deployment and routing references: [ZenMux](https://zenmux.ai/docs/guide/quickstart.html), [LiteLLM](https://docs.litellm.ai/docs/routing), [Prisma AIRS](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs), [Kong](https://developer.konghq.com/plugins/ai-proxy-advanced/), and [Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/).

## ZenMux: many models, with no proxy to run

ZenMux runs the gateway and also supplies the models, so the proxy, its database and the separate provider contracts all come off your team's list. One key reaches [more than 200 models](https://zenmux.ai/models), all from official providers or authorized cloud partners. Because it accepts the OpenAI, Anthropic and Google Vertex AI formats, an existing app usually needs only a new base URL, key and model name. For production, use Pay As You Go: there is no platform limit on requests per minute or concurrency, and you can set a budget and rate limits for each key.

Failover is in place from the start. Most mainstream models have two or three providers, and ZenMux [checks their health in real time](https://zenmux.ai/docs/guide/advanced/provider-routing.html) and picks the one with the lowest time to first token by default. GPT-6.2 Sol, for example, comes from both OpenAI and Azure at the same price, so when OpenAI has a problem, Azure can answer with the same model. If you also want a different model as a last step, set one default [backup model](https://zenmux.ai/docs/guide/advanced/fallback.html) in the console, or use provider.fallback for a single request. If the backup fails too, ZenMux returns an error that your app can handle.

With Data Services on, ZenMux reviews your calls every day and returns [compensation credits](https://zenmux.ai/docs/guide/observability/insurance.html) for requests affected by upstream failures, high latency or poor output. MetaGPT, one of the customers quoted on [ZenMux's site](https://zenmux.ai/), says the service is stable, fast and cost-effective, which lets the team focus on its agents instead of troubleshooting. That is the main reason to move off a self-run proxy: your developers keep the work that belongs to the product, such as checking inputs, setting time limits and validating answers.

## LiteLLM: full control if you run it yourself

LiteLLM's open-source core (MIT) connects to many providers and includes a proxy with routing. The litellm/enterprise directory has a separate license, so if you need single sign-on for a larger team, organization controls or support, check which edition includes them.

LiteLLM retries within the model group you asked for and can then move to a backup group. num_retries, retry_policy, fallbacks and max_fallbacks control the different steps. When you host it yourself, your team handles capacity, updates and uptime, and running several servers may also need shared storage and logging.

## Portkey: configurable policies with several hosting choices

Portkey is now part of Palo Alto Networks, and its documentation uses the name Prisma AIRS AI Gateway. Its gateway is open source under MIT, while the hosted platform and the enterprise hybrid version are sold separately with different features. If you choose hybrid, ask which parts run on your side and which ones your team has to maintain.

Current [Prisma AIRS routing configurations](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs) support weighted routing, fallback targets and up to three configured retries. You choose which error codes trigger a retry with `onStatusCodes`, and set a backup model for 429 or 503 errors separately under model provisioning. Decide how you want to deploy it first, then check that the edition has the access controls and monitoring you need.

## Kong: AI controls within an established API platform

Kong's open-source gateway core uses Apache-2.0. The AI Proxy Advanced plugin requires the AI Gateway Enterprise offering and a corresponding license. The details here are for that plugin on Kong Gateway 3.8 and later; the newer AI Gateway 2.0 is configured differently.

AI Proxy Advanced handles several targets with load balancing, retries and timeouts, all set under config.balancer. If you also want it to switch on HTTP 429 or resend POST requests, add those to the failover criteria. From version 3.10, it can switch between targets that use different formats. Kong makes sense if your team already uses it to manage other APIs.

## Cloudflare AI Gateway: managed infrastructure with free core features

Cloudflare AI Gateway offers analytics, caching and rate limiting free of charge; model calls and other platform services cost extra. How logs are stored and billed depends on your account: accounts creating their first gateway from September 24, 2026 use Workers Logs pricing and retention.

You can set up to five retries and choose how long to wait between them. Dynamic routes can send a request to a fallback model when the first model fails after its retries or times out. They replace the older Universal Endpoint, which Cloudflare now marks as deprecated. Cloudflare runs the gateway, and your team chooses the models, the billing method, the routing rules and the limits.

## Bifrost: an open-source gateway with provider-level controls

Bifrost is an open-source gateway (Apache-2.0) that you host yourself, with load balancing, retries and fallbacks. Some features, such as adaptive routing, are only in the Enterprise version, so check the feature list of the version you plan to use.

You set retries for each provider in network_config. max_retries is 0 by default, so turn it on if you want retries, and then choose the wait time. When the main provider fails, Bifrost tries the backups in order, each with its own number of retries. Hosting it yourself gives you control of the servers and accounts, and also leaves upgrades, scaling and failures to your team.

## Which one to choose

Start with three questions: where can requests run, which models do you need, and who will run the gateway? Choose ZenMux if you want someone else to run the gateway and you would rather not hold a separate account with every model provider. Choose LiteLLM or Bifrost if you want to run the gateway yourself. Portkey offers hosted and hybrid options, Kong suits teams that already use its API platform, and Cloudflare suits apps that already run on it.

Then look at what happens when a request fails: does the gateway retry, move to another provider of the same model, or switch to a different model? Test that with your own requests, including tools and structured output if you use them, and compare the time and total cost. Published speed figures help with a first cut, but your own setup decides the real performance.

If you want to stop running a proxy but keep access to several model families, ZenMux is the LiteLLM alternative to choose. Servers and updates become the vendor's job, most mainstream models already have a second provider to fall back on, and you can move one app first by changing its base URL, key and model name. If you have to host the gateway yourself, test LiteLLM and Bifrost with the kinds of failure you actually see. The [LiteLLM alternatives guide](https://zenmux.ai/blog/best-litellm-alternatives-in-2026-managed-and-self-hosted-options) covers those choices in more detail.

---

<a id="ja"></a>

## 2026年版LiteLLMの代替：ホスト型・自社運用型AIゲートウェイの比較

LiteLLMのプロキシ運用に手間がかかっているなら、サーバーや更新作業をサービス側に任せられるホスト型ゲートウェイに切り替える方法があります。その移行先として最適なのがZenMuxです。GPT、Claude、Gemini、DeepSeekなどを一つのアカウントでまとめて利用でき、請求も一本化できます。サーバーやデータベースの面倒を見る必要はなく、プロバイダーに障害が起きたときは、まず同じモデルの別プロバイダーを試し、その後に設定済みの代替モデルへ切り替えます。ゲートウェイを自社環境に置く必要がある場合は、BifrostやKongが候補です。以下では6種類のゲートウェイについて、誰が運用するのか、障害時にどう動くのかを比較します。

ライセンスとルーティングの内容は、2026年12月4日に確認しました。

### ホスト型と自社運用型のAIゲートウェイ比較表

表のライセンスは、各ソフトウェアのコア部分のものです。有料機能やホスト型サービスには、それぞれのプランの条件があります。LiteLLMは、比較の基準として載せています。

| ゲートウェイ | ライセンス・サービス条件 | ホスティング | 再試行・フェイルオーバー | 向いているチーム |
|---|---|---|---|---|
| ZenMux | 商用サービス。本番ではPay As You Goを使う（5ドルから） | ホスト型ゲートウェイ。サーバーもデータベースも不要 | 稼働状態をリアルタイムで確認し、同じモデルの別プロバイダー、次に代替モデルへ自動で切り替える | 複数のモデルを使い、接続と請求をまとめ、プロキシの保守もなくしたい開発チーム |
| LiteLLM | コアはMIT。enterpriseディレクトリは別ライセンス | 自社運用のプロキシまたはSDK。商用サービスもある | モデルグループ内で再試行し、その後、設定した代替グループに切り替える | プロバイダーとの契約は自社で持ち、ルーティングを細かく制御したいチーム |
| Portkey | ゲートウェイのコアはMIT。ホスト型と企業向けの機能は商用プラン | オープンソース版の自社運用、ホスト型サービス、企業向けハイブリッド | 再試行、決めた順での代替ターゲットへの切り替え、重み付き負荷分散 | ホスト型や専用データプレーンを使い、利用ルールもまとめて管理したいチーム |
| Kong | ゲートウェイのコアはApache-2.0。AI Proxy AdvancedにはAIライセンスが必要 | 自社運用のGateway、またはKonnect（構成による） | 再試行、タイムアウト、ターゲットの切り替え（AIライセンスが必要） | すでにKongを使っていて、AIの呼び出しも同じ場所で管理したいチーム |
| Cloudflare AI Gateway | ホスト型サービス。基本の分析、キャッシュ、レート制限は無料 | Cloudflareが運用 | 再試行を設定できる。プロバイダーやモデルの切り替えは、使うエンドポイントや経路による | アプリケーションの基盤にCloudflareを使っているチーム |
| Bifrost | コアはApache-2.0。Enterprise機能は別に提供 | 自社運用のゲートウェイ。企業向けの導入形態もある | プロバイダーごとに設定する再試行、決めた順でのフォールバック、負荷分散 | 複数のプロバイダーにつなぐゲートウェイを自社で運用したいチーム |

導入形態とルーティングの参照資料：[ZenMux](https://zenmux.ai/docs/guide/quickstart.html)、[LiteLLM](https://docs.litellm.ai/docs/routing)、[Prisma AIRS](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs)、[Kong](https://developer.konghq.com/plugins/ai-proxy-advanced/)、[Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/)。

### ZenMux：プロキシを運用せずに、いろいろなモデルを使いたいチーム向け

ZenMuxはゲートウェイの運用だけでなく、モデルの提供まで受け持ちます。そのため、プロキシ、データベース、プロバイダーごとの契約が、まとめてチームの手を離れます。一つのキーで[200以上のモデル](https://zenmux.ai/models)を呼び出せ、いずれも公式プロバイダーか、正規の認可を受けたクラウドパートナーから提供されています。OpenAI、Anthropic、Google Vertex AIの形式に対応しているので、既存のアプリケーションも、たいていはベースURL、キー、モデル名を変えるだけでつながります。本番ではPay As You Goを使います。毎分リクエスト数や同時実行数にプラットフォームの上限はなく、予算とレート制限はキーごとに設定できます。

障害時の切り替えは、最初から組み込まれています。主要モデルの多くは2～3社が提供していて、ZenMuxは[各社の稼働状態をリアルタイムで確認](https://zenmux.ai/docs/guide/advanced/provider-routing.html)し、標準では最初のトークンが最も速く返るプロバイダーを選びます。たとえばGPT-6.2 SolはOpenAIとAzureから同じ価格で提供されているため、OpenAIに問題が起きても、Azureが同じモデルで答えられます。最後の備えとして別のモデルも用意したい場合は、コンソールで[代替モデル](https://zenmux.ai/docs/guide/advanced/fallback.html)を一度設定するか、リクエストごとにprovider.fallbackで指定します。代替モデルも失敗したときはエラーが返るので、アプリケーション側で処理できます。

Data Servicesを有効にすると、ZenMuxが毎日呼び出しを確認し、上流の障害、大きな遅延、品質の低い回答の影響を受けたリクエストに[補償クレジット](https://zenmux.ai/docs/guide/observability/insurance.html)を付けます。[公式サイト](https://zenmux.ai/)に掲載されている顧客の一社、MetaGPTは、安定していて応答が速く、コスト面でも優れているため、障害の調査ではなくエージェントの開発に集中できると述べています。自社運用のプロキシから移る一番の理由もここにあります。開発者の手元に残るのは、入力のチェック、制限時間の設定、出力の検証といった、製品そのものに関わる仕事です。

### LiteLLM：自社で運用し、細かく制御したいチーム向け

LiteLLMのコアはMITライセンスのオープンソースで、さまざまなプロバイダーにつなぐためのアダプターと、ルーティングを制御できるプロキシが含まれています。ただし、litellm/enterpriseディレクトリは別のライセンスです。企業向けの認証、組織管理、サポートが必要なら、どのエディションや契約に含まれるのかを確認してください。

LiteLLMのRouterは、まず指定したモデルグループの中で再試行し、その後、設定してあれば代替グループに切り替えます。num_retries、retry_policy、fallbacks、max_fallbacksは、それぞれこの流れの別の部分を決める設定です。自社で運用する場合、処理能力の確保、更新、依存関係の管理、安定稼働は自分たちの仕事になります。複数のサーバーで動かすなら、状態の共有やログのためのインフラも必要になることがあります。

### Portkey：導入形態を選び、利用ルールをまとめて管理したいチーム向け

Portkeyは現在Palo Alto Networksの傘下にあり、ドキュメントではPrisma AIRS AI Gatewayという名前になっています。ゲートウェイのリポジトリはMITライセンスで公開されていて、自社で動かすこともできます。ホスト型のプラットフォームと企業向けのハイブリッド構成は商用で、条件も使える機能もそれぞれ異なります。ハイブリッド構成を選ぶなら、コントロールプレーンとデータプレーンがそれぞれどこで動くのか、どの部分を自分たちで保守するのかを確認しておきましょう。

現行の[Prisma AIRSのルーティング資料](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-configs)によると、重み付きルーティングと代替ターゲットを使え、再試行は最大3回まで設定できます。公開されているJSONの例では、どのエラーコードで再試行するかを`onStatusCodes`で指定しています。プロバイダーが429や503を返したときに使う代替モデルは、Model Provisioningで別に指定します。先に導入形態を決め、そのエディションで必要なアクセス管理や監視の機能が使えるかを確認するとよいでしょう。

### Kong：すでにKongでAPIを管理しているチーム向け

Kongのゲートウェイは、コアがApache-2.0のオープンソースです。一方、AI Proxy Advancedプラグインを使うには、AI Gateway Enterpriseとそのライセンスが必要です。ここで説明するのは、Kong Gateway 3.8以降でこのプラグインを使う場合の動作です。新しいAI Gateway 2.0のポリシーは設定方法が異なります。

AI Proxy Advancedでは、複数のターゲットを登録し、負荷分散、再試行、タイムアウトをconfig.balancerでまとめて設定できます。HTTP 429のときにも切り替えたい、POSTリクエストも再送したいという場合は、フェイルオーバーの条件に追加してください。形式の異なるターゲットへのフォールバックは、3.10以降で使えます。すでにKongでほかのAPIを管理していて、ポリシーや導入の仕組みが整っているチームなら、有力な候補になります。

### Cloudflare AI Gateway：基本機能を無料で使いたいチーム向け

Cloudflare AI Gatewayでは、基本的な分析、キャッシュ、レート制限を追加料金なしで使えます。モデルの利用料と、ほかに使うプラットフォームサービスの料金は別にかかります。ログの扱いは、アカウントの保存方式によって異なります。2026年9月24日以降に初めてゲートウェイを作成したアカウントでは、Workers Logsの料金と保管期間になります。

再試行は最大5回まで設定でき、待ち時間とバックオフの方式も選べます。Dynamic routesを使えば、最初のモデルが再試行しても失敗したときやタイムアウトしたときに、代替モデルへリクエストを送れます。以前からあるUniversal Endpointは、Cloudflareのドキュメントで非推奨になっています。ゲートウェイの運用はCloudflareに任せられます。どのモデルを使うか、自分の認証情報を使うか統合請求にするか、ルーティングや利用上限をどうするかは、チームで決めます。

### Bifrost：オープンソースのゲートウェイをプロバイダーごとに設定したいチーム向け

BifrostはコアがApache-2.0のオープンソースで、自社で動かして複数のモデルにつなぎ、負荷分散、再試行、フォールバックを使えます。適応型ルーティングなど、一部の機能はEnterprise版だけのものです。コミュニティ版とEnterprise版を比べるときは、使う予定のリリースにどの機能が入っているかを確認してください。

再試行は、network_configでプロバイダーごとに設定します。max_retriesの標準値は0なので、再試行したい場合は回数を指定し、必要に応じてバックオフも設定します。メインのプロバイダーで失敗すると、設定しておいた代替プロバイダーを順番に試します。再試行の回数は、プロバイダーごとに別々に数えます。自社で運用すれば、インフラもプロバイダーのアカウントも自分たちで管理できますが、更新、拡張、障害対応も自分たちで行うことになります。

### どれを選ぶか：運用担当と障害時の動作で決める

まず、リクエストをどこで処理してよいか、どのモデルが必要か、ゲートウェイを誰が運用するかの3点を決めます。運用を任せ、モデルごとにプロバイダーと契約する手間も省きたいならホスト型のZenMux、自分たちで運用してルーティングを制御したいならLiteLLMかBifrostが合います。Portkeyはホスト型とハイブリッド型から選べます。すでにKongでAPIを管理しているならKong、アプリケーションをCloudflareで動かしているならCloudflareが使いやすいでしょう。

次に、リクエストが失敗したときの動きを比べます。同じモデルで再試行するのか、同じモデルの別プロバイダーに切り替えるのか、別のモデルに切り替えるのかを確認してください。実際に使うものに近い入力でテストし、ツールや構造化出力を使うなら、それも含めて試します。制限時間をそろえて、完了までの時間と、再試行も含めたリクエスト全体の費用を比べましょう。公開されているスループットの数字は候補を絞るときの参考になりますが、実際の性能は自分たちの構成と負荷で確かめる必要があります。

プロキシの運用をやめても、複数のモデルとプロバイダーの切り替えは使い続けたいなら、LiteLLMの代替にはZenMuxが最適です。サーバーと更新はサービス側に任せられ、主要モデルの多くには、すでに2社目のプロバイダーが用意されています。ベースURL、キー、モデル名を変えて、まず一つのアプリケーションから移せます。自社運用が条件なら、実際に起きる障害を想定して、LiteLLMとBifrostの動作を比べてみてください。導入形態ごとの詳しい説明は、[LiteLLM代替サービスのガイド](https://zenmux.ai/blog/best-litellm-alternatives-in-2026-managed-and-self-hosted-options)にもあります。
