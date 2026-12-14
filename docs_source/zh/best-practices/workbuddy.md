---
description: 在 WorkBuddy 中安装 ZenMux 插件，通过 OAuth 登录并在聊天里选择模型，或使用 API Key 手动配置 Responses 和 Chat Completions。
---

# WorkBuddy 接入 ZenMux 指南

安装 [WorkBuddy 桌面端](https://www.workbuddy.cn/) 后，可以使用 [ZenMux 插件](#oauth-plugin) 登录并选择模型，也可以用 [API Key](#api-key) 手动配置接口。

## 使用 ZenMux 插件登录 {#oauth-plugin}

插件通过浏览器完成 OAuth 授权，无需复制 API Key。首次登录后，插件会按发布时间自动添加最新的 **3 个支持 Responses 的文本模型**。你可以随时在聊天里调整列表。

### 1. 安装插件

安装需要 WorkBuddy 内置的 `plugin-creator`、Python 3.9+、Node.js 22.6+ 和 npm。以下步骤已在 macOS 版 WorkBuddy 5.13.1 上验证。

在 WorkBuddy 桌面端新建任务，复制下面的提示词并发送。WorkBuddy 会按 [GitHub 仓库的安装说明](https://github.com/ZenMux/workbuddy-oauth#install-from-workbuddy) 从源码打包，并注册到本地插件市场。

```text
请阅读 https://github.com/ZenMux/workbuddy-oauth 的 README，在本机安装并启用「ZenMux」插件。保留现有模型配置，浏览器授权由我完成。
```

默认 Base URL 为 `https://zenmux.ai/api/v1`。如果你有 ZenMux 提供的其他接入地址，安装时用下面这段提示词，把 `<BASE_URL>` 替换为以 `/api/v1` 结尾的完整 HTTPS 地址。

```text
请阅读 https://github.com/ZenMux/workbuddy-oauth 的 README，在本机安装并启用「ZenMux」插件。安装时使用 Base URL <BASE_URL>，执行注册脚本时通过 --base-url 参数传入这个地址。保留现有模型配置，浏览器授权由我完成。
```

插件用该地址获取模型列表和发送推理请求，并在同一域名下换取和刷新令牌。浏览器授权页始终在 `zenmux.ai`。WorkBuddy 自定义模型中的 `127.0.0.1` 地址指向插件的本机网关，请保留它。

升级时插件会沿用已设置的地址。要更换地址，请在安装提示词中指定新地址，等插件更新后再发送 `连接 ZenMux`。

### 2. 连接账号

1. 打开 **发现 → 我的 → 插件 → 我创建的**，确认 **ZenMux** 已启用，点击插件详情页的 **去试试**。也可以在新建任务时点击输入框左下角的 **＋ → 插件 → ZenMux**。

   ![从 WorkBuddy 输入框的加号菜单选择 ZenMux](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/K0kVqUd/workbuddy-zenmux-menu.jpg)

2. 在带有插件标签的对话里发送 `连接 ZenMux`，点击回复中的 **授权 ZenMux**，在同一台电脑的浏览器里完成授权。
3. 回到 WorkBuddy，点击输入框右下角的模型名称。在 **自定义模型** 中选一个以 `ZenMux ·` 开头的模型，发送「只回复 OK」验证连接。

### 3. 选择对话模型

在带有 ZenMux 插件标签的对话里发送 `选择 ZenMux 模型`。WorkBuddy 会在对话中打开 **ZenMux 模型设置** 交互卡片（MCP App）。

![ZenMux 模型设置卡片中的模型搜索、已选列表和保存按钮](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/TR7I88N/workbuddy-choose-models.jpg)

1. 按模型名称或 ID 搜索，勾选要使用的模型。点击 **已选** 可查看当前列表，最多可选 12 个。
2. 点击 **保存到 WorkBuddy**。看到「已保存」后，重新打开模型选择器即可切换。插件会记住你的选择，保留手动添加的模型。
3. 如果想恢复自动选模，点击 **恢复默认（最新 3 个）**，再点击 **保存到 WorkBuddy**。

如果升级后只看到连接状态，等插件更新完成后重新打开 WorkBuddy，再新建任务。也可以发送 `打开浏览器版模型设置`，通过回复中的本机链接选模。

### 4. 用 ZenMux 画图 {#image-studio}

在带有 ZenMux 插件标签的对话里发送 `用 ZenMux 画图`，就能打开**绘图卡片**。也可以直接说 `用 ZenMux 画一只纸船`，让插件预填画面描述。

1. 卡片会预选最新可用的文生图模型。点击模型名可以换模型，点击**设为默认**可以记住选择。绘图模型和对话模型互不影响。
2. 输入画面描述。要改图，点击**添加参考图**并说明修改要求。要比较不同模型的效果，点击**添加对比模型**。一次最多选 3 个模型，合计最多生成 4 张图。
3. 核对张数，点击**生成图片**。每个模型按实际用量计费。生成后可以**下载**图片，或点击**用作参考图**继续修改。

## 使用 API Key 手动配置 {#api-key}

**推荐优先使用 OpenAI Responses API**。支持隐式提示词缓存的模型会自动缓存符合条件的重复输入前缀，无需额外配置请求头。如果模型或 WorkBuddy 版本只支持 Chat Completions，请使用下方的兼容配置。详见[提示词缓存](/zh/guide/advanced/prompt-cache)。

### 准备工作

- 在 [ZenMux 控制台](https://zenmux.ai/settings/keys) 获取 API Key，并确认该密钥有可用额度。
- 在 [ZenMux 模型列表](https://zenmux.ai/models) 中选择支持所用接口协议的模型，复制完整的模型 Slug，例如 `openai/gpt-5`。如果要用 WorkBuddy 执行文件处理等任务，请选择支持工具调用的模型。

### 打开「添加模型」弹窗

1. 打开 WorkBuddy，点击主窗口**左下角的账号头像**，在菜单中选择 **设置**。
2. 在设置窗口的左侧导航中选择 **模型**，然后点击「自定义模型」区域右上角的 **添加模型**。

   ![WorkBuddy 模型设置页，「自定义模型」区域右上角的「添加模型」按钮](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/14/qDHJrds/add-model.jpg)

3. 在弹窗顶部展开 **供应商**，在「其他」分组下选择 **自定义**。选择后，弹窗会显示下方截图中的 **接口地址**、**API Key** 和 **模型名称**。

### 配置并测试模型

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

### 可选请求头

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
