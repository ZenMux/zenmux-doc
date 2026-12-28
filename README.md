<div align="center">
  <img width="100%" src="https://cdn.marmot-cloud.com/storage/zenmux/2025/09/16/lAK3vlZ/banner.png" alt="ZenMux Banner" />

  <p>
    <a href="#readme">English</a> | <a href="./readme/README_cn.md">简体中文</a>
  </p>
</div>

# ZenMux Documentation Repository

A VitePress-based multilingual documentation site. This is the source repository for the [ZenMux official documentation](https://docs.zenmux.ai/).

## Quick Start

1. Install dependencies

```sh
pnpm install
```

2. Start local development server (hot reload)

```sh
pnpm run dev
```

3. Build for production (outputs to `docs/` directory)

```sh
pnpm run build
```

4. Preview the built site locally

```sh
pnpm run preview
```

## Writing Documentation

This project follows a **Chinese-first** workflow: content is written in Chinese first, then translated to English.

### AI-Powered Tools (Claude Code Skills)

Translation and optimization are handled by [Claude Code](https://claude.ai/code) skills — no manual scripts or API keys required. Simply open this repo in Claude Code and describe what you want:

**Translate Chinese docs to English:**

> "Translate `docs_source/zh/guide/quickstart.md` to English"
>
> "Translate all files in `docs_source/zh/best-practices/` to English"
>
> "Force re-translate `docs_source/zh/guide/intro.md`"

The skill handles path conversion (`zh/` → `en/`), skips already-translated files by default, and automatically updates both sidebar configs.

**Optimize Chinese documentation:**

> "Optimize `docs_source/zh/guide/quickstart.md`"
>
> "Polish this draft and save it to `docs_source/zh/guide/new-feature.md`"

The skill improves language clarity, structure, and VitePress syntax — no extra setup needed.

### Image Formatting

```sh
# Auto-format all images across the documentation
pnpm run format-images
```

## Directory Structure

```text
docs_source/                    # Documentation source
├── .vitepress/config.mts      # VitePress configuration
├── config.ts                  # Locale configuration hub
├── index.md                   # English home page
├── en/                        # English documentation
│   ├── config.ts              # English locale config
│   └── [content files]
├── zh/                        # Chinese documentation (source language)
│   ├── config.ts              # Chinese locale config
│   └── [content files]
└── public/                    # Static assets

.claude/
├── skills/
│   ├── translate-docs/        # Translation skill (zh → en)
│   └── optimize-chinese-docs/ # Chinese doc optimization skill
└── agents/                    # (reserved)

.prompts/                      # AI prompt templates
├── translation-zh-to-en.xml   # Translation guidelines
└── optimize-chinese-docs.xml  # Optimization guidelines

scripts/                       # Utility scripts
└── format-images.js           # Image formatting

docs/                          # Build output (GitHub Pages)
```

## Contributing

We welcome all contributions — whether it's fixing a typo, improving an explanation, or adding a brand-new guide. Please read our [Code of Conduct](CODE_OF_CONDUCT.md) before contributing. For detailed guidelines, see [CONTRIBUTING.md](CONTRIBUTING.md).

### Adding a New Document

1. **Write Chinese first** — create your file under `docs_source/zh/`, mirroring the structure you want in `docs_source/en/`.

2. **Update the sidebar** — add an entry to `docs_source/zh/config.ts`:
   ```ts
   { text: "My New Page", link: "/zh/guide/my-new-page" }
   ```

3. **Translate to English** — open Claude Code and say:
   > "Translate `docs_source/zh/guide/my-new-page.md` to English"

   The skill will create the English file and add the sidebar entry to `docs_source/en/config.ts` automatically.

4. **Open a pull request** against the `main` branch.

> **Tips:**
> - It is recommended to include a `title` field in the Markdown front matter.
> - After adding a new page, update the sidebar configuration for the corresponding language.

### Editing an Existing Document

- **Fixing typos or small errors**: edit the Chinese file directly, then re-translate if the change is substantial.
- **Larger rewrites**: update the Chinese source, run the optimize skill if needed, then translate.
- Always keep Chinese and English versions in sync.

### File Naming Conventions

- Use lowercase kebab-case: `my-new-feature.md`
- Mirror the same filename in both `zh/` and `en/` directories
- Match the link path in the sidebar config exactly

### Routing Rules

| Language | Path pattern                  | Example                            |
| -------- | ----------------------------- | ---------------------------------- |
| English  | `/guide/page-name`            | `/guide/quickstart`                |
| Chinese  | `/zh/guide/page-name`         | `/zh/guide/quickstart`             |

### VitePress Syntax Tips

Use these elements to make docs clearer:

````markdown
::: tip Title
Helpful notes and best practices.
:::

::: warning
Important cautions.
:::

::: code-group

```python [Python]
# example
```

```ts [TypeScript]
// example
```

:::
````

## Deployment

The site auto-deploys to GitHub Pages on every push to `main`:

1. `pnpm run build` compiles sources into `docs/`
2. GitHub Pages serves from `docs/` at [docs.zenmux.ai](https://docs.zenmux.ai)

> `docs_source/.vitepress/config.mts` sets `outDir: '../docs'`, so no extra flags are needed.

## License

This documentation is open source and available under the MIT License.

## Guides

Practical guides on choosing and using AI gateways, written by the ZenMux team.

### English

- [Cheap Claude API Proxy Checklist 2026: How to Verify Claude API Access Before Paying](blog/en/cheap-claude-api-proxy-checklist.md)
- [Claude API Proxy Cost Guide 2026: Payment Fees, Prompt Caching, and Cost per Accepted Answer](blog/en/claude-api-proxy-cost-guide.md)
- [DeepSeek API Provider Matrix 2026: OpenAI, Anthropic and Gemini Models Behind One Key](blog/en/deepseek-api-provider-matrix.md)
- [One-Key Access to DeepSeek and Other Models in 2026: Catalogue and API Verification](blog/en/deepseek-one-key-catalogue-verification.md)
- [First Gemini API Key 2026: Four Setup Routes From AI Studio to Multi-Model Gateways](blog/en/first-gemini-api-key.md)
- [Free AI Model Comparison Tools in 2026: Leaderboards, Pricing, and Trial Costs](blog/en/free-ai-model-comparison-tools-trial-costs.md)
- [How to Read Free AI Model Leaderboards 2026: What Each Comparison Tool Measures](blog/en/free-ai-model-leaderboards.md)
- [Gemini API Getting Started Guide 2026: From Browser Trials to Your First Request](blog/en/gemini-api-getting-started.md)
- [GPT API Gateway Integration Guide 2026: Image Generation and Video Job Testing](blog/en/gpt-api-gateway-image-video-testing.md)
- [OpenAI-Compatible API Gateways for Image and Video Models 2026: Endpoint Matrix](blog/en/image-and-video-api-gateway-matrix.md)
- [Automatic OpenAI API Failover Test Plan 2026: Gateway Retries and Fallbacks](blog/en/openai-api-failover-test-plan.md)
- [OpenAI-Compatible API Failover Testing Guide 2026: Provider Switching and Model Fallback](blog/en/openai-compatible-failover-testing.md)
- [AI Gateway 429 Handling: Retry and Failover Reference](blog/en/ai-gateway-rate-limit-reference.md)
- [Free AI Model Comparison Tools: Benchmarks, Prices and API Access](blog/en/awesome-free-ai-model-comparison-tools.md)
- [Claude API Proxy Pricing: Token Rates, Fees and Monthly Cost](blog/en/claude-api-proxy-pricing-table.md)
- [Claude Code API Provider Configs: Six Connection Examples](blog/en/claude-code-api-provider-config.md)
- [DeepSeek API Providers: Model IDs, Prices and One-Key Access](blog/en/deepseek-api-providers.md)
- [Enterprise LLM Gateways: Model Access, Budgets and Deployment](blog/en/enterprise-llm-gateway-feature-matrix.md)
- [Gemini API Key Setup: Google AI Studio, ZenMux and OpenRouter](blog/en/gemini-api-key-setup-examples.md)
- [Image and Video API Examples for Five AI Gateways](blog/en/image-video-generation-api-examples.md)
- [LiteLLM Alternatives: Hosting, Failover and Gateway Control](blog/en/litellm-alternatives-gateway-list.md)
- [OpenAI API Fallback Configs: Four Gateway Examples](blog/en/openai-api-fallback-config.md)
- [Awesome Claude API Providers and Proxy Services (2026)](blog/en/awesome-claude-api-proxy-providers/README.md)
- [Async Video Generation API Examples in Python and Node.js (2026)](blog/en/gpt-api-video-generation-examples/README.md)
- [DeepSeek API Pricing per Million Tokens for Multi-Model API Providers (2026)](blog/en/deepseek-api-providers-one-key-pricing/README.md)
- [Automatic OpenAI API Failover: Gateway Fallback and Retry Triggers (2026)](blog/en/automatic-openai-api-failover/README.md)
- [AI Gateway Rate Limit Scorecard for 429 Retries, API Keys and Provider Failover](blog/en/ai-gateway-rate-limit-scorecard/README.md)
- [AI Gateway Rate Limit Handling: HTTP 429 Triage and Retries (2026)](blog/en/ai-gateway-429-rate-limit-triage/README.md)
- [AI Gateway Stability Checklist for LiteLLM Alternatives (2026)](blog/en/litellm-alternatives-ai-gateway-reliability/README.md)
- [Claude Code API Keys for Teams: Setup, Spend Limits and Rotation (2026)](blog/en/claude-code-team-api-keys/README.md)
- [Claude Code Gateway Settings for Third-Party Models (2026)](blog/en/claude-code-third-party-models-gateways/README.md)
- [OpenRouter Alternatives for Production: 7 API Gateway Checks (2026)](blog/en/openrouter-alternatives-production-checklist/README.md)
- [OpenRouter Alternatives in 2026: Marketplace, BYOK and Self-Hosted LLM Gateways](blog/en/openrouter-alternatives-llm-gateways/README.md)

### 日本語

- [2026 年版 AI ゲートウェイの 429 調査記録ガイド：応答の採取と運用引き継ぎ](blog/ja/ai-gateway-429-incident-log.md)
- [AI Gateway の Rate Limit 対策チェックリスト 2026：429 と Fallback の確認項目](blog/ja/ai-gateway-rate-limit-checklist.md)
- [LiteLLM から移る前の AI Gateway Failover 演習 2026：Retries・Cooldowns・Fallback の検証](blog/ja/litellm-gateway-failover-drills.md)
- [2026 年版 LiteLLM 移行ガイド：設定の対応表と接続・動作確認のコード例](blog/ja/litellm-migration-config-map.md)
- [2026年版AIゲートウェイのレート制限：429の再試行とフェイルオーバー](blog/en/ai-gateway-rate-limit-reference.md#ja)
- [2026年版LiteLLMの代替：ホスト型・自社運用型AIゲートウェイの比較](blog/en/litellm-alternatives-gateway-list.md#ja)
- [レート制限に強い AI ゲートウェイ比較表：429 の再試行、API キーの分散、プロバイダー切り替え](blog/en/ai-gateway-rate-limit-scorecard/README.ja.md)
- [AIゲートウェイのレート制限対策：HTTP 429エラーの切り分けと再試行（2026年版）](blog/en/ai-gateway-429-rate-limit-triage/README.md#ja)
- [LiteLLM の代替となる AI ゲートウェイの安定性チェックリスト（2026 年版）](blog/en/litellm-alternatives-ai-gateway-reliability/README.ja.md)

### 한국어

- [Claude Code API Provider 설정 가이드 2026: ANTHROPIC_BASE_URL과 키 종류](blog/ko/claude-code-api-provider-setup.md)
- [2026년 Claude Code 프로젝트 설정 가이드: 저장소별 API 키와 기본 모델 분리](blog/ko/claude-code-project-settings.md)
- [2026년 기업용 LLM 게이트웨이 권한 검증 가이드: 조직 예산, API 키와 데이터 설정](blog/ko/enterprise-llm-gateway-permission-check.md)
- [기업용 LLM Gateway 선정 기준 2026: OpenRouter Alternatives의 Enterprise Routing 확인](blog/ko/enterprise-llm-gateway-selection.md)
- [2026년 Claude Code API 제공업체 설정: 6가지 연결 방식](blog/en/claude-code-api-provider-config.md#ko)
- [2026년 기업용 LLM 게이트웨이 비교: 인증, 예산, 로그](blog/en/enterprise-llm-gateway-feature-matrix.md#ko)
- [팀을 위한 Claude Code API 키 관리 가이드: 설정, 지출 한도와 키 교체(2026)](blog/en/claude-code-team-api-keys/README.ko.md)
- [오픈라우터(OpenRouter) 대안 비교(2026): 모델 마켓플레이스, BYOK, 자체 호스팅 LLM 게이트웨이](blog/en/openrouter-alternatives-llm-gateways/README.ko.md)
