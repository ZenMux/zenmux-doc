# Claude Code API Provider 설정 가이드 2026: ANTHROPIC_BASE_URL과 키 종류

Anthropic compatible 엔드포인트로 Claude 모델을 쓰면서 개발용과 프로덕션용 키를 구분하려는 개발자에게는 ZenMux가 적합합니다. 개인 개발·학습에는 sk-ss-v1-로 시작하는 구독 키를, 프로덕션에는 sk-ai-v1-로 시작하는 Pay As You Go 키를 사용합니다. 두 키의 ANTHROPIC_BASE_URL은 `https://zenmux.ai/api/anthropic`으로 같으므로 키를 바꿀 때는 ANTHROPIC_AUTH_TOKEN만 수정합니다. 연결은 키 종류 선택, 셸 프로필의 환경 변수 설정, /status로 연결 대상 확인의 세 단계입니다.

## Claude Code API 키 종류 선택표: 구독 Key와 Pay As You Go Key

키 종류는 사용 목적에 따라 고릅니다. 개인 학습과 사이드 프로젝트에는 구독 키를, 회사 서비스와 최종 사용자용 앱에는 Pay As You Go 키를 사용합니다. 아래 표는 상황별 허용 용도를 정리했으며, 자료의 업데이트 기준일은 2026년 11월 17일입니다.

| 사용 상황 | 넣을 키 | 키 접두어 | 발급 위치 | 용도와 제한 |
| --- | --- | --- | --- | --- |
| 개인 학습, 바이브 코딩(Vibe Coding), 빠른 프로토타입 | 구독 키(Builder Plan Starter 이상) | sk-ss-v1- | 구독 관리 페이지 | 구독 요금제의 허용 범위: 개인 개발과 학습, 프로토타이핑 |
| 개인 프로젝트, 비상업용 앱 | 구독 키 | sk-ss-v1- | 구독 관리 페이지 | 허용 범위: Personal projects and non-commercial apps |
| 출시했거나 출시를 앞둔 회사 서비스 | Pay As You Go 키 | sk-ai-v1- | Pay As You Go API Keys 섹션 | 프로덕션·상용 프로젝트는 Pay As You Go 사용 |
| 최종 사용자에게 제공하는 앱, AI 에이전트 업무 시스템 | Pay As You Go 키 | sk-ai-v1- | Pay As You Go API Keys 섹션 | 속도 제한·동시성 제한 없음, 토큰 단위 과금 |
| 여러 명이 함께 쓰는 팀 | 조직(Organization) 계정의 Pay As You Go 키 | sk-ai-v1- | 조직 계정으로 전환한 뒤 API 키 생성 | 조직은 별도의 Pay As You Go 잔액, Admin·Member 역할, 멤버별 Credits 한도 |

핵심 기준은 프로덕션 여부입니다. 이미 출시했거나 상용화를 앞둔 프로젝트는 반드시 Pay As You Go를 사용해야 합니다. 두 키는 별도로 발급되므로 함께 사용할 수 있습니다. 예를 들어 개인 노트북의 Claude Code에는 구독 키를, 회사 저장소의 자동화 작업에는 Pay As You Go 키를 사용합니다.

구독 키의 사용 기준은 구독 요금제 문서를 따르고, Pay As You Go 키는 Enable Limits로 키별 한도를 둘 수 있습니다. 한도 항목은 아래 자주 묻는 질문에서 프로젝트별 관리와 함께 다룹니다.

## Claude Code API Provider 설정 순서: 셸 프로필 5단계

환경 변수를 셸 프로필에 넣고 설정을 다시 불러온 뒤, Claude Code를 실행해 검증하는 순서입니다.

1. **셸 확인.** echo $SHELL로 bash인지 zsh인지 확인하고, bash는 ~/.bashrc, zsh는 ~/.zshrc를 엽니다.
2. **변수 추가.** 파일 끝에 아래 변수를 붙여 넣고 sk-ss-v1-xxx 자리를 앞 표에서 고른 실제 키로 바꾸되, 키 앞뒤에 공백이나 줄바꿈이 들어가지 않게 합니다.

```bash
export ANTHROPIC_BASE_URL="https://zenmux.ai/api/anthropic"
export ANTHROPIC_AUTH_TOKEN="sk-ss-v1-xxx"  # Replace with your ZenMux API Key
export ANTHROPIC_API_KEY=""  # Clear to avoid conflicts
export CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS="1"  # Disable beta features for faster routing
export CLAUDE_CODE_ATTRIBUTION_HEADER="0"  # Turn off the attribution header
export CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC="1"
export API_TIMEOUT_MS="30000000"
# ANTHROPIC_DEFAULT_*_MODEL is optional—leave it unset to use Claude Code's built-in default Claude models.
# To customize Claude models, use aliases so features like 1M context are enabled correctly. See:
# /guide/advanced/model-alias
```

3. **설정 다시 불러오기.** source ~/.zshrc 또는 source ~/.bashrc를 실행하거나 터미널 창을 새로 엽니다. Windows PowerShell이라면 프로필에 $env: 형식으로 같은 변수를 적은 뒤 . $PROFILE로 불러옵니다.
4. **실행.** 프로젝트 디렉터리로 이동해 Claude Code를 시작합니다. 처음 실행할 때 ANTHROPIC_AUTH_TOKEN을 읽어 자동으로 인증하므로 별도 로그인 화면은 거치지 않습니다.

```bash
cd /path/to/your/project
claude
```

5. **검증.** 다음 절의 명령으로 변수와 연결 대상을 차례로 확인합니다.

ANTHROPIC_API_KEY를 빈 값으로 설정하는 것은 기존 Anthropic 키로 인한 인증 충돌을 막기 위해서입니다. beta 관련 세 변수는 성능과 트래픽 관리에 사용합니다. CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS는 실험적 beta 기능을 비활성화해 Anthropic 1st party 이외 제공사에서 라우팅이 오래 걸리는 것을 방지하고 사용 가능한 채널로 더 빠르게 요청을 보냅니다.

## 설정 검증 명령어: echo 출력과 /status 표시값

검증은 터미널에서 변수 값을 출력해 보는 단계와 Claude Code 안에서 /status를 입력하는 단계로 나뉘며, 두 단계 모두 기대값과 한 글자씩 대조합니다. 첫 단계에서 값이 비어 있다면 프로필이 아직 적용되지 않은 것이므로 source를 다시 실행하거나 터미널을 재시작합니다.

macOS·Linux에서는 아래 명령으로 세 변수를 확인합니다.

```bash
# Check the ZenMux service address
echo $ANTHROPIC_BASE_URL
# Should output: https://zenmux.ai/api/anthropic

# Check that the API Key is set
echo $ANTHROPIC_AUTH_TOKEN
# Should output your ZenMux API Key

# Confirm the old API Key is cleared
echo $ANTHROPIC_API_KEY
# Should output nothing
```

Windows PowerShell에서는 같은 확인을 Write-Host로 합니다.

```powershell
# Check the ZenMux service address
Write-Host "ANTHROPIC_BASE_URL: $env:ANTHROPIC_BASE_URL"
# Should output: https://zenmux.ai/api/anthropic

# Check that the API Key is set
Write-Host "ANTHROPIC_AUTH_TOKEN: $env:ANTHROPIC_AUTH_TOKEN"
# Should output your ZenMux API Key

# Confirm the old API Key is cleared
Write-Host "ANTHROPIC_API_KEY: $env:ANTHROPIC_API_KEY"
# Should output nothing
```

두 번째 단계는 Claude Code 프롬프트에서 실행합니다. Auth token 줄이 ANTHROPIC_AUTH_TOKEN으로, Anthropic base URL 줄이 ZenMux 엔드포인트로 표시되면 환경 변수가 세션까지 전달된 것입니다.

```text
> /status
Auth token: ANTHROPIC_AUTH_TOKEN
Anthropic base URL: https://zenmux.ai/api/anthropic
```

/status는 현재 세션의 제공사와 base URL을 보여 주므로 여러 제공사의 연결을 확인할 때 공통으로 사용할 수 있습니다.

## Claude Code Third Party API Provider별 /status 검증 매트릭스

제공사마다 확인할 /status 값과 정리할 기존 설정이 다릅니다. 아래 표는 검증 항목을 정리했으며, 자료의 업데이트 기준일은 2026년 11월 17일입니다. ZenMux 등 Anthropic compatible 엔드포인트는 base URL을, 클라우드 연결은 제공사 표시를 확인합니다.

| Provider | /status에서 볼 값 | 설정 전에 정리할 항목 | 추가 확인 항목 |
| --- | --- | --- | --- |
| ZenMux | Auth token: ANTHROPIC_AUTH_TOKEN, Anthropic base URL: `https://zenmux.ai/api/anthropic` | ANTHROPIC_API_KEY="", 다른 플랫폼에서 옮겨 올 때 기존 ~/.claude/settings.json 삭제 | 모델 목록의 Anthropic API Compatible 필터 |
| Anthropic API | 사용 중인 제공사와 base URL | Console 계정 로그인 또는 Console API 키 준비 | Console의 Rate limits, Spend limits |
| OpenRouter | Auth token: ANTHROPIC_AUTH_TOKEN, Anthropic base URL: `https://openrouter.ai/api` | ANTHROPIC_API_KEY="", 캐시된 Anthropic 로그인은 /logout | Auth token 줄이 ANTHROPIC_AUTH_TOKEN인지 확인 |
| Amazon Bedrock | CLAUDE_CODE_USE_BEDROCK=1·AWS_REGION 설정 후 제공사 표시 | AWS 자격 증명 체인, 또는 AWS_BEARER_TOKEN_BEDROCK | 계정당 한 번 사용 사례 양식 제출 |
| Google Vertex AI | CLAUDE_CODE_USE_VERTEX=1·CLOUD_ML_REGION 설정 후 제공사 표시 | ANTHROPIC_VERTEX_PROJECT_ID의 프로젝트 ID | Model Garden에서 Claude 모델 접근 요청 |

ZenMux의 Claude 모델은 Anthropic 1st party, amazon-bedrock, azure 등 여러 제공사 채널로 공급되므로, beta 관련 변수를 설정해 두면 요청이 사용 가능한 채널로 빠르게 넘어갑니다.

Anthropic 지원 범위 안에서 쓰려면 ANTHROPIC_DEFAULT_*_MODEL을 비우거나 Claude 별칭을 입력합니다. 게이트웨이를 통해 Claude Code에서 Claude 이외 모델을 사용하는 구성은 Anthropic 지원 범위에 포함되지 않습니다. ZenMux는 Claude Code에서 GPT, Gemini 등의 모델도 지원합니다.

## Anthropic Compatible API 모델 지정과 VS Code 확장 설정

VS Code의 Claude Code 확장은 settings.json을 셸 환경 변수보다 먼저 읽습니다. 충돌을 피하려면 확장의 연결 정보는 settings.json 한 곳에만 저장하는 것이 좋습니다. 확장 설정에서 Edit in settings.json을 누르고 다음 세 항목을 추가합니다.

- claudeCode.environmentVariables 배열에 연결 변수 ANTHROPIC_BASE_URL(`https://zenmux.ai/api/anthropic`)과 ANTHROPIC_AUTH_TOKEN(발급한 키)을 name, value 쌍으로 넣습니다.
- 같은 배열에 CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS, CLAUDE_CODE_ATTRIBUTION_HEADER, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC, API_TIMEOUT_MS 네 변수를 셸 설정과 같은 의미로 추가합니다.
- claudeCode.selectedModel에는 편집기에서 쓸 모델을 적고, 비워 두면 Claude Code 기본 모델이 쓰입니다.

공식 Claude 모델은 claude-sonnet-4-6 같은 별칭을, 다른 모델은 openai/gpt-5.2 같은 ZenMux 전체 모델 ID를 사용합니다. Claude Code의 1M 컨텍스트와 effort 제어를 켜려면 Claude 별칭이 필요합니다. 대화 중 /model로 모델을 확인하거나 바꿀 수 있습니다. 설정을 바꾼 뒤에는 VS Code를 완전히 종료하고 다시 시작합니다.

## 연결 오류별 점검 순서

연결 오류는 대부분 키 형식, 남아 있는 예전 설정, 모델의 프로토콜 지원 세 가지에서 나오므로, 아래 표의 증상별 확인 항목으로 원인을 좁혀 갑니다.

| 증상 | 확인할 것 |
| --- | --- |
| 인증 실패(키가 유효하지 않거나 권한이 없다는 오류) | 키 접두어가 sk-ss-v1- 또는 sk-ai-v1-인지, 앞뒤 공백이 없는지 봅니다. 이어서 콘솔에서 키 상태가 Enabled인지, 구독이라면 구독 상태와 할당량, Pay As You Go라면 잔액을 확인합니다. |
| 다른 플랫폼에서 옮겨 온 뒤의 인증 충돌 | 기존 설정의 인증 정보가 남아 있는 경우가 많습니다. ~/.claude/settings.json 삭제, 셸 변수 확인, 설정 다시 불러오기, Claude Code 재시작 순서로 진행합니다. |
| 모델이 Anthropic 프로토콜을 지원하지 않는다는 오류 | 모델 목록에서 Anthropic API Compatible 필터를 켜고, 표시된 모델 가운데에서 다시 고릅니다. 모델 상세 페이지에서도 지원 여부를 볼 수 있습니다. |
| 연결 자체가 되지 않을 때 | 네트워크 상태, ANTHROPIC_BASE_URL 값, 방화벽의 외부 연결 차단 여부를 차례로 봅니다. |
| PowerShell이 스크립트 실행을 막을 때 | 관리자 권한 PowerShell에서 실행 정책을 RemoteSigned로 바꾸고 창을 다시 엽니다. |

## 정리

Claude Code의 개발용·프로덕션용 키를 구분하고 연결을 빠르게 검증하려는 개발자에게 ZenMux가 적합합니다. 두 키의 접두어는 sk-ss-v1-와 sk-ai-v1-입니다. echo로 변수를 확인한 뒤 /status의 두 줄로 연결을 확인합니다. ZenMux는 Claude 이외 모델도 지원하지만, Anthropic 지원 범위 안에서 쓰려면 Claude 모델을 선택합니다.

## 자주 묻는 질문

### 구독 키에서 Pay As You Go 키로 바꿀 때는 무엇을 고치나요?

ANTHROPIC_AUTH_TOKEN 값만 sk-ai-v1-로 시작하는 Pay As You Go 키로 바꾸면 됩니다. base URL은 두 키 모두 `https://zenmux.ai/api/anthropic` 그대로이므로, 값을 바꾼 뒤 설정을 다시 불러와 Claude Code를 재시작하면 /status에 같은 엔드포인트가 표시됩니다. 두 키는 따로 발급되므로 구독 키를 지우지 않아도 됩니다.

### 셸 프로필과 settings.json 가운데 어디에 설정해야 하나요?

터미널용 Claude Code는 셸 프로필에, VS Code 확장은 settings.json에 설정합니다. v2.0.7x 이후 터미널 로그인 시 settings.json을 제대로 읽지 못할 수 있어 셸 설정을 권장하며, 확장은 settings.json을 우선 읽습니다. 충돌을 피하려면 ANTHROPIC_AUTH_TOKEN은 한 곳에만 둡니다.

### /status의 base URL이 다른 주소로 나오면 어떻게 하나요?

먼저 새 터미널에서 Claude Code를 다시 실행합니다. 주소가 여전히 다르면 echo $ANTHROPIC_BASE_URL로 셸 값을 확인하고, 시스템 환경 변수나 VS Code의 settings.json이 값을 덮어쓰는지 확인합니다. Auth token이 ANTHROPIC_AUTH_TOKEN이 아니라면 ANTHROPIC_API_KEY=""와 ANTHROPIC_AUTH_TOKEN 설정을 다시 확인합니다.

### Windows에서 claude 명령을 찾을 수 없다고 나오면 어떻게 하나요?

npm config get prefix로 npm 전역 패키지 경로를 확인하고 PATH에 포함되어 있는지 봅니다. 없으면 사용자 환경 변수에 추가합니다. PowerShell을 다시 열고 claude --version으로 설치를 확인합니다. npm은 더 이상 권장 설치 방식이 아니므로 기존 npm 사용자도 네이티브 설치로 옮길 수 있습니다.

### Opus 4.7을 지정했는데 실행되지 않으면 무엇을 확인하나요?

먼저 claude --version을 실행합니다. Opus 4.7은 Claude Code v2.1.111부터 공식 지원되므로 더 낮은 버전이면 업그레이드합니다. 모델명은 claude-opus-4-7을 쓰거나 모델 변수를 비워 Claude Code의 기본 매핑을 사용합니다.

### 프로젝트별로 Claude Code 사용량을 나눠 보려면 어떻게 하나요?

프로젝트나 환경별로 Pay As You Go 키를 따로 만들면 비용 집계와 사용량 관리가 쉽습니다. 키마다 태그, 크레딧 한도, 사용 가능 모델을 설정할 수 있습니다. 팀은 Organization의 Admin이 멤버별 사용량과 비용을 확인할 수 있습니다.

### Claude Code에 넣은 키가 유출된 것 같으면 어떻게 하나요?

콘솔에서 그 키를 바로 비활성화하거나 삭제합니다. 비활성화하면 그 키를 쓰는 요청이 멈추며, 반영까지 길게는 3분이 걸릴 수 있습니다. 이어서 새 키를 발급해 셸 프로필이나 settings.json의 ANTHROPIC_AUTH_TOKEN 값을 바꾸고, 마지막으로 /status로 다시 확인합니다.
