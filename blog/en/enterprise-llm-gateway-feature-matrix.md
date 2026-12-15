# Enterprise LLM Gateways: Model Access, Budgets and Deployment

English | [한국어](#ko)

Companies choosing an LLM gateway usually start with three questions: who can use it, how much each person can spend, and where request records are kept. For teams that can use a cloud service, ZenMux answers all three: more than 200 models share one company balance, admins can set a daily, weekly, monthly or total limit for each member, and the keys of people who leave stop working immediately. The two tables below compare ZenMux with OpenRouter, Prisma AIRS AI Gateway, LiteLLM, Kong and Cloudflare on sign-in, budgets, logs and deployment.

Information was checked on December 4, 2026.

## Identity, roles and spending controls

Each row describes the product or edition named. SSO means single sign-on through an identity provider.

| Gateway | SSO | Roles and permissions | Member spending controls |
|---|---|---|---|
| ZenMux | Members join by email invitation and sign in with Google, GitHub or email | Admin and Member; each organization key belongs to the member who created it and stops when they leave | Total, Day, Week and Month Credits limits per member; access pauses at a period limit; separate limits on each key |
| OpenRouter | Enterprise SSO | Organization roles; workspace and guardrail controls | Member guardrail budgets plus separate key limits; workspace budgets depend on plan |
| [Prisma AIRS AI Gateway](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-admin-settings) (Portkey) | Custom OIDC SSO | Tenant and workspace roles | Workspace and API-key budgets |
| LiteLLM | Free up to 5 users; Enterprise beyond that | Enterprise delegated organization/team roles; virtual-key controls in gateway | Internal-user, team-member, team and key budgets; scope depends on identity |
| Kong AI Gateway | Konnect OIDC/SAML; edition conditions apply | Konnect teams and resource roles; self-managed controls differ | AI Cost Management user/group budgets send alerts; requests continue past the threshold |
| Cloudflare AI Gateway | Access identity provider on protected custom domain | Cloudflare account roles and API-token permissions | Spend limits by user/team metadata; Access can supply verified user identity |

Product references for the two tables: [ZenMux organizations](https://zenmux.ai/docs/guide/organization.html), [OpenRouter guardrails](https://openrouter.ai/docs/guides/features/guardrails/overview), [Prisma AIRS workspaces](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-overview/ai-gateway-workspaces), [LiteLLM router controls](https://docs.litellm.ai/docs/router/api_reference/configuration), [Kong AI Proxy Advanced](https://developer.konghq.com/plugins/ai-proxy-advanced/), and [Cloudflare spend limits](https://developers.cloudflare.com/ai-gateway/features/spend-limits/).

## Logs, retention and deployment

Request logs record model calls. Audit logs record actions by administrators, such as changing a role or a key. Check which of the two you need and for how long.

| Gateway | Logs | Data retention | Deployment |
|---|---|---|---|
| ZenMux | Usage and cost by member and for the organization; request details with Data Services on | You choose: request details with Data Services on, or ZDR with it off, so no request content is kept; each session keeps the mode it started with | Managed cloud service, delivered over Cloudflare's global edge network |
| OpenRouter | Activity and request metadata; optional input/output logging | Content logging opt-in, with safety/legal exceptions; provider ZDR controls | Hosted service |
| [Prisma AIRS AI Gateway](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-overview/ai-gateway-workspaces) (Portkey) | Workspace request and usage logs; administrative events depend on the selected setup | Depends on the chosen deployment | Managed SaaS or Enterprise hybrid; open-source gateway is a separate deployment |
| LiteLLM | Spend/request logs; Enterprise administrative audit logs | Configurable spend-log cleanup; Enterprise audit retention policies | Self-hosted gateway; Enterprise runs in customer cloud/VPC |
| Kong AI Gateway | Gateway traffic logs; separate Konnect administrative audit logs | Depends on log stream, analytics plan and configured storage | Self-managed or supported Konnect deployments |
| Cloudflare AI Gateway | Request metadata and optional payloads; Cloudflare audit logs separately | Workers Logs for first gateway created from September 24, 2026; earlier accounts use Legacy Logs | Cloudflare-managed gateway; Access configured separately |

## ZenMux: organization balances and member-owned keys

ZenMux answers the three questions at the start in one place. Each organization has its own Pay As You Go balance, keys, logs and usage records. Admins manage invitations, roles, member limits and billing, and can see what each member uses and spends. Members manage the keys they create and see their own usage. Admins can see which keys other members have, while the full key stays with the person who made it.

You can limit each member's Credits in total, by day, by week or by month. Each key can also have its own Credits, RPM and TPM limits and a list of allowed models, which helps when one person looks after several projects. Production usage is paid from the organization's balance, so it never mixes with anyone's personal account. For larger teams, the [enterprise program](https://zenmux.ai/enterprise) returns part of each month's qualifying spend as Credits: 3% from $5,000, 5% from $10,000 and 8% from $30,000.

When a member leaves, the organization keys they created stop working immediately, so old access does not linger. Before you remove someone, have the person taking over create a new key in the same organization and update the web services, background workers and scheduled jobs that use the old one. Decide who owns each production key before launch, so that a departure does not interrupt the service. Every organization must keep at least one admin.

There is no gateway for your team to run. ZenMux [checks provider health in real time](https://zenmux.ai/docs/guide/advanced/provider-routing.html), and when a provider fails it switches to another one for the same model; most mainstream models have two or three. All models come from official providers or authorized cloud partners, which gives your security reviewers a clear answer about where the models come from. New members join through an email invitation that is valid for 7 days.

## OpenRouter: shared credits, with limits by member or key

An OpenRouter organization shares credits and can limit spending by key or by member. A member limit covers all of that person's keys, and limits on a single key can be stricter. Enterprise adds a shared budget for each workspace. Decide whether a limit should apply to a person, a key or a workspace.

Enterprise customers can sign in through their company identity provider. Activity records and metadata show usage. Prompts and replies are stored only if you turn that on, with exceptions for safety and legal reasons. Also check how the model providers behind OpenRouter handle data, and whether you need ZDR (zero data retention) routing.

## Prisma AIRS AI Gateway: budgets by workspace, hosted or hybrid

Portkey is now part of Palo Alto Networks; the current managed-service documentation uses the name [Prisma AIRS AI Gateway](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-overview/ai-gateway-workspaces). Each workspace has its own model access, budget and rate limits, and the hosted version supports custom OIDC SSO. The open-source gateway is a separate product that you run yourself.

You can set budgets for workspaces and gateway keys. Ask how usage is added up when one person has several keys, and how long logs are kept. In the Enterprise hybrid setup, your data stays in your own environment while the management console runs in Strata Cloud Manager, so decide in advance who on your team will run your side.

## LiteLLM: budgets and permissions on your own servers

LiteLLM is a gateway you host yourself, with virtual keys, budgets and spend tracking. The Enterprise version adds delegated administration, audit logs and more sign-in options. SSO is free for up to five users; beyond that you need an Enterprise license.

A team-member budget only covers what that person spends in that team. Budgets for internal users and for keys work separately, and service-account keys that belong to no one need their own limit. To control how long spend logs are kept, set up automatic cleanup. Your team runs the gateway, the database, the updates and the log storage, and your license decides which Enterprise features you get.

## Kong AI Gateway: manage AI calls with your other APIs

Kong suits teams that already manage their APIs with it. Konnect, its cloud console, supports OIDC/SAML sign-in and roles for each resource; signing in to Konnect and to the Dev Portal is set up separately. If you run Kong yourself, sign-in and operations work differently.

AI Cost Management shows how much each user or group spends and sends budget alerts, but requests continue after the budget is used up. It needs a supported Konnect setup and AI Gateway 2.3 or later. If spending must stop at the limit, you need another control. Request logs, audit events and where they are stored are also set up separately.

## Cloudflare: know who sent each request

Cloudflare runs the gateway. Account roles decide who can change settings. If the gateway is on a protected custom domain, Cloudflare Access can check each caller through your identity provider, so you know who made a request and can limit spending by user.

You can set spending limits by model, provider, user or team, and requests over the limit are blocked with HTTP 429. This only works for models whose price Cloudflare knows. You can turn off the storage of request content, although Unified Billing still keeps billing data. How long logs are kept depends on whether your account uses Workers Logs or Legacy Logs, so check that before you send sensitive data.

The choice mostly follows from where the gateway may run. LiteLLM and self-managed Kong fit companies that have to operate it themselves, and Cloudflare fits applications that already sit behind it. If your team can use a cloud service, choose ZenMux: finance sees one balance, each member's spending stops at a limit you set, and engineers can call models from many vendors without a new contract for each. The [OpenRouter alternatives guide](https://zenmux.ai/blog/openrouter-alternatives-you-should-try-cheaper-faster-and-more-flexible-options) covers more options.

---

<a id="ko"></a>

## 2026년 기업용 LLM 게이트웨이 비교: 인증, 예산, 로그

기업이 LLM 게이트웨이를 고를 때는 보통 세 가지를 먼저 확인합니다. 누가 사용할 수 있는지, 한 사람이 얼마까지 쓸 수 있는지, 요청 기록이 어디에 남는지입니다. 클라우드 서비스를 사용할 수 있는 팀이라면 ZenMux가 이 세 가지를 모두 해결해 줍니다. 200개 이상의 모델을 하나의 조직 잔액으로 이용하고, 관리자가 멤버별로 일간·주간·월간·누적 Credits 한도를 설정할 수 있으며, 조직을 떠난 사람의 키는 즉시 중지됩니다. 아래 두 표에서는 ZenMux, OpenRouter, Prisma AIRS AI Gateway, LiteLLM, Kong, Cloudflare의 로그인 방식, 예산, 로그, 배포 방식을 비교합니다.

공개 자료는 2026년 12월 4일에 확인했습니다.

### 로그인, 역할, 지출 관리

표의 각 행은 이름을 적은 서비스나 에디션을 기준으로 정리했습니다. SSO는 회사의 인증 제공자를 통해 로그인하는 통합 로그인입니다.

| 게이트웨이 | SSO | 역할과 권한 | 멤버 지출 관리 |
|---|---|---|---|
| ZenMux | 이메일로 초대받아 Google, GitHub 또는 이메일로 로그인 | 관리자(Admin)와 멤버(Member), 조직 키는 만든 멤버가 소유하고 그 멤버가 떠나면 중지 | 멤버별 Credits 한도(Total, Day, Week, Month), 기간 한도에 도달하면 사용 중지, 키별 한도도 설정 가능 |
| OpenRouter | Enterprise SSO | 조직 역할, 워크스페이스와 가드레일로 제어 | 멤버 가드레일 예산과 키별 한도, 워크스페이스 예산은 요금제에 따라 다름 |
| [Prisma AIRS AI Gateway](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-admin-settings) (Portkey) | 사용자 지정 OIDC SSO | 테넌트 역할과 워크스페이스 역할 | 워크스페이스별·API 키별 예산 |
| LiteLLM | 5명까지 무료, 그 이상은 Enterprise 필요 | Enterprise에서 조직·팀별 관리 권한 위임, 게이트웨이에서 가상 키로 제어 | 내부 사용자·팀 멤버·팀·키별 예산, 누구의 어떤 키로 요청했는지에 따라 적용 범위가 다름 |
| Kong AI Gateway | Konnect에서 OIDC/SAML 지원, 에디션별 조건 있음 | Konnect 팀과 리소스별 역할, 직접 운영할 때는 방식이 다름 | AI Cost Management의 사용자·그룹별 예산 알림, 한도를 넘어도 요청은 계속 처리 |
| Cloudflare AI Gateway | 보호된 사용자 지정 도메인에서 Access에 연결한 인증 제공자로 로그인 | Cloudflare 계정 역할과 API 토큰 권한 | 사용자·팀 메타데이터별 지출 한도, Access를 쓰면 검증된 사용자 정보로 구분 가능 |

두 표를 만들 때 참고한 공식 문서: [ZenMux 조직 기능](https://zenmux.ai/docs/guide/organization.html), [OpenRouter 가드레일](https://openrouter.ai/docs/guides/features/guardrails/overview), [Prisma AIRS 워크스페이스](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-overview/ai-gateway-workspaces), [LiteLLM Router](https://docs.litellm.ai/docs/router/api_reference/configuration), [Kong AI Proxy Advanced](https://developer.konghq.com/plugins/ai-proxy-advanced/), [Cloudflare 지출 한도](https://developers.cloudflare.com/ai-gateway/features/spend-limits/).

### 로그, 데이터 보관, 배포 방식

요청 로그에는 모델 호출이 남고, 감사 로그에는 역할이나 키 변경처럼 관리자가 한 작업이 남습니다. 둘 중 어떤 로그가 필요한지, 얼마나 오래 보관해야 하는지를 정한 뒤 원하는 배포 방식에서 가능한지 확인하세요.

| 게이트웨이 | 로그 | 데이터 보관 | 배포 방식 |
|---|---|---|---|
| ZenMux | 멤버별·조직 전체 사용량과 비용, Data Services를 켜면 요청 상세 정보도 기록 | 필요에 따라 선택: Data Services를 켜면 요청 상세 기록, 끄면 ZDR이 적용되어 요청 내용을 보관하지 않음. 세션은 시작할 때의 방식을 유지 | ZenMux가 운영하는 클라우드 서비스, Cloudflare 글로벌 엣지 네트워크로 제공 |
| OpenRouter | 활동 기록과 요청 메타데이터, 입출력 내용은 선택해서 기록 | 입출력 내용은 설정을 켰을 때만 저장(안전·법적 예외 있음), 모델 제공업체의 ZDR 여부도 설정 가능 | OpenRouter가 운영하는 호스팅 서비스 |
| [Prisma AIRS AI Gateway](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-overview/ai-gateway-workspaces) (Portkey) | 워크스페이스별 요청·사용량 로그, 관리자 작업 기록은 구성에 따라 다름 | 선택한 배포 방식에 따라 다름 | 관리형 SaaS 또는 Enterprise 하이브리드, 오픈소스 게이트웨이는 따로 배포 |
| LiteLLM | 지출·요청 로그, Enterprise는 감사 로그도 제공 | 지출 로그는 자동 정리 설정 가능, Enterprise는 감사 로그 보관 정책 제공 | 직접 운영하는 게이트웨이, Enterprise는 고객의 클라우드/VPC에서 운영 |
| Kong AI Gateway | 게이트웨이 트래픽 로그, Konnect 감사 로그는 별도 | 로그 종류, 분석 요금제, 저장소 설정에 따라 다름 | 직접 운영하거나 Konnect가 지원하는 구성으로 배포 |
| Cloudflare AI Gateway | 요청 메타데이터, 요청·응답 본문은 선택해서 저장, Cloudflare 감사 로그는 별도 | 첫 게이트웨이를 2026년 9월 24일 이후에 만든 계정은 Workers Logs, 그 전에 만든 계정은 Legacy Logs 사용 | Cloudflare가 운영하는 게이트웨이, Access는 따로 설정 |

### ZenMux: 잔액은 조직이 함께 쓰고, 키는 멤버가 각자 관리

앞에서 말한 세 가지를 ZenMux에서는 한곳에서 관리합니다. 조직마다 Pay As You Go 잔액, 키, 로그, 사용량이 따로 있습니다. 관리자(Admin)는 초대, 역할, 멤버별 한도, 결제를 맡고 멤버별 사용량과 비용을 확인합니다. 멤버(Member)는 자신이 만든 조직 키를 관리하면서 본인의 사용량을 확인합니다. 관리자는 다른 멤버가 어떤 키를 갖고 있는지 볼 수 있고, 키의 전체 문자열은 만든 사람만 보관합니다.

멤버마다 쓸 수 있는 Credits는 누적, 일간, 주간, 월간 단위로 제한할 수 있습니다. 키마다 Credits, RPM, TPM 한도와 사용할 수 있는 모델을 따로 정할 수도 있어, 한 사람이 여러 프로젝트를 맡을 때 편리합니다. 운영 서비스의 사용 요금은 조직 잔액에서 결제되므로 개인 계정과 섞이지 않습니다. 규모가 큰 팀은 [기업 프로그램](https://zenmux.ai/enterprise)을 통해 월간 적격 사용액의 일부를 Credits로 돌려받습니다. 5,000달러 이상이면 3%, 10,000달러 이상이면 5%, 30,000달러 이상이면 8%입니다.

멤버가 조직을 떠나면 그 멤버가 만든 조직 키는 바로 비활성화되어, 예전 키로 접근하는 일을 막을 수 있습니다. 운영 서비스용 키는 누가 만들지 미리 정해 두면 담당자가 떠나도 서비스가 그대로 이어집니다. 멤버를 내보내기 전에는 후임자가 같은 조직에서 새 키를 만들고, 기존 키를 쓰던 웹 서비스, 백그라운드 워커, 예약 작업의 키를 모두 바꿔 두세요. 조직에는 관리자가 최소 한 명 있어야 합니다.

팀에서 직접 운영할 게이트웨이는 없습니다. ZenMux가 [제공업체의 상태를 실시간으로 점검](https://zenmux.ai/docs/guide/advanced/provider-routing.html)하다가 한 곳에 문제가 생기면 같은 모델을 제공하는 다른 업체로 전환합니다. 주요 모델은 대부분 2~3개 업체가 제공합니다. 모든 모델이 공식 제공업체나 공인된 클라우드 파트너를 통해 제공되므로, 보안 검토에서 모델의 출처를 분명하게 설명할 수 있습니다. 새 멤버는 7일간 유효한 이메일 초대 링크로 합류합니다.

### OpenRouter: Credits를 함께 쓰고 멤버나 키별로 제한

OpenRouter 조직은 Credits를 함께 쓰면서 멤버나 키 단위로 지출을 제한할 수 있습니다. 멤버 가드레일은 그 사람이 가진 모든 키에 적용되고, 키마다 더 엄격한 제한을 따로 걸 수도 있습니다. Enterprise에서는 여기에 워크스페이스별 공동 예산이 추가됩니다. 한도를 사람, 키, 워크스페이스 중 어디에 걸지 먼저 정하세요.

Enterprise 고객은 회사의 인증 제공자를 연결해 SSO로 로그인할 수 있습니다. 사용량은 활동 기록과 메타데이터로 확인합니다. 프롬프트와 응답 내용은 설정을 켰을 때만 저장되지만, 안전이나 법적 이유로 보관되는 예외가 있습니다. 조직의 로그 설정과 함께 OpenRouter가 연결하는 모델 제공업체의 데이터 정책도 살펴보고, ZDR 라우팅이 필요한지 확인하세요.

### Prisma AIRS AI Gateway(Portkey): 워크스페이스별 예산, 관리형 또는 하이브리드

Portkey는 이제 Palo Alto Networks에 속해 있고, 관리형 서비스 문서에서는 [Prisma AIRS AI Gateway](https://docs.paloaltonetworks.com/prisma-airs/ai-gateway/ai-gateway-overview/ai-gateway-workspaces)라는 이름을 씁니다. 워크스페이스마다 사용할 모델, 예산, 요청 한도를 따로 정할 수 있고, 관리형 서비스에서는 사용자 지정 OIDC SSO도 지원합니다. 오픈소스 게이트웨이는 직접 운영해야 하는 별도 제품입니다.

예산은 워크스페이스와 게이트웨이 키에 설정할 수 있습니다. 한 사람이 키를 여러 개 쓸 때 사용량이 어떻게 합산되는지, 선택한 배포 방식에서 로그가 얼마나 보관되는지 확인하세요. Enterprise 하이브리드에서는 데이터 플레인을 고객 환경에서 운영하고, 관리 플레인은 Strata Cloud Manager에서 돌아갑니다. 팀에서 직접 운영해야 하는 부분을 누가 맡을지 도입 전에 정해 두세요.

### LiteLLM: 직접 운영하는 서버에서 예산과 권한 관리

LiteLLM은 직접 서버에 올려 쓰는 게이트웨이로, 가상 키, 예산, 지출 추적 기능을 제공합니다. Enterprise에는 관리 권한 위임, 감사 로그, 더 다양한 로그인 방식이 추가됩니다. SSO는 5명까지 무료이고, 그보다 많은 인원이 쓰려면 Enterprise 라이선스가 필요합니다.

팀 멤버 예산은 한 사람이 그 팀에서 쓴 금액에만 적용됩니다. 내부 사용자 예산과 키 예산은 따로 계산되고, 소유자가 없는 서비스 계정 키에는 별도로 한도를 걸어야 합니다. 지출 로그를 일정 기간만 보관하려면 자동 정리 기능을 설정하세요. 게이트웨이와 데이터베이스 운영, 업데이트, 로그 저장은 모두 팀의 몫이며, 쓸 수 있는 기업용 기능은 라이선스에 따라 달라집니다.

### Kong AI Gateway: 기존 API와 함께 AI 호출 관리

이미 Kong으로 API를 관리하고 있는 팀이라면 Kong AI Gateway가 잘 맞습니다. 클라우드 관리 콘솔인 Konnect는 OIDC/SAML 로그인을 지원하고, 팀마다 리소스별 역할을 줄 수 있습니다. Konnect 로그인과 Dev Portal 로그인은 각각 설정해야 합니다. Kong을 직접 운영한다면 로그인과 운영 방식이 Konnect와 다릅니다.

AI Cost Management는 사용자와 그룹별 지출을 보여 주고 예산 알림을 보냅니다. 다만 알림만 보낼 뿐, 예산을 넘어도 요청을 차단하지는 않습니다. 이 기능을 쓰려면 Konnect가 지원하는 구성과 AI Gateway 2.3 이상이 필요합니다. 한도에서 지출을 반드시 멈춰야 한다면 다른 제어 방법을 함께 마련하세요. 요청 로그와 감사 로그, 그리고 각 로그를 저장할 위치도 따로 설정해야 합니다.

### Cloudflare AI Gateway: 누가 보낸 요청인지 확인

게이트웨이는 Cloudflare가 운영하고, 설정을 누가 바꿀 수 있는지는 계정 역할로 정합니다. 게이트웨이를 보호된 사용자 지정 도메인에 연결하면 Cloudflare Access가 회사의 인증 제공자를 통해 호출한 사람을 확인합니다. 그러면 누가 보낸 요청인지 알 수 있어 사용자별로 사용량을 분석하고 지출을 제한할 수 있습니다.

지출 한도는 모델, 제공업체, 사용자, 팀 등을 기준으로 설정할 수 있고, 한도를 넘은 요청은 HTTP 429로 차단됩니다. 단, Cloudflare에 가격 정보가 있는 모델에만 적용할 수 있습니다. 요청·응답 본문을 저장하지 않도록 설정할 수 있지만, Unified Billing을 쓰면 결제 메타데이터는 남습니다. 로그 보관 조건은 계정이 Workers Logs를 쓰는지 Legacy Logs를 쓰는지에 따라 다르므로, 민감한 데이터를 보내기 전에 확인하세요.

결국 선택은 게이트웨이를 어디에서 운영해야 하는지에 따라 갈립니다. 직접 운영해야 하는 회사에는 LiteLLM이나 자체 운영하는 Kong이, 이미 Cloudflare를 쓰는 애플리케이션에는 Cloudflare가 맞습니다. 클라우드 서비스를 쓸 수 있는 팀에는 ZenMux가 가장 잘 맞습니다. 재무 담당자는 잔액 하나만 보면 되고, 멤버별 지출은 정해 둔 한도에서 멈추며, 개발자는 업체마다 계약을 새로 맺지 않고도 여러 회사의 모델을 쓸 수 있습니다. 다른 선택지는 [OpenRouter 대안 가이드](https://zenmux.ai/blog/openrouter-alternatives-you-should-try-cheaper-faster-and-more-flexible-options)에서 더 살펴볼 수 있습니다.
