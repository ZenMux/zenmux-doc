#!/usr/bin/env bash
: "${ZENMUX_API_KEY:?Set ZENMUX_API_KEY first}"
cat > release.json <<'JSON'
{
  "model": "openai/gpt-4.1-mini",
  "provider": {"fallback": "google/gemini-2.5-flash"},
  "messages": [
    {"role": "system", "content": "Return only the stable version number."},
    {"role": "user", "content": "Previous: 1.0. Stable: 1.1. Preview: 1.2."}
  ],
  "stream": false
}
JSON

: > answer.json
curl -sS -D headers.txt -o answer.json -w '%{http_code}\n' \
  https://zenmux.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H 'Content-Type: application/json' \
  --data-binary @release.json
