# Source this file in Bash after loading ZENMUX_API_KEY.
umask 077
: "${ZENMUX_API_KEY:?Load a staging key}"
base=https://zenmux.ai/api/v1
chat="$base/chat/completions"
detail="$base/management/generation"
model=openai/gpt-4.1-mini
backup=google/gemini-2.5-flash
body=$(jq -nc --arg m "$model" '{
  model:$m, messages:[{role:"user",content:"Reply with only READY."}]
}')

probe() {
  local name=$1 keyvar=$2 data=$3
  shift 3
  local status
  rm -f "$name.json" "$name.headers" "$name.part" || return 1
  status=$(curl -q -sS "$chat" -H @- -H 'Content-Type: application/json' \
    -d "$data" "$@" -D "$name.headers" -o "$name.part" \
    -w '%{http_code} %{time_total}' <<<"Authorization: Bearer ${!keyvar}") ||
    return 1
  mv "$name.part" "$name.json" || return 1
  printf '%s status=%s elapsed_seconds=%s\n' \
    "$name" "${status%% *}" "${status#* }"
  awk 'tolower($1)=="x-zenmux-requestid:" {
    sub(/\r$/, "", $2); print "request_id=" $2
  }' "$name.headers"
  jq '{id,model,answer:.choices[0].message.content,
       finish:.choices[0].finish_reason,error:.error.type}' "$name.json"
}
