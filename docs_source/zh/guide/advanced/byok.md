---
head:
  - - meta
    - name: description
      content: 自带密钥（BYOK）
  - - meta
    - name: keywords
      content: Zenmux, guide, tutorial, BYOK, bring your own key, 自带密钥, provider key, API key, routing, fallback
---

# 自带密钥（BYOK）

BYOK（Bring Your Own Key）允许您把自己在模型供应商（OpenAI、Anthropic、Azure、Google Vertex 等）的 API Key 添加到 ZenMux。您仍然调用同一套 ZenMux API，ZenMux 会按您的配置，在使用自有的供应商通道（ZenMux endpoints）之前或之后改用您的 Key 处理请求，并自动兜底。

::: tip 典型场景

- **使用自己的额度或折扣**：请求走您已经付费的供应商账号。
- **扩充容量**：把您的 Key 设为兜底，在 ZenMux 某个供应商容量紧张时接上。
- **专属资源**：路由到您自己的 Azure / Amazon Bedrock 部署，或您自己的 Google Cloud 项目。
:::

## 在哪里配置

在控制台进入 **API Keys**，选择 **BYOK** 标签页（[zenmux.ai/platform/api-keys?tab=byok](https://zenmux.ai/platform/api-keys?tab=byok)）。页面列出所有支持 BYOK 的供应商，已添加 Key 的供应商会显示 Key 的数量。

![BYOK 供应商列表](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/NrVsK2B/byok-provider-list.png)

点击某个供应商，进入它的 Key 管理页。页面分为两组：

- **Prioritized（优先）**：按顺序尝试，在回落到 ZenMux 自有通道**之前**使用。
- **Fallback（兜底）**：在尝试过 ZenMux 自有通道**之后**才按顺序使用。

![供应商的 Key 列表](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/N6remam/byok-provider-detail.png)

点击 **View supported models** 可以查看该供应商支持的模型。每一组中：

- 每个 Key 右侧的开关用于启用或停用（停用的 Key 会保留，但不会被使用）；
- 拖动左侧的拖拽手柄，可以调整 Key 的尝试顺序；
- 点击编辑图标可以修改 Key，或在编辑弹窗中 **Delete**（删除）。

## 添加 Key

在 **Prioritized** 或 **Fallback** 分组中点击 **+ Add Key**，所在分组决定这个 Key 何时被使用。

![添加 BYOK Key](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/229LSGF/byok-add-key.png)

| 设置 | 说明 |
| --- | --- |
| Name | 可选，用于区分不同的 Key。 |
| API Key | 供应商的凭证。部分供应商需要额外信息，见 [Key 格式](#key-格式)。 |
| Always use for this provider | 该供应商不再回落到 ZenMux 自有通道，对 Prioritized 的 Key 生效。见 [始终使用自己的 Key](#始终使用自己的-key)。 |
| Models | 此 Key 服务哪些模型。默认 **All**（全部），可以指定部分模型。 |
| API Keys | 此 Key 对哪些 ZenMux API Key 生效。默认 **All**（全部），可以指定部分 API Key（或 **Subscription**，即订阅）。 |

点击 **Save** 保存。

### 测试 Key

保存前，点击 **Test**，在 **Select model to test** 中选择一个模型，再点击 **Run Test**。ZenMux 会用这个 Key 向供应商发送一次小请求并显示结果，例如 **Test passed**。供应商拒绝该 Key，或 Key 格式不正确时，测试会失败。

![测试 BYOK Key](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/IvkvFvJ/byok-test-key.png)

::: tip
建议每个 Key 添加后都测试一次。请求时，未开启 **Always use for this provider** 的无效 Key 会被静默跳过（见 [无效的 Key](#无效的-key)），否则 Key 失效了也不容易发现。
:::

## 请求如何使用您的 Key

对每个可以服务所请求模型的供应商，ZenMux 按以下顺序尝试凭证：

1. 您在该供应商的 **Prioritized** Key，按列表顺序
2. ZenMux 在该供应商的自有通道
3. 您在该供应商的 **Fallback** Key，按列表顺序

只有启用、且 **Models** 和 **API Keys** 设置都匹配本次请求的 Key 才会参与。供应商的选择方式不变：仍由 [供应商路由](./provider-routing.md) 决定尝试哪些供应商以及先后顺序，BYOK 只改变每个供应商使用的凭证。主模型失败而改用 [兜底模型](./fallback.md) 时，您的 Key 同样按上述规则作用于兜底模型。

按量付费（PAYG）和订阅制的 API Key 发起的请求都支持 BYOK。

### 始终使用自己的 Key

某个 Prioritized Key 开启 **Always use for this provider** 后，发往该供应商的请求只使用您的 Key（先 Prioritized，再 Fallback），不会使用 ZenMux 自有通道。其它供应商不受影响。

- 您的 Key 在上游失败（限流、故障等）时，请求会换到您的路由允许的下一个供应商；没有可用供应商时请求失败。不会在该供应商下改用 ZenMux 自有通道重试。
- 如果这样的 Key 无效（完全无法使用），请求会直接返回 HTTP 400 `Invalid BYOK key.`。

### 无效的 Key

完全无法使用的 Key（例如已被吊销、是为其它账号保存的，或者配置的 Base URL 不在允许范围内）会被跳过，请求由您的其它 Key 或 ZenMux 自有通道处理。只有开启了 **Always use for this provider** 的 Key 才会因此报错（见上文）。

### 视频生成

异步视频生成任务会用提交任务时的同一个 Key 查询结果，请在任务完成前保持该 Key 有效。

## Key 格式

大多数供应商只需要填写其 API Key。少数供应商需要更多信息：

### Azure 与 Amazon Bedrock

除 **API Key** 外，还需要填写您自己资源的 **Base URL**，请求才会发往您的部署。

![Azure BYOK Key](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/q0TXzZe/byok-azure-key.png)

出于安全考虑，Base URL 必须是供应商官方域名下的 `https://` 地址，且不能包含端口、查询参数、片段或用户名密码：

| 供应商 | 允许的域名 |
| --- | --- |
| Azure | `<resource>.openai.azure.com`、`<resource>.cognitiveservices.azure.com`、`<resource>.services.ai.azure.com` |
| Amazon Bedrock | `bedrock-runtime.<region>.amazonaws.com`、`bedrock-runtime-fips.<region>.amazonaws.com` |

可以带路径，例如 `https://my-resource.openai.azure.com/openai`。

### Google Vertex

在 **Service Account JSON** 中粘贴一个可在您的项目中调用 Vertex AI 的 Google Cloud **服务账号** JSON 密钥。

![Google Vertex BYOK Key](https://cdn.marmot-cloud.com/storage/zenmux/2026/12/16/XfvrYPz/byok-vertex-key.png)

- `project_id` 必填，且必须是合法的 Google Cloud 项目 ID。
- 只会使用 `type`、`project_id`、`private_key_id`、`private_key`、`client_email` 和 `client_id`，JSON 中的其它字段会被忽略。

## 计费

由您的 Key 处理的请求，用量由供应商直接向您的供应商账号计费。ZenMux 对 BYOK 请求收取平台服务费，目前费率为 **0%**，即由您的 Key 处理的请求在 ZenMux 侧不产生费用。

由 ZenMux 自有通道处理的请求（例如 Prioritized Key 失败后回落到自有通道）照常计费。

## 安全

- Key 在保存时即被加密，之后不会再以明文显示，控制台只展示脱敏后的内容。
- ZenMux 只会把您的 Key 发送到该供应商的官方地址，或您配置的、位于上述允许域名内的 Base URL。

## 查看 BYOK 用量

在 [请求日志](https://zenmux.ai/platform/logs) 中，每个请求的 `byok` 字段表示它是否由您的 Key 处理（`true`）还是由 ZenMux 自有通道处理（`false`）。

## 常见问题

### 为什么我的 Key 没有被使用？

请检查：

- Key 在列表中是否已启用；
- **Models** 设置是否包含所请求的模型，**API Keys** 设置是否包含您调用时使用的 API Key；
- Key 能否通过 **Test**（未开启 **Always use for this provider** 的无效 Key 会被跳过）；
- 该供应商是否支持这个模型（见 **View supported models**），并且被您的 [供应商路由](./provider-routing.md) 允许。

### 使用 BYOK 需要改调用方式吗？

不需要。您仍然用同一个 ZenMux API Key 调用相同的 ZenMux 接口，变化的只是上游使用的凭证。
