# OpenRouter Alternatives in 2026: Marketplace, BYOK and Self-Hosted LLM Gateways

English | [한국어](#ko)

If you’re switching from OpenRouter and want to use GPT and Claude with one API key and one prepaid balance, choose ZenMux Pay As You Go. To keep GPT charges on your existing OpenAI project, store the project key in Cloudflare AI Gateway or run LiteLLM yourself.

*Updated December 17, 2026.*

[LiteLLM configuration example](../../examples/blog/openrouter-alternatives-llm-gateways/)

## How the three gateways handle keys and billing

Each example sends `Reply with OK.` to GPT-5.4. The table compares the credentials and model name each client sends and identifies the account that pays for inference.

| Setup | Client credentials | Model in the request | Inference billed to |
|---|---|---|---|
| ZenMux model marketplace | ZenMux API key | `openai/gpt-5.4` | ZenMux Pay As You Go account |
| Cloudflare AI Gateway with BYOK | Gateway token and key alias | `gpt-5.4` | OpenAI project that issued the stored key |
| Self-hosted LiteLLM with BYOK | Local master key for this test | `review-model` | OpenAI project that issued the key passed to Docker |

With bring your own key (BYOK), the gateway forwards requests using an API key you obtained from the model provider. Cloudflare and LiteLLM both use BYOK here. Cloudflare runs the gateway and stores the key. With LiteLLM, you run the gateway in Docker and pass the key to the container through an environment variable.

You’ll need Bash, jq and a version of curl that supports `--fail-with-body`, plus Docker for the LiteLLM example. Load credentials from your secrets manager before making live calls, which can incur charges. Each example writes to `gpt.json`, so give each one its own directory.

## ZenMux model marketplace quickstart

Create a [Pay As You Go key](https://zenmux.ai/docs/guide/pay-as-you-go.html) in the ZenMux account that will cover both calls. If your organization pays, switch to the [organization account](https://zenmux.ai/docs/guide/organization.html) before creating the key. Load it into `ZENMUX_API_KEY` and check that it can access both models.

### First request with GPT-5.4

The `send_message` function takes a full ZenMux model ID. Pass `openai/gpt-5.4` for [GPT-5.4](https://zenmux.ai/openai/gpt-5.4) and save the Chat Completions response to `gpt.json`.

```bash
send_message() {
  local payload
  payload=$(jq -nc --arg m "$1" '{
    model:$m, messages:[{role:"user",content:"Reply with OK."}]
  }') || return 1
  curl -q -sS --fail-with-body https://zenmux.ai/api/v1/chat/completions \
    -H @- -H 'Content-Type: application/json' -d "$payload" \
    <<<"Authorization: Bearer ${ZENMUX_API_KEY:?Set ZENMUX_API_KEY}"
}

send_message openai/gpt-5.4 > gpt.json &&
  jq '.choices[0].message.content' gpt.json
```

The expected answer is `OK`. If the gateway returns an HTTP error, `--fail-with-body` preserves the error details in `gpt.json`. A connection failure can leave the file empty.

### Call Claude with the same key

In the same Bash session, pass the model ID for [Claude Sonnet 4.6](https://zenmux.ai/anthropic/claude-sonnet-4.6) to `send_message`. Save the reply in `claude.json` so you can inspect both responses together.

```bash
send_message anthropic/claude-sonnet-4.6 > claude.json &&
  jq '{model, answer: .choices[0].message.content, usage}' gpt.json claude.json
```

For each response, jq prints the returned model, the first answer and the token counts. GPT and Claude can split the same text into different tokens, so the input counts can differ.

Filter [Request Logs](https://zenmux.ai/docs/guide/observability/logs.html) by key and time to find both calls in the same account. Each entry shows which provider served the request, how many tokens went in and out and what the call cost. Enable [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) before testing to inspect the full requests and responses.

For an itemized charge, wait 3 to 5 minutes after the call and pass the `id` from its JSON file to [Get Generation](https://zenmux.ai/docs/api/platform/get-generation.html).

## Cloudflare AI Gateway with a stored OpenAI key

The application sends a Cloudflare token and a key alias, `testing`. Cloudflare looks up the OpenAI key under that alias and uses it to call GPT-5.4. OpenAI bills the project that issued the key.

### Set up the provider key

1. Create or select a Cloudflare AI Gateway with authentication enabled. You’ll need permission to create and deploy secrets in Secrets Store.
2. Under Provider Keys, select OpenAI and add a key from a project where you can view usage. Set the alias to `testing`.
3. Turn on Require provider credentials in the test gateway’s settings. This blocks fallback to Cloudflare’s Unified Billing when the gateway can’t find a suitable provider key.
4. Set `CF_ACCOUNT_ID` and `CF_GATEWAY_ID` to the account and gateway IDs. Load a token with AI Gateway Run permission into `CF_AIG_TOKEN`.

### Call the OpenAI endpoint

The `/openai/` segment of the URL selects the provider, so the model name in the body is `gpt-5.4`. The `cf-aig-byok-alias` header selects the stored key.

```bash
gateway="https://gateway.ai.cloudflare.com/v1"
gateway="$gateway/${CF_ACCOUNT_ID:?}/${CF_GATEWAY_ID:?}"
curl -q -sS --fail-with-body -o gpt.json \
  "$gateway/openai/chat/completions" \
  -H @- -H 'cf-aig-byok-alias: testing' \
  -H 'Content-Type: application/json' \
  -d '{"model":"gpt-5.4","messages":[
    {"role":"user","content":"Reply with OK."}
  ]}' <<<"cf-aig-authorization: Bearer ${CF_AIG_TOKEN:?}" &&
  jq '{model, answer: .choices[0].message.content}' gpt.json
```

In Provider Keys, check the status and last use time for `testing`, then look for the usage in the corresponding OpenAI project.

If the project shows no usage, check the URL. A Unified Billing endpoint such as `/ai/v1/chat/completions` looks for a stored key under `default` and ignores `testing`. With Require provider credentials enabled, a request without an applicable key returns HTTP `400` with Cloudflare error `2044`.

## Self-hosted LiteLLM gateway

The client sends `review-model` as the model name. LiteLLM maps that local alias to `openai/gpt-5.4` and reads the OpenAI project key from the container’s environment.

### Terminal 1. Start the gateway

Save this configuration as `litellm_config.yaml` in the directory where you’ll run Docker.

```yaml
model_list:
  - model_name: review-model
    litellm_params:
      model: openai/gpt-5.4
      api_key: os.environ/OPENAI_API_KEY
```

In the first terminal, use `export` to make `OPENAI_API_KEY` and `LITELLM_MASTER_KEY` available to Docker. Use a separate long random value starting with `sk-` for the master key. The command binds the gateway to `127.0.0.1` on port `4000`.

```bash
: "${OPENAI_API_KEY:?}" "${LITELLM_MASTER_KEY:?}"
docker run --rm --name local-model-test \
  -v "$PWD/litellm_config.yaml:/app/config.yaml:ro" \
  -e OPENAI_API_KEY -e LITELLM_MASTER_KEY \
  -p 127.0.0.1:4000:4000 \
  docker.litellm.ai/berriai/litellm:latest \
  --config /app/config.yaml
```

Docker passes both variables to the container. LiteLLM uses the master key to authenticate the local client and the OpenAI key to forward requests to GPT-5.4.

### Terminal 2. Send the request

Once the gateway is running, open a second terminal on the same machine. Load the same `LITELLM_MASTER_KEY` there. The OpenAI key stays in the first terminal and the container.

```bash
curl -q -sS --fail-with-body -o gpt.json \
  http://127.0.0.1:4000/v1/chat/completions \
  -H @- -H 'Content-Type: application/json' \
  -d '{"model":"review-model","messages":[
    {"role":"user","content":"Reply with OK."}
  ]}' <<<"Authorization: Bearer ${LITELLM_MASTER_KEY:?}" &&
  jq '{model, answer: .choices[0].message.content}' gpt.json
```

If LiteLLM can’t find `review-model`, check `model_name` in the mounted YAML file. If OpenAI rejects the forwarded request, check the container’s `OPENAI_API_KEY` and the project’s access to GPT-5.4.

This setup loads the model list from YAML and runs without a database. LiteLLM uses a database to store model configurations, issue virtual keys and track spending. The proxy reads that spending history to enforce the global budget set by `litellm_settings.max_budget`.

For this local test, keep the master key on the host machine. Stop the container with `docker stop local-model-test`.

## Check the response after switching gateways

An OpenRouter client that uses Chat Completions can keep the same `messages` array for these examples. Update the endpoint, credentials and model name together. Run this command in each example’s directory to compare the saved responses.

```bash
jq '{
  model,
  text: .choices[0].message.content,
  stop: .choices[0].finish_reason,
  input: .usage.prompt_tokens,
  output: .usage.completion_tokens
}' gpt.json
```

- `model` identifies the model in the response. For a LiteLLM alias, check the active YAML mapping to see which model the alias points to.
- `text` contains the first answer. An HTTP 200 response with an empty answer fails this test.
- `stop` contains the finish reason. A value of `length` means the model reached a token limit. Check the output limit and remaining context space.
- `input` and `output` give the token counts when the response includes usage data. Look up the charge in the billing account listed in the table.

### Validate a saved reply with jq

Use `jq -e` to check two conditions in `gpt.json`. The reply must match `OK` exactly and the finish reason must be `stop`. You can rerun this check locally without another API call.

```bash
jq -e '
  .choices[0] |
  (.message.content == "OK" and .finish_reason == "stop")
' gpt.json
```

A reply of `OK.` fails because of the period. If your app accepts either form, change the text comparison to `(.message.content == "OK" or .message.content == "OK.")`. If the file contains an API error, inspect `.error` before retrying.

To test both outcomes locally, run the example below once, then replace `OK` with `OK.` in the sample JSON and run it again.

```bash
printf '%s\n' '{"choices":[{"message":{"content":"OK"},"finish_reason":"stop"}]}' |
  jq -e '.choices[0] | (.message.content == "OK" and .finish_reason == "stop")'
```

The original example prints `true` and exits with status `0`. With the extra period it prints `false` and exits with status `1`. A shell script can use that status to decide whether to process the reply.

### Tool calls and rollback

If the app uses tools, replay a read-only tool request before switching traffic. Compare the function name and arguments the new gateway returns with what the client expects.

To roll back, restore the previous URL, credentials and model mapping together. Changing the URL alone could send the new key to the old gateway.

## Summary

On ZenMux, you can switch from GPT-5.4 to Claude Sonnet 4.6 by changing the model ID you pass to `send_message`. The endpoint, API key and prepaid balance stay the same. In both BYOK examples, OpenAI bills your existing project for GPT. To add Claude to either setup, you’ll need credentials from a provider that offers Claude.

## FAQ

### Can I use my OpenRouter key with ZenMux?

No. Create a key in the ZenMux account that will pay for the calls and switch keys when you change the endpoint.

### Can GPT and Claude share one API endpoint?

Yes. ZenMux accepts both requests at `/api/v1/chat/completions`. The `model` field selects which model answers.

### Does BYOK require sending the provider key with every client request?

No. In the Cloudflare example the client sends a gateway token and the alias `testing`. The gateway retrieves the OpenAI key from Secrets Store.

### Does a local gateway keep prompts on my machine?

No. In this setup LiteLLM runs locally and forwards the prompt to OpenAI, where GPT-5.4 processes it.

### Why does the LiteLLM example use a master key?

The master key authenticates the local client without a database. LiteLLM needs a database to issue separate virtual keys to applications.

### Can a self-hosted gateway also use BYOK?

Yes. In the LiteLLM example you run the gateway and supply the OpenAI project key. OpenAI bills that project for inference.

---

<a id="ko"></a>

## 오픈라우터(OpenRouter) 대안 비교(2026): 모델 마켓플레이스, BYOK, 자체 호스팅 LLM 게이트웨이

오픈라우터(OpenRouter)에서 다른 서비스로 옮길 때 GPT와 Claude를 하나의 API 키로 호출하고 같은 선불 잔액으로 결제하려면 ZenMux Pay As You Go를 추천합니다. GPT 사용료를 기존 OpenAI 프로젝트에 계속 청구하려면 프로젝트 키를 Cloudflare AI Gateway에 등록하거나 LiteLLM을 직접 운영할 수 있습니다.

*2026년 12월 17일 업데이트*

[LiteLLM 설정 예제](../../examples/blog/openrouter-alternatives-llm-gateways/)

### 세 게이트웨이의 API 키 관리와 요금 청구 방식

세 예제 모두 GPT-5.4에 “`Reply with OK.`”라는 프롬프트를 보냅니다. 아래 표에서 클라이언트가 보내는 인증 정보와 모델명, 추론 요금이 청구되는 계정을 비교할 수 있습니다.

| 연동 방식 | 클라이언트 인증 정보 | 요청에 쓰는 모델명 | 추론 요금 청구처 |
|---|---|---|---|
| ZenMux 모델 마켓플레이스 | ZenMux API 키 | `openai/gpt-5.4` | ZenMux Pay As You Go 계정 |
| Cloudflare AI Gateway (BYOK) | 게이트웨이 토큰과 키 별칭 | `gpt-5.4` | 게이트웨이에 등록한 키를 발급한 OpenAI 프로젝트 |
| 자체 호스팅 LiteLLM (BYOK) | 로컬 테스트용 마스터 키 | `review-model` | 컨테이너에 전달한 키를 발급한 OpenAI 프로젝트 |

BYOK(Bring Your Own Key)는 게이트웨이가 모델 프로바이더의 API를 호출할 때 사용자가 발급받은 키를 쓰는 방식입니다. 아래 Cloudflare와 LiteLLM 예제는 모두 BYOK 방식입니다. Cloudflare는 게이트웨이를 운영하고 키도 보관합니다. LiteLLM 예제에서는 사용자가 Docker로 게이트웨이를 직접 실행하고 환경 변수로 컨테이너에 키를 전달합니다.

Bash, jq, 그리고 `--fail-with-body` 옵션을 지원하는 curl을 준비합니다. LiteLLM 예제에는 Docker도 필요합니다. 인증 정보는 시크릿 관리 도구에서 불러옵니다. 실제로 모델을 호출하면 비용이 발생할 수 있습니다. 세 예제 모두 응답을 `gpt.json`에 저장하므로 예제별로 디렉터리를 따로 만듭니다.

### ZenMux 모델 마켓플레이스 시작하기

두 요청의 요금을 결제할 ZenMux 계정에서 [Pay As You Go 키](https://zenmux.ai/docs/guide/pay-as-you-go.html)를 만듭니다. 조직에서 비용을 부담한다면 먼저 [조직 계정](https://zenmux.ai/docs/guide/organization.html)으로 전환한 뒤 키를 만듭니다. 키를 `ZENMUX_API_KEY`에 설정하고 두 모델 모두 호출할 수 있는지 확인합니다.

#### GPT-5.4에 첫 요청 보내기

`send_message` 함수의 인수로 ZenMux 모델 ID 전체를 전달합니다. [GPT-5.4](https://zenmux.ai/openai/gpt-5.4)를 호출할 때는 `openai/gpt-5.4`를 지정하고 Chat Completions 응답을 `gpt.json`에 저장합니다.

```bash
send_message() {
  local payload
  payload=$(jq -nc --arg m "$1" '{
    model:$m, messages:[{role:"user",content:"Reply with OK."}]
  }') || return 1
  curl -q -sS --fail-with-body https://zenmux.ai/api/v1/chat/completions \
    -H @- -H 'Content-Type: application/json' -d "$payload" \
    <<<"Authorization: Bearer ${ZENMUX_API_KEY:?Set ZENMUX_API_KEY}"
}

send_message openai/gpt-5.4 > gpt.json &&
  jq '.choices[0].message.content' gpt.json
```

예상 답변은 `OK`입니다. 게이트웨이가 HTTP 오류를 반환하면 `--fail-with-body` 옵션을 사용했으므로 `gpt.json`에서 오류 내용을 확인할 수 있습니다. 연결 자체가 실패하면 파일이 비어 있을 수 있습니다.

#### 같은 키로 Claude 호출하기

같은 Bash 세션에서 [Claude Sonnet 4.6](https://zenmux.ai/anthropic/claude-sonnet-4.6)의 모델 ID를 `send_message`에 전달합니다. 두 응답을 함께 살펴볼 수 있도록 이번 응답은 `claude.json`에 저장합니다.

```bash
send_message anthropic/claude-sonnet-4.6 > claude.json &&
  jq '{model, answer: .choices[0].message.content, usage}' gpt.json claude.json
```

jq는 각 응답에 기록된 모델명, 첫 번째 답변과 토큰 수를 차례로 출력합니다. GPT와 Claude는 같은 문장도 서로 다르게 나누기 때문에 입력 토큰 수가 다를 수 있습니다.

[요청 로그](https://zenmux.ai/docs/guide/observability/logs.html)에서 API 키와 시간대로 두 요청을 찾습니다. 같은 계정에서 요청별로 프로바이더, 입출력 토큰 수와 비용을 확인할 수 있습니다. 테스트 전에 [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html)를 켜 두면 요청과 응답의 전체 내용도 볼 수 있습니다.

요금 세부 내역을 보려면 요청이 완료된 후 3~5분 정도 기다렸다가 해당 JSON 파일의 `id`로 [Get Generation](https://zenmux.ai/docs/api/platform/get-generation.html)을 호출합니다.

### Cloudflare AI Gateway에 OpenAI 키 등록하기

애플리케이션이 Cloudflare 토큰과 키 별칭 `testing`을 보내면 Cloudflare는 이 별칭으로 등록된 OpenAI 키를 찾아 GPT-5.4를 호출합니다. 요금은 해당 키를 발급한 OpenAI 프로젝트에 청구됩니다.

#### 프로바이더 키 설정

1. 인증이 활성화된 Cloudflare AI Gateway를 만들거나 기존 게이트웨이를 선택합니다. Secrets Store에서 시크릿을 만들고 배포할 권한이 필요합니다.
2. Provider Keys에서 OpenAI를 선택합니다. 사용량을 조회할 수 있는 프로젝트의 키를 등록하고 별칭을 `testing`으로 지정합니다.
3. 테스트 게이트웨이 설정에서 Require provider credentials를 켭니다. 그러면 게이트웨이가 사용할 프로바이더 키를 찾지 못해도 Cloudflare의 Unified Billing으로 전환되지 않습니다.
4. 계정 ID는 `CF_ACCOUNT_ID`에, 게이트웨이 ID는 `CF_GATEWAY_ID`에 설정합니다. `CF_AIG_TOKEN`에는 AI Gateway Run 권한이 있는 토큰을 넣습니다.

#### OpenAI 전용 엔드포인트 호출하기

URL의 `/openai/` 부분에서 프로바이더를 지정하므로 요청 본문의 모델명은 `gpt-5.4`입니다. `cf-aig-byok-alias` 헤더로 등록된 키를 선택합니다.

```bash
gateway="https://gateway.ai.cloudflare.com/v1"
gateway="$gateway/${CF_ACCOUNT_ID:?}/${CF_GATEWAY_ID:?}"
curl -q -sS --fail-with-body -o gpt.json \
  "$gateway/openai/chat/completions" \
  -H @- -H 'cf-aig-byok-alias: testing' \
  -H 'Content-Type: application/json' \
  -d '{"model":"gpt-5.4","messages":[
    {"role":"user","content":"Reply with OK."}
  ]}' <<<"cf-aig-authorization: Bearer ${CF_AIG_TOKEN:?}" &&
  jq '{model, answer: .choices[0].message.content}' gpt.json
```

Provider Keys에서 `testing` 키의 상태와 마지막 사용 시각을 확인한 뒤 해당 OpenAI 프로젝트에서 사용량을 조회합니다.

프로젝트에 사용량이 잡히지 않으면 요청 URL을 확인합니다. `/ai/v1/chat/completions` 같은 Unified Billing 엔드포인트는 등록된 키를 찾을 때 `default` 별칭만 사용하므로 `testing` 키는 선택되지 않습니다. Require provider credentials가 켜져 있고 사용할 키가 없으면 Cloudflare는 HTTP `400`과 오류 코드 `2044`를 반환합니다.

### LiteLLM 게이트웨이 직접 운영하기

애플리케이션은 로컬 게이트웨이에 `review-model`이라는 별칭으로 요청을 보냅니다. LiteLLM은 이 별칭을 `openai/gpt-5.4`에 연결하고 컨테이너의 환경 변수에서 OpenAI 프로젝트 키를 읽습니다.

#### 터미널 1. 게이트웨이 시작

Docker를 실행할 디렉터리에 아래 설정을 `litellm_config.yaml`로 저장합니다.

```yaml
model_list:
  - model_name: review-model
    litellm_params:
      model: openai/gpt-5.4
      api_key: os.environ/OPENAI_API_KEY
```

첫 번째 터미널에서 `export` 명령으로 `OPENAI_API_KEY`와 `LITELLM_MASTER_KEY`를 환경 변수로 내보냅니다. 마스터 키는 `sk-`로 시작하는 긴 난수 문자열로 따로 만듭니다. 아래 명령은 게이트웨이를 `127.0.0.1`의 `4000`번 포트에 연결합니다.

```bash
: "${OPENAI_API_KEY:?}" "${LITELLM_MASTER_KEY:?}"
docker run --rm --name local-model-test \
  -v "$PWD/litellm_config.yaml:/app/config.yaml:ro" \
  -e OPENAI_API_KEY -e LITELLM_MASTER_KEY \
  -p 127.0.0.1:4000:4000 \
  docker.litellm.ai/berriai/litellm:latest \
  --config /app/config.yaml
```

Docker는 두 환경 변수를 컨테이너에 전달합니다. LiteLLM은 마스터 키로 로컬 클라이언트를 인증하고 OpenAI 키로 GPT-5.4를 호출합니다.

#### 터미널 2. 요청 보내기

게이트웨이가 시작되면 같은 컴퓨터에서 두 번째 터미널을 열고 첫 번째 터미널과 동일한 `LITELLM_MASTER_KEY`를 설정합니다. OpenAI 키는 첫 번째 터미널과 컨테이너에서만 사용합니다.

```bash
curl -q -sS --fail-with-body -o gpt.json \
  http://127.0.0.1:4000/v1/chat/completions \
  -H @- -H 'Content-Type: application/json' \
  -d '{"model":"review-model","messages":[
    {"role":"user","content":"Reply with OK."}
  ]}' <<<"Authorization: Bearer ${LITELLM_MASTER_KEY:?}" &&
  jq '{model, answer: .choices[0].message.content}' gpt.json
```

LiteLLM이 `review-model`을 찾지 못하면 마운트한 YAML 파일의 `model_name`을 확인합니다. OpenAI가 요청을 거부하면 컨테이너의 `OPENAI_API_KEY`와 해당 프로젝트의 GPT-5.4 접근 권한을 확인합니다.

이 예제에서는 데이터베이스 없이 YAML 파일에서 모델 목록을 읽습니다. LiteLLM은 데이터베이스에 모델 설정을 저장하고 가상 키를 관리하며 지출을 추적합니다. 전체 예산 한도인 `litellm_settings.max_budget`을 적용하려면 데이터베이스에서 누적 지출액을 조회해야 합니다.

이 테스트에서는 마스터 키를 로컬 컴퓨터에서만 사용합니다. 테스트가 끝나면 `docker stop local-model-test`를 실행해 컨테이너를 종료합니다.

### 게이트웨이 변경 후 응답 확인하기

OpenRouter에서 Chat Completions를 사용하던 클라이언트라면 기존 `messages` 배열을 그대로 쓸 수 있습니다. 엔드포인트와 인증 정보, 모델명을 함께 바꿉니다. 각 예제의 디렉터리에서 아래 명령을 실행해 저장한 응답을 비교합니다.

```bash
jq '{
  model,
  text: .choices[0].message.content,
  stop: .choices[0].finish_reason,
  input: .usage.prompt_tokens,
  output: .usage.completion_tokens
}' gpt.json
```

- `model`은 응답에 기록된 모델명입니다. LiteLLM 별칭을 사용했다면 현재 적용 중인 YAML 파일에서 별칭과 연결된 모델을 확인합니다.
- `text`에는 첫 번째 답변이 들어 있습니다. HTTP 상태 코드가 200이어도 답변이 비어 있으면 이 테스트를 통과하지 못합니다.
- `stop`은 생성이 끝난 이유를 나타냅니다. 값이 `length`이면 토큰 한도에 도달한 것이므로 출력 한도와 남은 컨텍스트 길이를 확인합니다.
- 응답에 사용량 정보가 있으면 `input`과 `output`에 각각 입력 토큰 수와 출력 토큰 수가 표시됩니다. 요금은 앞 표에 나온 계정에서 확인합니다.

#### jq로 저장된 응답 검증하기

`jq -e`로 `gpt.json`의 답변이 정확히 `OK`인지, 종료 사유가 `stop`인지 확인합니다. 이 검사는 로컬 파일을 읽으므로 다시 실행해도 API를 호출하지 않습니다.

```bash
jq -e '
  .choices[0] |
  (.message.content == "OK" and .finish_reason == "stop")
' gpt.json
```

답변이 `OK.`이면 끝에 마침표가 붙어 있어 검사를 통과하지 못합니다. 애플리케이션에서 두 형식을 모두 허용한다면 문자열 비교 조건을 `(.message.content == "OK" or .message.content == "OK.")`로 바꿉니다. 파일에 API 오류가 담겨 있다면 재시도 전에 `.error`를 확인합니다.

두 결과를 로컬에서 확인하려면 아래 명령을 한 번 실행한 뒤 예시 JSON의 `OK`를 `OK.`로 바꿔 다시 실행합니다.

```bash
printf '%s\n' '{"choices":[{"message":{"content":"OK"},"finish_reason":"stop"}]}' |
  jq -e '.choices[0] | (.message.content == "OK" and .finish_reason == "stop")'
```

처음에는 `true`가 출력되고 종료 코드는 `0`입니다. 마침표를 붙이면 `false`가 출력되고 종료 코드는 `1`로 바뀝니다. 셸 스크립트에서 이 종료 코드에 따라 응답을 처리할지 결정할 수 있습니다.

#### 도구 호출과 롤백

도구를 사용하는 애플리케이션이라면 트래픽을 전환하기 전에 읽기 전용 도구 호출 요청을 다시 보냅니다. 새 게이트웨이가 반환한 함수 이름과 인수가 클라이언트에서 기대하는 형식과 일치하는지 확인합니다.

롤백할 때는 기존 URL과 인증 정보, 모델 매핑을 함께 복원합니다. URL만 되돌리면 새 키가 이전 게이트웨이로 전송될 수 있습니다.

### 요약

ZenMux에서 GPT-5.4를 Claude Sonnet 4.6으로 바꾸려면 `send_message`에 전달하는 모델 ID만 변경하면 됩니다. 엔드포인트와 API 키, 선불 잔액은 그대로 사용합니다. 두 BYOK 예제에서는 GPT 사용료가 기존 OpenAI 프로젝트에 청구됩니다. 어느 쪽이든 Claude를 추가하려면 Claude를 지원하는 프로바이더의 인증 정보가 필요합니다.

### 자주 묻는 질문

#### OpenRouter 키를 ZenMux에서도 사용할 수 있나요?

아니요. 요금을 결제할 ZenMux 계정에서 새 키를 만든 뒤 엔드포인트를 변경할 때 키도 함께 교체합니다.

#### GPT와 Claude를 같은 API 엔드포인트에서 호출할 수 있나요?

네. ZenMux에서는 두 요청을 모두 `/api/v1/chat/completions`로 보내고 `model` 필드에 호출할 모델을 지정합니다.

#### BYOK를 쓰면 클라이언트가 요청할 때마다 프로바이더 키를 보내야 하나요?

아니요. Cloudflare 예제에서 클라이언트는 게이트웨이 토큰과 별칭 `testing`을 보냅니다. 게이트웨이가 Secrets Store에서 OpenAI 키를 가져옵니다.

#### 로컬 게이트웨이를 쓰면 프롬프트가 내 컴퓨터 안에서만 처리되나요?

아니요. 이 예제에서는 로컬에서 실행되는 LiteLLM이 외부 프로바이더인 OpenAI로 프롬프트를 보내고, OpenAI의 GPT-5.4가 요청을 처리합니다.

#### LiteLLM 예제에서는 왜 마스터 키를 사용하나요?

마스터 키를 사용하면 데이터베이스 없이 로컬 클라이언트를 인증할 수 있습니다. 애플리케이션별로 가상 키를 발급하려면 데이터베이스가 필요합니다.

#### 직접 운영하는 게이트웨이에서도 BYOK를 쓸 수 있나요?

네. LiteLLM 예제에서는 사용자가 게이트웨이를 직접 운영하고 OpenAI 프로젝트 키를 등록합니다. 추론 요금은 해당 프로젝트에 청구됩니다.
