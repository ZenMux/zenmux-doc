---
description: Install the ZenMux plugin for WorkBuddy, sign in with OAuth, and choose models in chat, or set up Responses and Chat Completions with an API key.
---

# Use ZenMux with WorkBuddy

Install the [WorkBuddy desktop app](https://www.workbuddy.cn/). You can sign in and select models with the [ZenMux plugin](#oauth-plugin). You can also [configure an API key](#api-key) manually.

## Sign in with the ZenMux plugin {#oauth-plugin}

The plugin uses browser-based OAuth, so you can sign in without copying an API key. On first sign-in, it adds the **three most recently published text models that support Responses**. You can change the list in chat.

### 1. Install the plugin

The installer uses WorkBuddy’s built-in `plugin-creator`, Python 3.9+, Node.js 22.6+, and npm. These steps were verified with WorkBuddy 5.13.1 on macOS.

Start a new task in WorkBuddy and send the following prompt. WorkBuddy follows the [installation instructions on GitHub](https://github.com/ZenMux/workbuddy-oauth#install-from-workbuddy) to build the plugin from source and register it in the local marketplace.

```text
Read the README at https://github.com/ZenMux/workbuddy-oauth and install and enable the ZenMux plugin on this computer. Keep my existing models and leave browser authorization to me.
```

The default base URL is `https://zenmux.ai/api/v1`. If ZenMux has provided a different endpoint, use the following prompt instead. Replace `<BASE_URL>` with the full HTTPS base URL ending in `/api/v1`.

```text
Read the README at https://github.com/ZenMux/workbuddy-oauth and install and enable the ZenMux plugin on this computer. Use <BASE_URL> as the base URL and pass it to the registration script with --base-url. Keep my existing models and leave browser authorization to me.
```

The plugin uses this URL for model discovery and inference. It exchanges and refreshes tokens on the same host. Browser authorization stays on `zenmux.ai`. Keep the `127.0.0.1` address in WorkBuddy’s model settings so requests reach the plugin’s local gateway.

Upgrades keep the selected base URL. To change it, repeat the installation prompt with the new URL, wait for the plugin to update, and send `Connect ZenMux` again.

### 2. Connect your account

1. Go to **Discover → Mine → Plugins → Created by me**. Check that **ZenMux** is enabled and click **Try it** on its detail page. You can also start a new task and select **+ → Plugins → ZenMux** at the bottom left of the prompt box.

   ![Select ZenMux from the Plugins menu in the WorkBuddy prompt box](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/49EaR6O/workbuddy-zenmux-menu-en.jpg)

2. With the plugin attached, send `Connect ZenMux`. Click the authorization link in the reply and approve access in a browser on the same computer.
3. Return to WorkBuddy and click the model name at the bottom right of the prompt box. Under **Custom Models**, select a model whose name starts with `ZenMux ·` and send “Reply only with OK” to verify the connection.

### 3. Choose chat models

Send `Choose ZenMux models` with the plugin attached. WorkBuddy opens the **ZenMux Model Settings** MCP App as an interactive card in the conversation.

![ZenMux model settings with search, selected models, and Save to WorkBuddy](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/gc4b10h/workbuddy-choose-models-en.jpg)

1. Search by name or model ID and check the models you want. Select **Selected** to review your choices. You can add up to 12 models.
2. Click **Save to WorkBuddy**. Once the card confirms the save, reopen the model picker to switch models. The plugin remembers your selection and keeps your manually added models.
3. To resume automatic selection, click **Restore defaults (latest 3)**, then save again.

If only the status tool appears after an upgrade, reopen WorkBuddy once the update finishes and start a new task. You can also ask for `Open ZenMux model settings in the browser` and follow the local link in the reply.

### 4. Generate images with ZenMux {#image-studio}

With ZenMux attached, send `Open ZenMux Image Studio` to open the drawing card in chat. You can also say `Use ZenMux to draw a paper boat` to prefill the prompt.

1. The card preselects the newest available text-to-image model until you choose a default. Click the model name to switch models. Click **Set as default** to remember your choice. This leaves your chat model unchanged.
2. Describe the image you want. To edit an image, click **Add reference** and describe your changes. Click **Compare models** to try the same prompt with up to three models and four images in total.
3. Check the image count and click **Generate**. Each model is billed according to usage. Click **Download** to keep a result or **Use as reference** to edit it.

## Configure an API key manually {#api-key}

**Use OpenAI Responses API by default**. Models with implicit prompt caching automatically cache eligible repeated input prefixes without extra headers. Use the Chat Completions configuration below if your model or WorkBuddy version only supports it. See [Prompt Caching](/guide/advanced/prompt-cache).

### Prerequisites

- Get an API key from the [ZenMux console](https://zenmux.ai/settings/keys) and confirm it has available quota.
- Choose a model that supports your chosen protocol from the [ZenMux model catalog](https://zenmux.ai/models) and copy its full slug, such as `openai/gpt-5`. For tasks such as working with files, choose a model that supports tool calling.

### Open the Add Model dialog

1. In the WorkBuddy main window, click your **profile avatar in the bottom-left corner** and choose **Settings**.
2. Select **Models** in the settings sidebar. In the **Custom Models** section, click **Add Model** in the upper-right corner.

   ![WorkBuddy Models settings showing the Add Model button in the Custom Models section](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/LXhodjY/add-model-en.jpg)

3. In the dialog, open **Provider** and choose **Custom** under **Other**. The dialog then shows the **Endpoint**, **API Key**, and **Model Name** fields shown in the screenshots below.

### Configure and test a model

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

### Optional request headers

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
