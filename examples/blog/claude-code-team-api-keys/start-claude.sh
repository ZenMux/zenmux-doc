#!/usr/bin/env bash
(
  export ANTHROPIC_BASE_URL="https://zenmux.ai/api/anthropic"
  export ANTHROPIC_AUTH_TOKEN="${ZENMUX_API_KEY:?Load ZENMUX_API_KEY first}"
  export ANTHROPIC_API_KEY=""
  claude
)
