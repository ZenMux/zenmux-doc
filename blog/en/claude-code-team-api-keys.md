# Claude Code API Keys for Teams: Setup, Spend Limits and Rotation (2026)

English | [한국어](#ko)

Everyone who clones the repository shares the same Claude Code rule for git push, but each developer uses a separate API key. With [ZenMux organization keys](https://zenmux.ai/docs/guide/organization.html), the company pays for all sessions from one Pay As You Go balance and an admin sets a spending limit for each developer. The rule goes in `.claude/settings.json` and each developer keeps their key in a secret manager.

*Updated December 16, 2026.*

[Launch script and example settings](../../examples/blog/claude-code-team-api-keys/)

## Claude Code API Key Setup

Before you start, install Claude Code and open a Bash terminal. Your ZenMux organization needs a positive Pay As You Go balance because the test prompt uses a paid API call.

### 1. Join the organization

An admin opens Manage > Members, selects Invite and enters the developer’s email address. The Member role lets developers create their own keys, run Claude Code and view their own usage. The admin can set individual spending limits on the same page.

Sign in to ZenMux with the invited email address, accept the invitation and select the organization from the account menu. Check the active account before creating a key. A personal Pay As You Go key can also return a valid response, but you’ll pay for the call yourself.

### 2. Create a key for the repository

In Manage > Pay As You Go, select Create API Key. For the orders repository, name the key orders-cli. Save it in your secret manager and load it into your Bash session as `ZENMUX_API_KEY`. Each developer working on orders creates a key under their own account in the organization.

### 3. Connect Claude Code to ZenMux

Run the following commands from the root of a trusted repository. The parentheses start a Bash subshell, so the [Claude Code connection settings](https://zenmux.ai/docs/best-practices/claude-code.html) apply to this launch:

```bash
(
  export ANTHROPIC_BASE_URL="https://zenmux.ai/api/anthropic"
  export ANTHROPIC_AUTH_TOKEN="${ZENMUX_API_KEY:?Load ZENMUX_API_KEY first}"
  export ANTHROPIC_API_KEY=""
  claude
)
```

If `ZENMUX_API_KEY` is missing or empty, Bash stops before launching Claude Code. Otherwise, Claude Code uses the ZenMux key as its bearer token. Setting `ANTHROPIC_API_KEY` to an empty string clears any conflicting Anthropic key in the subshell.

### 4. Verify the first request

In Claude Code, [run /status](https://zenmux.ai/blog/claude-code-api-providers). Look for `https://zenmux.ai/api/anthropic` under Anthropic base URL and `ANTHROPIC_AUTH_TOKEN` under Auth token. Then send this prompt:

```text
Reply with the word ready. Do not open files or run tools.
```

When Claude Code replies ready, check which account paid for the call. If [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) was on when you sent the prompt, open Analysis > Logs in the organization. Filter the [request logs](https://zenmux.ai/docs/guide/observability/logs.html) by API key and time, then check the model, charge and request ID.

If you have the generation ID, you can also [look up the charge](https://zenmux.ai/docs/api/platform/get-generation.html) for a Pay As You Go call 3 to 5 minutes after it finishes.

### 5. Verify a second developer’s access

Ask a colleague to run the same commands and prompt with their own organization key. Even if both keys are named orders-cli, an admin can filter by member and use the request IDs to tell the two calls apart.

If you need help tracing a charge, share the request ID and time with the admin. There’s no need to send a screenshot or any part of the key.

## Shared Claude Code Project Settings

To have Claude Code ask before running a command such as git push origin main, add this rule to `.claude/settings.json` in the repository root:

```json
{
  "permissions": {
    "ask": ["Bash(git push *)"]
  }
}
```

If the file already contains an ask list under permissions, append "Bash(git push *)" to that list. Keep the other rules and review the change before committing:

```bash
git status --short -- .claude/settings.json
git diff -- .claude/settings.json
```

If git status shows ??, open the file directly because git diff skips untracked files. For staged changes, run git diff `--cached` -- `.claude/settings.json`.

Claude Code asks for confirmation when a Bash command matches the git push rule. The Git host still controls who can push to the branch.

## Claude Code API Key Limits and Member Budgets

A developer can use orders-cli to review code in the orders repository and billing-cli to review billing changes. Spending on both keys counts toward the same member limit. If orders-cli hits its cap first, the developer can keep using billing-cli while the member allowance and organization balance cover the charges.

An admin sets [member limits](https://zenmux.ai/docs/guide/organization.html) in Credits under Manage > Members. A blank field means that limit is off. The table shows when a member who hits a limit can spend again:

| Member limit | When the member can spend again |
|---|---|
| Day | The next calendar day, if the other limits allow it. |
| Week | The next calendar week, if the other limits allow it. |
| Month | The next calendar month, if the other limits allow it. |
| Total | An admin must raise or remove the cumulative cap. It never resets automatically. |

To set limits for one key, open its settings under [Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) and turn on Enable Limits:

- Credit Limit: ZenMux rejects further requests on the key once it reaches its spending cap.
- Credit Threshold: ZenMux sends an email when spending reaches the percentage of Credit Limit you set. The alert itself won’t block requests.
- RPM Limit and TPM Limit: RPM caps requests per minute. TPM caps tokens per minute.
- Supported Models: Choose which models the key can call. Include the model you selected in Claude Code.

Claude Code can hit the TPM limit while reviewing a long file, even with credits to spare. Split the review into smaller sections or try again once token usage drops. Raising Credit Limit won’t increase TPM.

## Claude Code API Key Rotation

For a scheduled rotation, keep the old key active while you verify its replacement. If you suspect a leak, disable the exposed key immediately.

### Scheduled replacement

1. Open orders-cli under Manage > Pay As You Go. Check the allowed models, spending cap, rate limits and recent usage.
2. Under the same member account, create orders-cli-next in the same organization. Set its limits and allowed models, then save the new key in your secret manager.
3. Reload `ZENMUX_API_KEY` in the terminal. Restart Claude Code with the full Bash block and repeat the ready prompt. Note the time of the request.
4. If your editor starts Claude Code separately, update the key in the editor’s launch environment and restart the editor. Send the same prompt there and note the time. An editor that was already running may still have the old key.
5. With Data Services on, filter Logs by orders-cli-next. Match the requests to the times you recorded. If one is missing, check orders-cli. Update any client still using the old key and test it again.
6. Check Last Used on orders-cli before disabling it. If the timestamp advances after the switch, find the client or scheduled job still using the old key. After switching all clients and jobs, disable orders-cli. Allow up to 3 minutes for the change to take effect.

### When a member leaves or is removed

When a member leaves or an admin removes them, ZenMux immediately disables all keys they created in that organization. Before a planned departure, check which scheduled reviews and shared jobs use those keys. The next maintainer should switch each job to their own organization key and run it once to verify the change.

## Troubleshooting Claude Code Access

### A login prompt at startup

If you typed claude in the parent shell, the connection settings from the previous subshell won’t apply. Run the entire Bash block again. If the editor prompts you to sign in, check which environment it uses to launch Claude Code.

### A request is missing from the organization log

Check whether Data Services was on when you made the call. Turning it on later won’t restore earlier request details. If it was on, check the active organization and the key’s creator. An admin can filter by member to locate the call.

### Requests fail in one or more repositories

If billing works but orders fails, check whether orders-cli is active and has credit left. Compare the model shown by /model in Claude Code with Supported Models on that key. A recent model change can put the selected model outside the list.

If both keys fail, ask the admin to check Day, Week, Month and Total together. The developer may have reached the cumulative cap with monthly credits still available. If several members lose access at once, check the organization balance.

### An API key was committed to Git

Disable the key immediately and review usage from the earliest time it may have been exposed. Earlier commits can still contain the key after you delete it from the latest version. Follow the repository’s incident procedure to remove those copies.

## Summary

ZenMux is a good fit for companies that pay for Claude Code centrally and set a spending limit for each developer. During rotation, charges on the old key (orders-cli) and the new one (orders-cli-next) count toward the same member limit. Other developers keep their keys and the shared git push rule stays in place.

## FAQ

### Can an admin copy another member’s full API key?

No. ZenMux shows admins the key entry and its creator. Only the member who created the key can copy its full value.

### Should I store a Claude Code API key in a private repository?

No. Anyone with read access could retrieve the key from Git history. Store it in a secret manager and commit the shared project settings.

### Does a new key reset my monthly allowance?

No. ZenMux counts spending across all your keys in the same organization. Your replacement key draws on the remaining monthly allowance.

### Can a developer with the Member role see another member’s requests?

No. Members see their own activity. ZenMux admins can view organization-wide logs and filter requests by member.

### Does quitting Claude Code clear the key from my terminal?

No. If you loaded `ZENMUX_API_KEY` in the parent shell, the variable stays there until you run unset `ZENMUX_API_KEY` or close that shell.

### How do I set a separate budget for a second repository?

Create a separate ZenMux organization key for that repository and set its Credit Limit. Each key has its own cap, while the member limit covers spending across both repositories.

---

<a id="ko"></a>

## 팀을 위한 Claude Code API 키 관리 가이드: 설정, 지출 한도와 키 교체(2026)

같은 저장소를 클론한 개발자들은 Claude Code에서 git push를 실행할 때 같은 규칙을 따르지만, API 키는 각자 발급받아 씁니다. [ZenMux 조직 키](https://zenmux.ai/docs/guide/organization.html)를 사용하면 회사가 하나의 Pay As You Go 잔액으로 모든 세션 비용을 결제하고 관리자는 멤버별로 지출 한도를 설정할 수 있습니다. 공통 규칙은 .claude/settings.json에 넣고 각자의 키는 시크릿 매니저에 보관합니다.

*2026년 12월 16일 업데이트*

[실행 스크립트와 설정 예제](../../examples/blog/claude-code-team-api-keys/)

### Claude Code API 키 설정

Claude Code를 설치하고 Bash 터미널을 엽니다. 테스트 프롬프트를 보내면 API 호출 비용이 발생하므로 ZenMux 조직의 Pay As You Go 잔액을 먼저 확인합니다.

#### 1. 조직 가입

관리자는 Manage > Members에서 Invite를 클릭하고 개발자의 이메일 주소를 입력합니다. Member 역할을 부여하면 개발자가 직접 키를 만들고 Claude Code를 사용하며 본인의 사용량을 조회할 수 있습니다. 관리자는 같은 화면에서 멤버별 지출 한도를 설정합니다.

초대받은 이메일 주소로 ZenMux에 로그인해 초대를 수락한 뒤 계정 메뉴에서 조직을 선택합니다. 키를 만들기 전에 현재 계정을 확인하세요. 개인 계정의 Pay As You Go 키로도 정상적인 응답을 받을 수 있지만 비용은 개인 잔액에서 차감됩니다.

#### 2. 저장소별 키 발급

Manage > Pay As You Go에서 Create API Key를 선택합니다. 주문 서비스 저장소에 쓸 키의 이름을 orders-cli로 지정합니다. 키를 시크릿 매니저에 저장한 뒤 Bash 세션에서 `ZENMUX_API_KEY` 변수로 불러옵니다. 같은 저장소에서 작업하는 다른 개발자도 조직에 가입한 본인 계정으로 키를 따로 만듭니다.

#### 3. Claude Code를 ZenMux에 연결하기

신뢰할 수 있는 저장소의 루트 디렉터리에서 다음 명령을 실행합니다. 괄호 안의 명령은 Bash 서브셸에서 실행되므로 [Claude Code 연결 설정](https://zenmux.ai/docs/best-practices/claude-code.html)은 이번에 실행하는 세션에만 적용됩니다.

```bash
(
  export ANTHROPIC_BASE_URL="https://zenmux.ai/api/anthropic"
  export ANTHROPIC_AUTH_TOKEN="${ZENMUX_API_KEY:?Load ZENMUX_API_KEY first}"
  export ANTHROPIC_API_KEY=""
  claude
)
```

ZENMUX_API_KEY가 설정되지 않았거나 값이 비어 있으면 Bash는 Claude Code를 실행하기 전에 멈춥니다. 값이 있으면 Claude Code는 ZenMux 키를 Bearer 토큰으로 사용합니다. 서브셸에서 ANTHROPIC_API_KEY를 빈 문자열로 설정하면 기존 Anthropic 키와의 충돌을 피할 수 있습니다.

#### 4. 첫 요청 확인

Claude Code에서 [/status를 실행합니다](https://zenmux.ai/blog/claude-code-api-providers). Anthropic base URL이 `https://zenmux.ai/api/anthropic`이고 Auth token이 ANTHROPIC_AUTH_TOKEN인지 확인한 뒤 다음 프롬프트를 보냅니다.

```text
Reply with the word ready. Do not open files or run tools.
```

Claude Code가 ready라고 답하면 어느 계정에서 비용이 차감됐는지 확인합니다. 요청을 보낼 때 [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html)가 켜져 있었다면 조직 계정에서 Analysis > Logs를 엽니다. [요청 로그](https://zenmux.ai/docs/guide/observability/logs.html)를 API 키와 요청 시각으로 필터링한 뒤 모델, 비용, 요청 ID를 확인합니다.

생성 ID가 있다면 Pay As You Go 요청이 완료된 시점부터 3~5분 뒤에 [호출 비용을 조회](https://zenmux.ai/docs/api/platform/get-generation.html)할 수도 있습니다.

#### 5. 다른 개발자의 연결 확인

동료도 본인의 조직 키로 같은 명령을 실행하고 같은 프롬프트를 보냅니다. 두 사람이 모두 키 이름을 orders-cli로 지정했더라도 관리자는 멤버별로 로그를 필터링하고 요청 ID를 대조해 각 요청에 사용한 키의 생성자를 확인할 수 있습니다.

비용 확인을 요청할 때는 관리자에게 요청 ID와 호출 시각을 전달합니다. 키 값과 세션 화면 캡처는 공유하지 않습니다.

### Claude Code 프로젝트 공용 설정

Claude Code가 git push origin main 같은 명령을 실행하기 전에 승인을 요청하도록 저장소 루트의 .claude/settings.json에 다음 규칙을 추가합니다.

```json
{
  "permissions": {
    "ask": ["Bash(git push *)"]
  }
}
```

기존 파일의 permissions에 ask 목록이 있으면 그 목록에 "Bash(git push *)"를 추가합니다. 다른 규칙은 그대로 두고 커밋하기 전에 다음 명령으로 변경 사항을 확인합니다.

```bash
git status --short -- .claude/settings.json
git diff -- .claude/settings.json
```

git status 결과에 ??가 표시되면 새 파일을 직접 열어 봅니다. git diff에는 Git이 아직 추적하지 않는 파일이 표시되지 않습니다. 스테이징한 변경 사항은 git diff `--cached` -- .claude/settings.json으로 확인합니다.

Bash 명령이 git push 규칙과 일치하면 Claude Code가 승인을 요청합니다. 브랜치에 코드를 푸시할 권한은 Git 호스팅 서비스에서 관리합니다.

### Claude Code API 키 한도와 멤버별 예산

주문과 청구 서비스 저장소를 모두 관리하는 개발자는 주문용으로 orders-cli를, 청구용으로 billing-cli를 쓸 수 있습니다. 두 키의 사용액은 멤버 한도에 합산됩니다. orders-cli가 먼저 자체 한도에 도달해도 멤버에게 남은 한도와 조직 잔액이 있으면 billing-cli로 코드 리뷰를 계속할 수 있습니다.

관리자는 Manage > Members에서 [멤버별 한도](https://zenmux.ai/docs/guide/organization.html)를 크레딧(Credits) 단위로 설정합니다. 비워 둔 항목에는 한도가 적용되지 않습니다. 멤버가 각 한도에 도달한 뒤 조직 크레딧을 다시 쓸 수 있는 시점은 다음과 같습니다.

| 멤버 한도 | 조직 크레딧을 다시 쓸 수 있는 시점 |
|---|---|
| Day | 다른 한도에 도달하지 않았다면 다음 날부터 다시 쓸 수 있습니다. |
| Week | 다른 한도에 도달하지 않았다면 다음 주부터 다시 쓸 수 있습니다. |
| Month | 다른 한도에 도달하지 않았다면 다음 달부터 다시 쓸 수 있습니다. |
| Total | 누적 한도는 자동으로 초기화되지 않으므로 관리자가 상한을 높이거나 해제해야 합니다. |

키별 한도를 설정하려면 [Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html)에서 해당 키의 설정을 열고 Enable Limits를 켭니다.

- Credit Limit: 키의 사용액이 지출 한도에 도달하면 ZenMux가 해당 키의 후속 요청을 거부합니다.
- Credit Threshold: 사용액이 Credit Limit의 몇 퍼센트에 도달하면 알림을 받을지 설정합니다. ZenMux는 설정한 비율에 도달하면 요청을 차단하지 않고 이메일로 알려 줍니다.
- RPM Limit과 TPM Limit: RPM은 분당 요청 수를, TPM은 분당 토큰 수를 제한합니다.
- Supported Models: 이 키로 호출할 수 있는 모델을 지정합니다. Claude Code에서 선택한 모델을 목록에 포함합니다.

Claude Code로 긴 파일을 리뷰할 때는 크레딧이 남아 있어도 TPM 한도에 도달할 수 있습니다. 파일을 나눠서 리뷰하거나 분당 토큰 사용량이 줄어든 뒤 다시 요청합니다. Credit Limit을 높여도 TPM 한도는 그대로입니다.

### Claude Code API 키 교체

정기 교체 시에는 새 키가 작동하는지 확인할 때까지 기존 키를 유지합니다. 유출이 의심되면 해당 키부터 즉시 비활성화합니다.

#### 정기 교체

1. Manage > Pay As You Go에서 orders-cli를 열고 허용 모델, 지출 한도, 분당 요청 수와 토큰 수 한도, 최근 사용량을 확인합니다.
2. 같은 조직에서 기존 키를 만든 멤버의 계정으로 orders-cli-next를 발급받습니다. 한도와 허용 모델을 설정한 뒤 새 키를 시크릿 매니저에 저장합니다.
3. 터미널에서 ZENMUX_API_KEY를 다시 불러옵니다. 위의 Bash 명령 전체를 실행해 Claude Code를 다시 시작한 뒤 앞에서 ready라는 답을 받은 프롬프트를 보내고 요청 시각을 기록합니다.
4. 에디터에서 Claude Code를 별도로 실행한다면 에디터의 실행 환경에서도 키를 바꾸고 에디터를 다시 시작합니다. 같은 프롬프트를 보내고 요청 시각을 기록합니다. 교체 전부터 열려 있던 에디터에는 기존 키가 남아 있을 수 있습니다.
5. Data Services가 켜져 있다면 Logs에서 orders-cli-next로 필터링하고 기록해 둔 시각과 대조합니다. 빠진 요청이 있으면 orders-cli로도 조회합니다. 기존 키를 쓰는 클라이언트의 설정을 바꾸고 다시 테스트합니다.
6. orders-cli를 비활성화하기 전에 Last Used에서 마지막 사용 시각을 확인합니다. 교체 후에도 시각이 갱신되면 기존 키를 쓰는 클라이언트나 예약 작업을 찾아 새 키로 전환합니다. 전환을 마친 뒤 orders-cli를 비활성화합니다. 변경 사항이 반영되기까지 최대 3분이 걸릴 수 있습니다.

#### 멤버 탈퇴·제거

멤버가 조직을 탈퇴하거나 관리자가 멤버를 제거하면 ZenMux는 그 멤버가 만든 조직 키를 즉시 비활성화합니다. 탈퇴나 제거 일정이 정해지면 정기 코드 리뷰와 공용 작업에서 어떤 키를 쓰는지 미리 확인합니다. 후임 담당자는 각 작업에 본인의 조직 키를 연결하고 한 번씩 실행해 정상 작동하는지 확인합니다.

### Claude Code 연결 문제 해결

#### 시작할 때 로그인 화면이 나타나는 경우

상위 셸에서 claude만 입력하면 이전 서브셸의 연결 설정이 적용되지 않습니다. 앞의 Bash 명령 전체를 다시 실행합니다. 에디터에서 로그인 화면이 나타나면 에디터가 Claude Code를 실행할 때 어떤 환경 변수를 사용하는지 확인합니다.

#### 조직 로그에서 요청을 찾을 수 없는 경우

요청 당시 Data Services가 켜져 있었는지 확인합니다. 나중에 켜도 이전 요청의 상세 내역은 복구되지 않습니다. 요청할 때 이미 켜져 있었다면 선택한 조직과 키 생성자를 확인합니다. 관리자는 멤버별로 로그를 필터링해 요청을 찾을 수 있습니다.

#### 저장소에서 요청이 실패하는 경우

청구 서비스에서는 코드 리뷰가 되는데 주문 서비스에서만 실패한다면 orders-cli의 활성 상태와 남은 한도를 확인합니다. Claude Code에서 /model로 확인한 모델을 키의 Supported Models 목록과 대조합니다. 최근에 모델을 바꿨다면 새 모델이 목록에서 빠져 있을 수 있습니다.

두 키로 보낸 요청이 모두 실패하면 관리자에게 Day, Week, Month, Total 한도를 함께 확인해 달라고 요청합니다. 월 한도가 남아 있어도 누적 한도에 도달했을 수 있습니다. 여러 멤버에게 동시에 문제가 발생하면 조직 잔액도 확인합니다.

#### Git에 키를 커밋한 경우

키를 즉시 비활성화하고 유출 가능성이 처음 생긴 시점부터 사용 내역을 확인합니다. 최신 버전에서 키를 지워도 이전 커밋에는 남아 있을 수 있습니다. 저장소의 보안 사고 대응 절차에 따라 과거 커밋에 남은 키도 삭제합니다.

### 요약

회사가 Claude Code 비용을 한꺼번에 결제하면서 개발자별로 지출 한도를 관리하려면 ZenMux가 적합합니다. 교체 전후의 두 키(orders-cli, orders-cli-next)로 발생한 비용은 같은 멤버 한도에 합산됩니다. 다른 개발자는 각자 쓰던 키와 공통 git push 규칙을 그대로 사용할 수 있습니다.

### 자주 묻는 질문

#### 관리자가 다른 멤버의 API 키 전체를 복사할 수 있나요?

아니요. ZenMux 관리자는 키 목록과 생성자를 볼 수 있지만 키 전체를 복사할 수 있는 사람은 키를 만든 멤버뿐입니다.

#### 비공개 저장소에 Claude Code API 키를 저장해도 되나요?

아니요. 저장소 읽기 권한이 있는 사람은 누구나 Git 기록에서 키를 찾을 수 있습니다. 키는 시크릿 매니저에 보관하고 공용 프로젝트 설정만 커밋합니다.

#### 새 키를 만들면 월 한도가 초기화되나요?

아니요. ZenMux는 같은 조직에서 본인이 만든 모든 키의 사용액을 합산합니다. 새 키에도 그달에 남은 멤버 한도가 적용됩니다.

#### Member 역할로 다른 멤버의 요청도 볼 수 있나요?

아니요. Member는 본인의 사용 내역만 볼 수 있습니다. ZenMux 조직 관리자는 조직 전체의 로그를 조회하고 멤버별로 요청을 필터링할 수 있습니다.

#### Claude Code를 종료하면 터미널에서도 키가 삭제되나요?

아니요. 상위 셸에 불러온 ZENMUX_API_KEY는 그 셸에서 unset ZENMUX_API_KEY를 실행하거나 셸을 종료할 때까지 남아 있습니다.

#### 두 번째 저장소에 예산을 따로 설정하려면 어떻게 하나요?

두 번째 저장소용으로 ZenMux 조직 키를 따로 만들고 Credit Limit을 설정합니다. 키마다 지출 한도를 따로 정할 수 있고, 두 저장소의 합산 사용액에는 멤버 한도가 적용됩니다.
