---
description: Connect ZenMux models to the WorkBuddy desktop app using OpenAI Chat Completions or Responses.
---

# Use ZenMux with WorkBuddy

The WorkBuddy desktop app’s Custom provider form supports OpenAI Chat Completions and OpenAI Responses for ZenMux. The **Custom Protocol** switch only controls how WorkBuddy handles the request URL. To use Claude, choose a Claude model that supports Chat Completions from the ZenMux model catalog, use the API URL below, and enter the model’s full slug.

## Prerequisites

- Install the [WorkBuddy desktop app](https://www.workbuddy.cn/).
- Get an API key from the [ZenMux console](https://zenmux.ai/settings/keys) and confirm it has available quota.
- Choose a model that supports your chosen protocol from the [ZenMux model catalog](https://zenmux.ai/models) and copy its full slug, such as `openai/gpt-5`. For tasks such as working with files, choose a model that supports tool calling.

## Add a model

1. In WorkBuddy, open the profile menu, go to **System Settings → Model**, and select **Add Model**.
2. Choose **Custom** and enter the following values.

   | Setting | Chat Completions | OpenAI Responses |
   | --- | --- | --- |
   | API URL | `https://zenmux.ai/api/v1/chat/completions` | `https://zenmux.ai/api/v1/responses` |
   | API Key | Your ZenMux API key | Your ZenMux API key |
   | Example model | `anthropic/claude-sonnet-4.6` | `openai/gpt-5` |
   | **OpenAI Responses API** | Off | On |
   | **Custom Protocol** | Off | Off |

   ![Chat Completions setup with OpenAI Responses API unchecked](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/StOoG3J/chat-completions-en.jpg)

   ![Responses setup with OpenAI Responses API checked](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/SwEghmn/responses-en.jpg)

3. Set the protocol in **Advanced Settings** as shown above. If your version does not show **OpenAI Responses API**, use the Chat Completions configuration. Set options such as **Tool Calling** and **Image Input** according to the model’s supported capabilities, then save the configuration.
4. Select **Test Connection** in the model settings. Once the test succeeds, start a new task, select the model you added in the conversation’s model picker, and send “Reply only with OK” to confirm you receive a reply. To verify both protocols, add and test each model separately, then select each in the conversation picker.

## Optional request headers

Add `X-Title: workbuddy` to identify WorkBuddy traffic in ZenMux. On WorkBuddy versions that read `CODEBUDDY_CUSTOM_HEADERS`, set it in `settings.json` in the user configuration directory. This example includes both the client identifier and the Claude caching header.

```json
{
  "env": {
    "CODEBUDDY_CUSTOM_HEADERS": "X-Title: workbuddy\nX-ZenMux-Prompt-Cache: on"
  }
}
```

Merge this field into your existing `env` settings. It applies to WorkBuddy model requests. If you only need the client identifier, set the value to `X-Title: workbuddy`. If the change does not take effect, restart WorkBuddy and send another test message.

## FAQ

### Which models support `X-ZenMux-Prompt-Cache: on`?

This header **only applies to Anthropic Claude models**. Setting it on Chat Completions requests for other providers’ models does not enable ZenMux automatic prompt caching. ZenMux can add a five-minute cache breakpoint to Claude requests sent through Chat Completions. This feature is off by default and requires the `X-ZenMux-Prompt-Cache: on` request header. WorkBuddy’s public model settings guide does not list an option for custom headers. If a request carries neither the header nor a cache marker, ZenMux leaves it without a breakpoint. See [Prompt Caching](/guide/advanced/prompt-cache).

## Troubleshooting

- **Unauthorized**. Confirm the key is from ZenMux and is active. Check for extra spaces or line breaks.
- **Endpoint or model not found**. Check that the API URL matches the **OpenAI Responses API** switch and the model name includes the full provider prefix, such as `openai/`.
- **Chat works, but tool calls or image inputs fail**. Check whether the model supports the feature, verify the corresponding option in WorkBuddy, and test it with a task that uses the feature.

For more details about the settings, see the [WorkBuddy model configuration guide](https://www.workbuddy.ai/docs/zh/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Model-Configuration) (Chinese).
