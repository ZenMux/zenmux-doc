# Claude Code API Provider Configs: Six Connection Examples

English | [한국어](#ko)

Claude Code does not have to run on an Anthropic key. It can also connect through Amazon Bedrock, Vertex AI or an Anthropic-compatible gateway, as long as the key, address and model name all come from the same service. If your team also uses GPT, Gemini or DeepSeek, connect through ZenMux: Claude Code connects with a ZenMux key, the same account covers the other models and their usage, and if one Claude provider has a problem, requests move to another. Copy one of the six setups below, then follow the last steps to check which service Claude Code is using.

Commands and model names were checked on December 4, 2026.

## Six ways to connect

The examples assume that Claude Code is already installed on macOS, Linux or WSL and that you use Bash or Zsh. They all use Sonnet 5.5, so you can see how the model name differs between services. Check first that your account and region can use it.

| Service | Credential | Address or setting | Example model name |
|---|---|---|---|
| ZenMux | ZenMux API key (sent as a bearer token) | https://zenmux.ai/api/anthropic | claude-sonnet-5-5 alias |
| Anthropic API | Anthropic API key | https://api.anthropic.com | claude-sonnet-5-5 |
| OpenRouter | OpenRouter bearer token | https://openrouter.ai/api | anthropic/claude-sonnet-5.5 |
| Amazon Bedrock | AWS profile and IAM | CLAUDE_CODE_USE_BEDROCK=1; regional Bedrock endpoint | us.anthropic.claude-sonnet-5-5 |
| Vertex AI | Google Application Default Credentials | CLAUDE_CODE_USE_VERTEX=1; project and location | claude-sonnet-5-5 |
| LiteLLM | Proxy virtual key | http://127.0.0.1:4000 for the local example | claude-sonnet-5-5 proxy alias |

Configuration references: [ZenMux protocol addresses](https://zenmux.ai/docs/guide/quickstart.html), [Claude Code provider settings](https://code.claude.com/docs/en/third-party-integrations), [OpenRouter Claude Code setup](https://openrouter.ai/docs/guides/guides/claude-code-integration), and [LiteLLM proxy](https://docs.litellm.ai/docs/proxy/quick_start).

Open a new terminal and clear any old provider settings, addresses, keys and model settings, both there and in your Claude settings files, so that they do not conflict with the new ones. Keep your keys in a secret manager and load the one you need into the variable shown in each example; the commands do not print it. Claude Code does not load a project's .env file on its own.

```bash
unset CLAUDE_CODE_USE_BEDROCK CLAUDE_CODE_USE_VERTEX
unset CLAUDE_CODE_USE_FOUNDRY CLAUDE_CODE_USE_MANTLE
unset ANTHROPIC_BASE_URL ANTHROPIC_AUTH_TOKEN ANTHROPIC_API_KEY
unset ANTHROPIC_MODEL ANTHROPIC_DEFAULT_OPUS_MODEL
unset ANTHROPIC_DEFAULT_SONNET_MODEL ANTHROPIC_DEFAULT_HAIKU_MODEL
```

## ZenMux: an Anthropic-compatible gateway address

This is the setup to choose if Claude Code is only one of the tools your team runs. On December 4, 2026, Claude Code was the app using both Sonnet 5.5 and Opus 5.5 most on ZenMux, at about 7.5 billion and 8.1 billion tokens a day, according to its [model pages](https://zenmux.ai/models). [Sonnet 5.5](https://zenmux.ai/anthropic/claude-sonnet-5.5) costs $2 per million input tokens and $10 per million output tokens there, the same as at Anthropic, and top-ups carry a [0% service fee](https://zenmux.ai/pricing/promotions) under a limited-time offer.

Load your ZenMux key into ZENMUX_API_KEY. Use a Pay As You Go key for company or production work. The example uses a Claude model alias, which ZenMux maps to the matching model.

```bash
export ANTHROPIC_BASE_URL="https://zenmux.ai/api/anthropic"
export ANTHROPIC_AUTH_TOKEN="${ZENMUX_API_KEY:?Load a ZenMux key first}"
export ANTHROPIC_API_KEY=""
export ANTHROPIC_MODEL="claude-sonnet-5-5"
```

Use this address for Claude Code; /api/v1 is for OpenAI-compatible clients. Use the alias rather than the full model ID, anthropic/claude-sonnet-5.5, so that Claude Code recognizes the model and keeps features such as the 1M context window and effort control. The [ZenMux Claude Code guide](https://zenmux.ai/docs/best-practices/claude-code.html) has the remaining options.

Failover between providers needs no extra setting. Sonnet 5.5 is served by both Anthropic and Google Vertex AI at the same price, and if one of them has a problem, ZenMux [switches to the other](https://zenmux.ai/docs/guide/advanced/provider-routing.html), so a coding session can carry on with the same model.

## Anthropic: use a direct API key

Create a Claude Console API key and load it into DIRECT_ANTHROPIC_API_KEY, a variable used only in this example. Usage is billed to your Anthropic account. Clear any gateway or cloud settings first.

```bash
unset ANTHROPIC_AUTH_TOKEN
export ANTHROPIC_BASE_URL="https://api.anthropic.com"
export ANTHROPIC_API_KEY="${DIRECT_ANTHROPIC_API_KEY:?Load an Anthropic key first}"
export ANTHROPIC_MODEL="claude-sonnet-5-5"
```

Claude Code may ask you to approve this key the first time. After it starts, type /status to see which login it is using.

## OpenRouter: use its native Anthropic endpoint

Create an OpenRouter key, load it into OPENROUTER_API_KEY and apply these settings. The address ends in /api, and the model name is OpenRouter's full ID.

```bash
export ANTHROPIC_BASE_URL="https://openrouter.ai/api"
export ANTHROPIC_AUTH_TOKEN="${OPENROUTER_API_KEY:?Load an OpenRouter key first}"
export ANTHROPIC_API_KEY=""
export ANTHROPIC_MODEL="anthropic/claude-sonnet-5.5"
```

If Claude Code reports conflicting logins at startup, clear the saved claude.ai login and start it again. Then check the model on your OpenRouter activity page. Charges and the choice of provider follow your OpenRouter account settings.

## Amazon Bedrock: authenticate with AWS

First set up an AWS SSO profile named claude-dev, turn on the Claude model you want, and allow the profile to call Bedrock, including streaming. The example uses a US cross-region inference profile. Change the profile and region to match your company's setup.

```bash
export AWS_PROFILE="claude-dev"
export AWS_REGION="us-east-1"
aws sso login --profile "$AWS_PROFILE"
export CLAUDE_CODE_USE_BEDROCK=1
export ANTHROPIC_MODEL="us.anthropic.claude-sonnet-5-5"
```

Claude Code works out the Bedrock address from the AWS region and signs in with your AWS credentials, so do not set ANTHROPIC_BASE_URL, ANTHROPIC_API_KEY or ANTHROPIC_AUTH_TOKEN. Your IAM permissions must also cover the regions that the inference profile sends requests to.

## Vertex AI: authenticate to a Google Cloud project

Google now calls Vertex AI its Agent Platform, but the Claude Code variables still say VERTEX. In your Google Cloud project, turn on aiplatform.googleapis.com, billing and access to the Claude models. Then install gcloud and give your account permission to call models, for example with the aiplatform.user role.

```bash
export ANTHROPIC_VERTEX_PROJECT_ID="YOUR_PROJECT_ID"
export CLOUD_ML_REGION="us-east5"
gcloud auth application-default login
export CLAUDE_CODE_USE_VERTEX=1
export ANTHROPIC_MODEL="claude-sonnet-5-5"
```

Replace YOUR_PROJECT_ID with your project. Claude Code works out the address from the region and project, and signs in with Application Default Credentials. Do not set gateway keys or Bedrock mode, and check that the Claude model is available in your region.

## LiteLLM: give the client a proxy credential

To try it on your own computer, install LiteLLM with proxy support and save the following as config.yaml. You also need a PostgreSQL database. Load DATABASE_URL, UPSTREAM_ANTHROPIC_API_KEY and LITELLM_MASTER_KEY on the machine that runs the proxy. The master key must start with sk-.

```yaml
model_list:
  - model_name: claude-sonnet-5-5
    litellm_params:
      model: anthropic/claude-sonnet-5-5
      api_key: os.environ/UPSTREAM_ANTHROPIC_API_KEY
general_settings:
  master_key: os.environ/LITELLM_MASTER_KEY
  database_url: os.environ/DATABASE_URL
```

Start the proxy in its server terminal:

```bash
litellm --config config.yaml --host 127.0.0.1 --port 4000
```

Issue a virtual key allowed to use claude-sonnet-5-5 and load it into LITELLM_VIRTUAL_KEY in the client terminal:

```bash
export ANTHROPIC_BASE_URL="http://127.0.0.1:4000"
export ANTHROPIC_AUTH_TOKEN="${LITELLM_VIRTUAL_KEY:?Load a proxy virtual key first}"
export ANTHROPIC_API_KEY=""
export ANTHROPIC_MODEL="claude-sonnet-5-5"
```

The model name in Claude Code must match model_name. Your Anthropic key stays with the proxy. The 127.0.0.1 address only works on your own computer; for a shared server, use its HTTPS address.

## Start Claude Code and check the connection

After you apply one of the setups, run the following in the same terminal. For this first test, the Opus, Sonnet and Haiku roles all point to the Sonnet model. You can give each role its own model later.

```bash
export ANTHROPIC_DEFAULT_OPUS_MODEL="$ANTHROPIC_MODEL"
export ANTHROPIC_DEFAULT_SONNET_MODEL="$ANTHROPIC_MODEL"
export ANTHROPIC_DEFAULT_HAIKU_MODEL="$ANTHROPIC_MODEL"
claude --model "$ANTHROPIC_MODEL"
```

Send a short prompt with nothing sensitive in it, type /status to see which service is in use, and check that the request appears in that service's usage log. Then try a small edit in a test repository, because a working connection does not prove that tools work. If /status shows a different service, clear the old variables and apply your settings again.

## A settings.json example without a stored key

Once the ZenMux settings work in the terminal, you can save the address and model in ~/.claude/settings.json. Keep the key itself in the ANTHROPIC_AUTH_TOKEN environment variable, not in this file.

```json
{
  "model": "claude-sonnet-5-5",
  "env": {
    "ANTHROPIC_BASE_URL": "https://zenmux.ai/api/anthropic",
    "ANTHROPIC_API_KEY": "",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "claude-sonnet-5-5",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "claude-sonnet-5-5",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "claude-sonnet-5-5"
  }
}
```

Values in this file are used exactly as written, so $ZENMUX_API_KEY would not be replaced with your key. The file applies to all your projects, and VS Code uses its own settings format. ZenMux recommends shell exports when you first log in or log in again, so check /status before you rely on the file. If you switch services, review your user, project and managed settings as well.

## Common errors and fixes

| Symptom | Check | Fix |
|---|---|---|
| 401 or invalid API key | Which service issued the key, and whether it is active | Use a key from the same service as the address |
| 404 or model not found | Address, model ID and access | Correct the address or model name; with LiteLLM, match model_name |
| Bedrock AccessDenied or expired credentials | SSO session, region and IAM | Sign in to AWS SSO again; add the missing model permissions |
| Vertex permission or credential error | Login, project, API, region and model access | Sign in again and correct the project permissions or region |
| 429 or exhausted budget | The service's balance, budget and rate limits | Top up, raise the limit or send fewer requests; limit retries |
| CLI works but editor fails | Whether the editor can see your variables | Set the variables where the editor reads them, then restart it |

Use the key, address and model name from the same service, then check /status and that service's usage log to confirm the connection. If you only need Claude, a direct Anthropic key is the shortest route, and companies that buy through AWS or Google Cloud can stay with Bedrock or Vertex AI. If you use Claude Code alongside other models, ZenMux is the better choice: four environment variables connect it, Sonnet 5.5 costs what Anthropic charges, and GPT, Gemini and DeepSeek go on the same bill. The [Claude Code API providers guide](https://zenmux.ai/blog/claude-code-api-providers) compares the options in more detail.

---

<a id="ko"></a>

## 2026년 Claude Code API 제공업체 설정: 6가지 연결 방식

Claude Code를 쓰는 데 꼭 Anthropic 키가 필요한 것은 아닙니다. 키, 주소, 모델 이름이 모두 같은 서비스의 것이라면 Amazon Bedrock, Vertex AI 또는 Anthropic 호환 게이트웨이로도 연결할 수 있습니다. GPT·Gemini·DeepSeek도 함께 사용하는 팀이라면 ZenMux로 연결하는 편이 좋습니다. ZenMux 키로 Claude Code를 연결하고, 같은 계정에서 다른 모델과 사용량까지 관리할 수 있으며, Claude 제공업체 한 곳에 문제가 생기면 다른 곳으로 요청이 넘어갑니다. 아래 여섯 가지 설정 중 하나를 골라 적용한 뒤, 마지막 단계에서 실제로 어느 서비스에 연결됐는지 확인하면 됩니다.

명령어와 모델 이름은 2026년 12월 4일에 확인했습니다.

### 6가지 연결 방식 한눈에 보기

예제는 macOS, Linux 또는 WSL에 Claude Code CLI가 설치되어 있고 Bash나 Zsh를 쓴다고 가정합니다. 서비스마다 모델 이름이 어떻게 다른지 비교할 수 있도록 모두 Sonnet 5.5를 사용했습니다. 실행하기 전에 사용할 계정과 리전에서 이 모델을 쓸 수 있는지 확인하세요.

| 서비스 | 인증 정보 | 주소 또는 설정 | 모델 이름 예시 |
|---|---|---|---|
| ZenMux | ZenMux API 키(Bearer 토큰으로 전송) | https://zenmux.ai/api/anthropic | claude-sonnet-5-5 (별칭) |
| Anthropic API | Anthropic API 키 | https://api.anthropic.com | claude-sonnet-5-5 |
| OpenRouter | OpenRouter Bearer 토큰 | https://openrouter.ai/api | anthropic/claude-sonnet-5.5 |
| Amazon Bedrock | AWS 프로필과 IAM | CLAUDE_CODE_USE_BEDROCK=1, 리전별 Bedrock 주소 | us.anthropic.claude-sonnet-5-5 |
| Vertex AI | Google Application Default Credentials(ADC) | CLAUDE_CODE_USE_VERTEX=1, 프로젝트와 리전 지정 | claude-sonnet-5-5 |
| LiteLLM | 프록시 가상 키 | 로컬 예제는 http://127.0.0.1:4000 | claude-sonnet-5-5 (프록시 별칭) |

설정할 때 참고한 공식 문서: [ZenMux 프로토콜 주소](https://zenmux.ai/docs/guide/quickstart.html), [Claude Code 제공업체 설정](https://code.claude.com/docs/en/third-party-integrations), [OpenRouter Claude Code](https://openrouter.ai/docs/guides/guides/claude-code-integration), [LiteLLM 프록시](https://docs.litellm.ai/docs/proxy/quick_start).

새 터미널을 열고, 새 설정과 충돌하지 않도록 이 터미널과 Claude 설정 파일에 남아 있는 이전 서비스의 주소, 키, 모델 설정과 서비스 선택 플래그를 먼저 지우세요. 키는 회사에서 쓰는 비밀 관리 도구에 보관하고, 필요한 키만 각 예제에 나오는 변수에 불러오면 됩니다. 예제 명령어는 변수의 값을 화면에 출력하지 않습니다. Claude Code CLI는 프로젝트의 .env 파일을 자동으로 읽지 않으니 주의하세요.

```bash
unset CLAUDE_CODE_USE_BEDROCK CLAUDE_CODE_USE_VERTEX
unset CLAUDE_CODE_USE_FOUNDRY CLAUDE_CODE_USE_MANTLE
unset ANTHROPIC_BASE_URL ANTHROPIC_AUTH_TOKEN ANTHROPIC_API_KEY
unset ANTHROPIC_MODEL ANTHROPIC_DEFAULT_OPUS_MODEL
unset ANTHROPIC_DEFAULT_SONNET_MODEL ANTHROPIC_DEFAULT_HAIKU_MODEL
```

### ZenMux: Anthropic 호환 게이트웨이 주소로 연결

Claude Code 외에 다른 모델도 함께 쓰는 팀이라면 이 설정이 알맞습니다. ZenMux [모델 페이지](https://zenmux.ai/models)에 따르면 2026년 12월 4일 기준 Sonnet 5.5와 Opus 5.5를 가장 많이 쓰는 앱은 모두 Claude Code로, 하루 사용량이 각각 약 75억, 81억 토큰입니다. [Sonnet 5.5](https://zenmux.ai/anthropic/claude-sonnet-5.5) 가격은 입력 100만 토큰당 2달러, 출력 100만 토큰당 10달러로 Anthropic과 같고, 충전 수수료는 [한시적 프로모션으로 0%](https://zenmux.ai/pricing/promotions)입니다.

ZenMux 키를 ZENMUX_API_KEY 변수에 불러오세요. 회사 업무나 운영 서비스에는 Pay As You Go 키를 사용합니다. 예제에는 Claude 모델의 별칭을 넣었고, ZenMux가 이 별칭을 실제 모델로 연결합니다.

```bash
export ANTHROPIC_BASE_URL="https://zenmux.ai/api/anthropic"
export ANTHROPIC_AUTH_TOKEN="${ZENMUX_API_KEY:?Load a ZenMux key first}"
export ANTHROPIC_API_KEY=""
export ANTHROPIC_MODEL="claude-sonnet-5-5"
```

Claude Code에는 이 주소를 사용하세요. /api/v1은 OpenAI 호환 클라이언트에 쓰는 주소입니다. ZenMux 모델 목록에는 전체 모델 ID인 anthropic/claude-sonnet-5.5로 나오지만, 여기에는 별칭을 넣으세요. 그래야 Claude Code가 모델을 제대로 인식하고 100만 토큰 컨텍스트와 effort 조절 같은 기능도 그대로 쓸 수 있습니다. 나머지 옵션은 [ZenMux Claude Code 가이드](https://zenmux.ai/docs/best-practices/claude-code.html)에 나와 있습니다.

제공업체 전환은 따로 설정하지 않아도 됩니다. Sonnet 5.5는 Anthropic과 Google Vertex AI가 같은 가격으로 제공하며, 한 곳에 문제가 생기면 ZenMux가 [다른 곳으로 전환](https://zenmux.ai/docs/guide/advanced/provider-routing.html)하므로 같은 모델로 작업을 이어 갈 수 있습니다.

### Anthropic: API 키로 직접 연결

Claude Console에서 API 키를 만들고, 이 예제에서만 쓰는 DIRECT_ANTHROPIC_API_KEY 변수에 불러오세요. 사용 요금은 Anthropic 계정으로 청구됩니다. 게이트웨이 토큰이나 클라우드 서비스 설정이 남아 있다면 먼저 지우세요.

```bash
unset ANTHROPIC_AUTH_TOKEN
export ANTHROPIC_BASE_URL="https://api.anthropic.com"
export ANTHROPIC_API_KEY="${DIRECT_ANTHROPIC_API_KEY:?Load an Anthropic key first}"
export ANTHROPIC_MODEL="claude-sonnet-5-5"
```

ANTHROPIC_API_KEY의 값은 x-api-key 헤더로 전송됩니다. Claude Code를 대화형으로 처음 실행하면 이 키를 사용해도 되는지 묻는 메시지가 나올 수 있습니다. 실행한 뒤 /status를 입력해 어떤 인증 방식을 쓰고 있는지 확인하세요.

### OpenRouter: 자체 제공하는 Anthropic 주소로 연결

OpenRouter 키를 만들어 OPENROUTER_API_KEY 변수에 불러온 뒤 아래 설정을 적용하세요. 주소는 /api로 끝나고, 모델 이름에는 OpenRouter의 전체 모델 ID를 넣습니다.

```bash
export ANTHROPIC_BASE_URL="https://openrouter.ai/api"
export ANTHROPIC_AUTH_TOKEN="${OPENROUTER_API_KEY:?Load an OpenRouter key first}"
export ANTHROPIC_API_KEY=""
export ANTHROPIC_MODEL="anthropic/claude-sonnet-5.5"
```

시작할 때 인증 정보가 충돌한다는 메시지가 나오면, 저장된 claude.ai 로그인과 터미널에 남은 다른 인증 정보를 지우고 다시 실행하세요. 그다음 OpenRouter 활동 기록에서 원하는 모델이 호출됐는지 확인합니다. 요금과 요청을 처리할 제공업체는 OpenRouter 계정과 라우팅 설정에 따라 정해집니다.

### Amazon Bedrock: AWS 계정으로 인증

먼저 claude-dev라는 이름으로 AWS SSO 프로필을 만들고, 사용할 Claude 모델을 활성화하세요. 이 프로필에는 스트리밍을 포함해 Bedrock을 호출할 권한도 필요합니다. 예제는 표준 Bedrock 연동 방식과 미국 내 교차 리전 추론 프로필을 사용합니다. 프로필과 리전은 회사 환경에 맞게 바꾸세요.

```bash
export AWS_PROFILE="claude-dev"
export AWS_REGION="us-east-1"
aws sso login --profile "$AWS_PROFILE"
export CLAUDE_CODE_USE_BEDROCK=1
export ANTHROPIC_MODEL="us.anthropic.claude-sonnet-5-5"
```

Claude Code는 AWS 리전을 보고 Bedrock 주소를 알아서 정하고, AWS 자격 증명으로 로그인합니다. 따라서 ANTHROPIC_BASE_URL, ANTHROPIC_API_KEY, ANTHROPIC_AUTH_TOKEN은 설정하지 마세요. IAM 권한에는 추론 프로필뿐 아니라 이 프로필이 요청을 보내는 리전의 모델까지 포함되어야 합니다.

### Vertex AI: Google Cloud 프로젝트로 인증

Google은 이제 Vertex AI를 Agent Platform이라고 부르지만, Claude Code의 변수 이름에는 여전히 VERTEX가 들어갑니다. 먼저 Google Cloud 프로젝트에서 aiplatform.googleapis.com API와 결제, Claude 모델 접근을 활성화하세요. 그런 다음 gcloud를 설치하고, 사용할 계정에 aiplatform.user 역할처럼 모델을 호출할 수 있는 권한을 주세요.

```bash
export ANTHROPIC_VERTEX_PROJECT_ID="YOUR_PROJECT_ID"
export CLOUD_ML_REGION="us-east5"
gcloud auth application-default login
export CLAUDE_CODE_USE_VERTEX=1
export ANTHROPIC_MODEL="claude-sonnet-5-5"
```

YOUR_PROJECT_ID는 실제 프로젝트 ID로 바꾸세요. Claude Code는 리전과 프로젝트를 보고 주소를 정하고, Application Default Credentials(ADC)로 로그인합니다. 게이트웨이 키나 Bedrock 모드는 설정하지 마세요. 사용할 Claude 모델이 선택한 리전에서 제공되는지도 확인하세요.

### LiteLLM: 프록시에서 발급한 가상 키로 연결

내 컴퓨터에서 시험해 보려면 프록시 기능이 포함된 LiteLLM을 설치하고 아래 내용을 config.yaml로 저장하세요. PostgreSQL 데이터베이스도 필요합니다. DATABASE_URL, UPSTREAM_ANTHROPIC_API_KEY, LITELLM_MASTER_KEY는 비밀 관리 도구에서 프록시를 실행하는 서버로 불러옵니다. 마스터 키는 sk-로 시작해야 합니다.

```yaml
model_list:
  - model_name: claude-sonnet-5-5
    litellm_params:
      model: anthropic/claude-sonnet-5-5
      api_key: os.environ/UPSTREAM_ANTHROPIC_API_KEY
general_settings:
  master_key: os.environ/LITELLM_MASTER_KEY
  database_url: os.environ/DATABASE_URL
```

서버 터미널에서 프록시를 실행하세요.

```bash
litellm --config config.yaml --host 127.0.0.1 --port 4000
```

claude-sonnet-5-5를 쓸 수 있는 가상 키를 발급하고, 클라이언트 터미널의 LITELLM_VIRTUAL_KEY 변수에 불러오세요.

```bash
export ANTHROPIC_BASE_URL="http://127.0.0.1:4000"
export ANTHROPIC_AUTH_TOKEN="${LITELLM_VIRTUAL_KEY:?Load a proxy virtual key first}"
export ANTHROPIC_API_KEY=""
export ANTHROPIC_MODEL="claude-sonnet-5-5"
```

Claude Code에 넣는 모델 이름은 config.yaml의 model_name과 같아야 합니다. Anthropic 키는 프록시에만 두면 됩니다. 127.0.0.1 주소는 내 컴퓨터에서 시험할 때만 쓸 수 있으므로, 원격 서버에 배포했다면 회사 게이트웨이의 HTTPS 주소를 넣으세요.

### Claude Code를 실행하고 연결 확인하기

여섯 가지 중 하나를 적용했다면 같은 터미널에서 아래 명령어를 실행하세요. 첫 테스트에서는 Opus, Sonnet, Haiku 역할을 모두 같은 Sonnet 모델로 지정합니다. 다른 모델도 쓰게 되면 그때 역할마다 사용할 수 있는 모델로 바꾸면 됩니다.

```bash
export ANTHROPIC_DEFAULT_OPUS_MODEL="$ANTHROPIC_MODEL"
export ANTHROPIC_DEFAULT_SONNET_MODEL="$ANTHROPIC_MODEL"
export ANTHROPIC_DEFAULT_HAIKU_MODEL="$ANTHROPIC_MODEL"
claude --model "$ANTHROPIC_MODEL"
```

민감한 정보가 없는 짧은 프롬프트를 보낸 뒤, /status를 입력해 어느 서비스에 연결됐는지 보고 그 서비스의 사용 기록에도 요청이 남았는지 확인하세요. 연결이 된다고 해서 도구까지 제대로 동작하는 것은 아니므로, 테스트용 저장소에서 간단한 코드 수정도 시켜 보세요. /status에 다른 서비스가 나오면 이전 변수를 지우고 설정을 다시 적용하면 됩니다.

### 키를 저장하지 않는 settings.json 예제

터미널에서 ZenMux 연결이 잘 되는 것을 확인했다면, 주소와 모델 설정을 ~/.claude/settings.json에 저장해 둘 수 있습니다. 기존 파일이 있으면 아래 내용을 합치세요. 키는 이 파일에 넣지 말고 계속 ANTHROPIC_AUTH_TOKEN 환경 변수로 전달하세요.

```json
{
  "model": "claude-sonnet-5-5",
  "env": {
    "ANTHROPIC_BASE_URL": "https://zenmux.ai/api/anthropic",
    "ANTHROPIC_API_KEY": "",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "claude-sonnet-5-5",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "claude-sonnet-5-5",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "claude-sonnet-5-5"
  }
}
```

env에 적은 값은 문자열 그대로 쓰이므로, $ZENMUX_API_KEY라고 적어도 실제 키로 바뀌지 않습니다. 이 파일은 내 모든 프로젝트에 적용되며, VS Code 편집기 설정은 형식이 다릅니다. ZenMux는 처음 로그인하거나 다시 로그인할 때 셸 환경 변수를 쓰도록 권장하므로, 파일 설정만 믿고 쓰기 전에 /status로 실제 적용된 설정을 확인하세요. 서비스를 바꿀 때는 사용자 설정, 프로젝트 설정, 관리형 설정도 함께 살펴보세요.

### 자주 나오는 오류와 해결 방법

| 증상 | 확인할 것 | 해결 방법 |
|---|---|---|
| 401 또는 잘못된 API 키 | 키를 발급한 서비스, 키 상태, 인증 헤더 | 주소와 같은 서비스에서 발급한 Bearer 토큰이나 API 키로 교체 |
| 404 또는 모델을 찾을 수 없음 | 주소, 정확한 모델 ID, 접근 권한 | 주소나 모델 이름 수정, LiteLLM은 model_name과 똑같이 입력 |
| Bedrock AccessDenied 또는 자격 증명 만료 | SSO 세션, 리전, IAM | AWS SSO에 다시 로그인, 모델 호출과 추론 프로필 권한 추가 |
| Vertex 권한 또는 인증 정보 오류 | ADC, 프로젝트, API, 리전, 모델 접근 권한 | ADC로 다시 로그인, 프로젝트 권한이나 리전 수정 |
| 429 또는 예산 소진 | 키를 발급한 서비스의 잔액, 예산, 요청 한도 | 잔액을 충전하거나 한도를 높이거나 요청량을 줄이고, 재시도 횟수도 제한 |
| CLI는 되는데 편집기에서는 실패 | 편집기가 환경 변수를 읽는지 여부 | 편집기 확장 프로그램이 읽을 수 있는 곳에 변수를 설정하고 다시 실행 |

키, 주소, 모델 이름은 모두 같은 서비스의 것으로 설정하고, /status와 그 서비스의 사용 기록에서 실제로 연결된 곳을 확인하세요. Claude만 쓴다면 Anthropic 키로 직접 연결하는 방법이 가장 간단하고, AWS나 Google Cloud로 구매하는 회사는 Bedrock이나 Vertex AI를 그대로 쓰면 됩니다. Claude Code와 다른 모델을 함께 쓰는 팀에는 ZenMux가 더 알맞습니다. 환경 변수 네 개로 연결되고, Sonnet 5.5는 Anthropic과 같은 가격이며, GPT·Gemini·DeepSeek 요금도 한 청구서에 모입니다. 연결 방식별 자세한 비교는 [Claude Code API 제공업체 가이드](https://zenmux.ai/blog/claude-code-api-providers)에서 확인할 수 있습니다.
