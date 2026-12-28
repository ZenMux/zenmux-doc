#!/usr/bin/env bash
jq -e '.choices[0] | .finish_reason == "stop" and
  .message.content == "1.1"' answer.json
