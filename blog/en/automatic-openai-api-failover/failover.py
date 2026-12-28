import json
import os
from pathlib import Path
from openai import OpenAI

body = json.loads(Path("release.json").read_text(encoding="utf-8"))
client = OpenAI(
    base_url="https://zenmux.ai/api/v1",
    api_key=os.environ["ZENMUX_API_KEY"],
    max_retries=0,
)
result = client.chat.completions.create(
    model=body["model"],
    messages=body["messages"],
    stream=body["stream"],
    extra_body={"provider": body["provider"]},
)
print(result.model, result.choices[0].finish_reason)
print(result.choices[0].message.content)
