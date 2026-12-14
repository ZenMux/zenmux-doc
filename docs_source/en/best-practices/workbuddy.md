---
description: Connect ZenMux models to the WorkBuddy desktop app using OpenAI Chat Completions or Responses.
---

# Use ZenMux with WorkBuddy

**Use OpenAI Responses API by default** when connecting WorkBuddy to ZenMux, for example with `openai/gpt-5`. Models with implicit prompt caching automatically cache eligible repeated input prefixes without extra headers. Use the Chat Completions configuration below if your model or WorkBuddy version only supports it. See [Prompt Caching](/guide/advanced/prompt-cache).

## Prerequisites

- Install the [WorkBuddy desktop app](https://www.workbuddy.cn/).
- Get an API key from the [ZenMux console](https://zenmux.ai/settings/keys) and confirm it has available quota.
- Choose a model that supports your chosen protocol from the [ZenMux model catalog](https://zenmux.ai/models) and copy its full slug, such as `openai/gpt-5`. For tasks such as working with files, choose a model that supports tool calling.

## Open the Add Model dialog

1. In the WorkBuddy main window, click your **profile avatar in the bottom-left corner** and choose **Settings**.
2. Select **Models** in the settings sidebar. In the **Custom Models** section, click **Add Model** in the upper-right corner.

   ![WorkBuddy Models settings showing the Add Model button in the Custom Models section](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/LXhodjY/add-model-en.jpg)

3. In the dialog, open **Provider** and choose **Custom** under **Other**. The dialog then shows the **Endpoint**, **API Key**, and **Model Name** fields shown in the screenshots below.

## Configure and test a model

1. In the Add Model dialog, enter the values for your chosen protocol.

   | Setting | OpenAI Responses (recommended) | Chat Completions |
   | --- | --- | --- |
   | API URL | `https://zenmux.ai/api/v1/responses` | `https://zenmux.ai/api/v1/chat/completions` |
   | API Key | Your ZenMux API key | Your ZenMux API key |
   | Example model | `openai/gpt-5` | `anthropic/claude-sonnet-4.6` |
   | **OpenAI Responses API** | On | Off |
   | **Custom Protocol** | Off | Off |

   ![Responses setup with OpenAI Responses API checked](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/SwEghmn/responses-en.jpg)

   ![Chat Completions setup with OpenAI Responses API unchecked](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/StOoG3J/chat-completions-en.jpg)

2. Set the protocol in **Advanced Settings** as shown above. If your version does not show **OpenAI Responses API**, use the Chat Completions configuration. Set options such as **Tool Calling** and **Image Input** according to the model’s supported capabilities, then save the configuration.
3. Select **Test Connection** in the model settings. Once the test succeeds, start a new task, select the model you added in the conversation’s model picker, and send “Reply only with OK” to confirm you receive a reply. To verify both protocols, add and test each model separately, then select each in the conversation picker.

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
