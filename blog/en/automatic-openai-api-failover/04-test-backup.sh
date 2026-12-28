#!/usr/bin/env bash
jq '.model = .provider.fallback | del(.provider)' release.json > backup.json &&
curl --fail-with-body -sS -D backup-headers.txt -o backup-answer.json -w '%{http_code}\n' \
  https://zenmux.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $ZENMUX_API_KEY" \
  -H 'Content-Type: application/json' \
  --data-binary @backup.json &&
jq -e --slurpfile req backup.json '
  .model == $req[0].model and
  .choices[0].finish_reason == "stop" and
  .choices[0].message.content == "1.1"
' backup-answer.json
