---
description: 在 WorkBuddy 桌面端通过 OpenAI Chat Completions 或 Responses 接入 ZenMux 模型。
---

# WorkBuddy 接入 ZenMux 指南

在 WorkBuddy 中接入 ZenMux，**推荐优先使用 OpenAI Responses API**，例如选择 `openai/gpt-5`。支持隐式提示词缓存的模型会自动缓存符合条件的重复输入前缀，无需额外配置请求头。如果模型或 WorkBuddy 版本只支持 Chat Completions，请使用下方的兼容配置。详见[提示词缓存](/zh/guide/advanced/prompt-cache)。

## 准备工作

- 安装 [WorkBuddy 桌面端](https://www.workbuddy.cn/)。
- 在 [ZenMux 控制台](https://zenmux.ai/settings/keys) 获取 API Key，并确认该密钥有可用额度。
- 在 [ZenMux 模型列表](https://zenmux.ai/models) 中选择支持所用接口协议的模型，复制完整的模型 Slug，例如 `openai/gpt-5`。如果要用 WorkBuddy 执行文件处理等任务，请选择支持工具调用的模型。

## 打开「添加模型」弹窗

1. 打开 WorkBuddy，点击主窗口**左下角的账号头像**，在菜单中选择 **设置**。
2. 在设置窗口的左侧导航中选择 **模型**，然后点击「自定义模型」区域右上角的 **添加模型**。

   ![WorkBuddy 模型设置页，「自定义模型」区域右上角的「添加模型」按钮](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/qDHJrds/add-model.jpg)

3. 在弹窗顶部展开 **供应商**，在「其他」分组下选择 **自定义**。选择后，弹窗会显示下方截图中的 **接口地址**、**API Key** 和 **模型名称**。

## 配置并测试模型

1. 在「添加模型」弹窗中，按所选协议填写以下配置。

   | 配置项 | OpenAI Responses（推荐） | Chat Completions |
   | --- | --- | --- |
   | 接口地址 | `https://zenmux.ai/api/v1/responses` | `https://zenmux.ai/api/v1/chat/completions` |
   | API Key | 你的 ZenMux API Key | 你的 ZenMux API Key |
   | 示例模型 | `openai/gpt-5` | `anthropic/claude-sonnet-4.6` |
   | **OpenAI Responses API** | 开启 | 关闭 |
   | **自定义协议** | 关闭 | 关闭 |

   ![Responses 配置，OpenAI Responses API 已勾选](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/1xnoK5d/responses.jpg)

   ![Chat Completions 配置，OpenAI Responses API 未勾选](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/wB45Gx3/chat-completions.jpg)

2. 在 **高级配置** 中按上表设置协议。若界面没有 **OpenAI Responses API** 选项，请使用 Chat Completions 配置。根据所选模型的实际能力设置 **工具调用** 和 **图片输入** 等选项，然后保存配置。
3. 在模型设置中点击 **测试连接**。测试通过后，新建任务，在对话的模型选择器中手动选中刚添加的模型，发送「只回复 OK」确认可以收到回复。要验证两种协议，请分别添加、测试并选择对应的模型。

## 可选请求头

如果要在 ZenMux 后台识别 WorkBuddy 流量，可以把 `X-Title: workbuddy` 加到请求头。支持读取 `CODEBUDDY_CUSTOM_HEADERS` 的 WorkBuddy 版本可以在用户配置目录的 `settings.json` 中设置。下例同时配置了客户端标识和 Claude 缓存请求头。

```json
{
  "env": {
    "CODEBUDDY_CUSTOM_HEADERS": "X-Title: workbuddy\nX-ZenMux-Prompt-Cache: on"
  }
}
```

将字段合并进现有的 `env`，保留其他设置。该配置作用于 WorkBuddy 的模型请求。只需要标识客户端时，将值设为 `X-Title: workbuddy` 即可。若设置没有生效，重启 WorkBuddy 后再发一条测试消息。

## 常见问题

### 哪些模型支持 `X-ZenMux-Prompt-Cache: on`？

这个请求头**仅对 Anthropic Claude 模型生效**。通过 Chat Completions 调用其他厂商的模型时，设置这个头不会开启 ZenMux 的自动提示词缓存。ZenMux 可以为通过 Chat Completions 调用的 Claude 请求自动添加 5 分钟缓存断点。此功能默认关闭，需随请求发送 `X-ZenMux-Prompt-Cache: on`。WorkBuddy 的公开模型配置说明未列出自定义请求头选项。若请求没有携带该头且没有缓存标记，ZenMux 不会自动添加断点。详见[提示词缓存](/zh/guide/advanced/prompt-cache)。

## 故障排除

- **提示未授权**：确认密钥来自 ZenMux，并检查密钥状态及复制时是否带入空格或换行。
- **提示接口或模型不存在**：核对接口地址是否与 **OpenAI Responses API** 开关匹配，并确认模型名称包含完整的提供商前缀，例如 `openai/`。
- **可以聊天，但工具调用或图片输入失败**：检查目标模型是否支持对应能力，核对 WorkBuddy 中的能力选项，再用相应任务验证。

更多界面说明见 [WorkBuddy 模型配置文档](https://www.workbuddy.ai/docs/zh/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Model-Configuration)。
