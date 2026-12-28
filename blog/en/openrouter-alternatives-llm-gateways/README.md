# OpenRouter Alternatives in 2026: Marketplace, BYOK and Self-Hosted LLM Gateways

English | [한국어](README.ko.md)

If you’re switching from OpenRouter and want to use GPT and Claude with one API key and one prepaid balance, choose ZenMux Pay As You Go. To keep GPT charges on your existing OpenAI project, store the project key in Cloudflare AI Gateway or run LiteLLM yourself.

*Updated December 17, 2026.*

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
