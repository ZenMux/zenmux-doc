#!/usr/bin/env bash
jq --slurpfile req release.json '{
  primary: $req[0].model,
  backup: $req[0].provider.fallback,
  served: .model,
  finish: .choices[0].finish_reason,
  answer: .choices[0].message.content,
  error: .error.type,
  code: .error.code
}' answer.json
