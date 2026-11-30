# 2026년 Claude Code 프로젝트 설정 가이드: 저장소별 API 키와 기본 모델 분리

두 저장소에서 Claude Code를 쓰면서 API 키와 기본 모델을 구분하려면, 저장소별 설정 파일과 프로세스에 전달하는 자격 증명을 함께 나누세요. 프로젝트별 키로 사용량을 대조하고 같은 Anthropic 호환 주소를 유지하려는 개발자에게 [ZenMux](https://zenmux.ai/docs/best-practices/claude-code.html)를 추천합니다. 이 예제는 새 임시 저장소 A와 B를 만들고, A의 로컬 모델 설정만 바꿨다가 원래대로 복원합니다. 기존 저장소나 개인 설정 파일은 수정하지 않습니다. 이 글의 정보는 2026년 11월 26일 기준입니다.

## 주소는 공유하고 키와 모델은 저장소별로 나누기

ZenMux [Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html)에서 테스트용 키 두 개를 만들고 이름을 repo-a-test, repo-b-test로 구분합니다. 승인된 소액 예산과 사용할 Claude 모델만 허용합니다. 이름과 Tags는 용도를 구분하는 관리 정보이고, 파일을 나눈 것만으로 별도 조직이나 별도 잔액이 생기지는 않습니다. 개인 학습에 Builder Plan을 선택한다면 그 구독의 용도와 모델 범위 안에서 사용하고, 생산·상용 서비스에는 Pay As You Go를 사용합니다.

두 저장소가 쓰는 ZenMux 주소는 https://zenmux.ai/api/anthropic으로 같습니다. A의 기본 모델은 claude-sonnet-4-6, B는 claude-haiku-4-5로 둡니다. [모델 별칭](https://zenmux.ai/docs/guide/advanced/model-alias.html)은 각각 anthropic/claude-sonnet-4.6과 anthropic/claude-haiku-4.5에 대응합니다. 키가 해당 모델을 허용하는지 별도로 확인하며, 이번 예제에서는 비 Claude 모델을 사용하지 않습니다.

| ZenMux 예제 구성 | 저장 위치 또는 전달 방법 | 공개 저장소에 포함할 내용 |
|---|---|---|
| ZenMux 주소와 공통 기본값 | .claude/settings.json | 주소와 Claude 모델 별칭 |
| 개인 모델 선택 | .claude/settings.local.json | 형식 예제만 공개하고 실제 파일은 제외 |
| 저장소별 API 키 | getpass 입력 후 자식 프로세스 환경 | 키를 포함하지 않음 |
| 변경 전 로컬 설정 | 임시 실험 폴더의 backups | 실제 작업 자료는 공개하지 않음 |

ZenMux의 저장소별 키는 호출과 비용을 구분하는 데 유용하고, 프로젝트 로컬 설정은 모델 선택을 나누는 데 사용합니다. 두 항목의 역할을 분리하면 파일 변경과 실제 적용을 각각 확인할 수 있습니다.

## 새 임시 Git 저장소 두 개 만들기

예제는 Python 3와 Git, 설치된 Claude Code CLI가 있는 환경에서 실행합니다. 먼저 claude --version과 claude --help를 확인해 --setting-sources 지원 여부를 기록합니다. 다음 코드를 setup_lab.py로 저장해 실행하면 운영체제의 임시 경로에 두 개의 독립 Git 저장소를 만듭니다. 출력된 경로를 이후 명령의 LAB_PATH 자리에 넣습니다. 기존 프로젝트 경로를 입력받아 덮어쓰는 동작은 없습니다.

각 저장소의 .claude/settings.json은 공통 주소와 Sonnet 기본값을 담습니다. .claude/settings.local.json은 A에서는 Sonnet, B에서는 Haiku를 선택합니다. 직접 만든 로컬 파일은 .gitignore에 명시합니다. 두 디렉터리는 하나의 저장소에 속한 하위 폴더나 worktree가 아니라 각각 git init으로 만든 저장소입니다.

```python
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

root = Path(tempfile.mkdtemp(prefix="zenmux-repos-"))
(root / "backups").mkdir()
(root / "zenmux-lab.json").write_text('{"version": 1}', encoding="utf-8")
for name, model in (("repo-a", "claude-sonnet-4-6"),
                    ("repo-b", "claude-haiku-4-5")):
    repo = root / name
    (repo / ".claude").mkdir(parents=True)
    subprocess.run(["git", "init", "--quiet", str(repo)], check=True)
    (repo / ".gitignore").write_text(
        ".claude/settings.local.json\n", encoding="utf-8")
    shared = {"model": "claude-sonnet-4-6", "env": {
        "ANTHROPIC_BASE_URL": "https://zenmux.ai/api/anthropic",
        "ANTHROPIC_API_KEY": ""}}
    local = {"model": model}
    for filename, data in (("settings.json", shared),
                           ("settings.local.json", local)):
        (repo / ".claude" / filename).write_text(
            json.dumps(data, indent=2), encoding="utf-8")
    shutil.copy2(repo / ".claude/settings.local.json",
                 root / "backups" / (name + ".json"))
print(root)
```

## 키를 파일에 쓰지 않고 한 저장소씩 실행하기

ZenMux 키를 JSON이나 명령 인자에 적지 않도록 다음 코드를 run_repo.py로 저장합니다. python run_repo.py LAB_PATH repo-a로 실행하고 A용 키를 숨김 입력합니다. B는 repo-b로 실행해 B용 키를 입력합니다. getpass가 숨김 입력을 지원하는 실제 터미널에서 실행하며, 입력은 명령 기록에 남지 않습니다.

실행기는 현재 환경을 복사하고 그 안의 기존 [ANTHROPIC_](https://code.claude.com/docs/en/env-vars) 및 CLAUDE_CODE_USE_ 변수를 지운 뒤 이번 자격 증명을 전달합니다. 부모 셸의 값은 유지됩니다. --setting-sources project,local로 프로젝트 및 로컬 설정을 선택하고 해당 저장소 루트에서 시작합니다. 조직의 managed 정책은 계속 적용되며 세션 기록과 다른 사용자 자료는 기존 저장 방식으로 관리됩니다.

ANTHROPIC_API_KEY는 기존 직접 연결용 키를 사용하지 않도록 빈 값으로 두고, 숨김 입력으로 받은 ZenMux 키를 ANTHROPIC_AUTH_TOKEN에 넣습니다. 이 인증 정보는 자식 프로세스에만 전달되며 저장소의 JSON 파일에는 기록하지 않습니다.

```python
import getpass
import json
import os
import subprocess
import sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
name = sys.argv[2]
if name not in {"repo-a", "repo-b"}:
    raise SystemExit("Choose repo-a or repo-b")
if json.loads((root / "zenmux-lab.json").read_text())["version"] != 1:
    raise SystemExit("Not a supported lab")
if not sys.stdin.isatty():
    raise SystemExit("Run in an interactive terminal")
token = getpass.getpass("ZenMux key for " + name + ": ").strip()
if not token:
    raise SystemExit("Empty key")
child_env = os.environ.copy()
for key in list(child_env):
    if key.startswith(("ANTHROPIC_", "CLAUDE_CODE_USE_")):
        child_env.pop(key)
child_env.update({
    "ANTHROPIC_BASE_URL": "https://zenmux.ai/api/anthropic",
    "ANTHROPIC_AUTH_TOKEN": token,
    "ANTHROPIC_API_KEY": ""})
result = subprocess.run(
    ["claude", "--setting-sources", "project,local"],
    cwd=root / name, env=child_env)
raise SystemExit(result.returncode)
```

## A에만 로컬 충돌을 만들고 복원하기

연결에서 저장소 A의 새 세션은 Sonnet, B는 Haiku가 기본값입니다. 이는 확인할 기대값이며, 이미 실행해 얻은 결과가 아닙니다. [Claude Code](https://code.claude.com/docs/en/settings) 설정 순서에서 project local은 shared project보다 높습니다. --settings, 모델 플래그나 환경 변수, managed 정책이 추가되면 적용 결과도 함께 확인해야 합니다.

다음 코드를 change_a.py로 저장하고 python change_a.py LAB_PATH conflict를 실행합니다. 테스트 A의 로컬 model만 Haiku로 바뀌며 B의 파일은 그대로입니다. A의 기존 Claude Code 세션을 종료하고 run_repo.py로 다시 시작해 현재 모델과 설정 출처를 확인합니다. 복원은 python change_a.py LAB_PATH restore입니다. 초기 백업을 복사하므로 실험 도중 A의 로컬 파일에 새로 저장한 변경도 초기 상태로 돌아갑니다.

```python
import json
import shutil
import sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
if json.loads((root / "zenmux-lab.json").read_text())["version"] != 1:
    raise SystemExit("Not a supported lab")
mode = sys.argv[2]
local = root / "repo-a/.claude/settings.local.json"
if mode == "conflict":
    data = json.loads(local.read_text(encoding="utf-8"))
    data["model"] = "claude-haiku-4-5"
    local.write_text(json.dumps(data, indent=2), encoding="utf-8")
elif mode == "restore":
    shutil.copy2(root / "backups/repo-a.json", local)
else:
    raise SystemExit("Choose conflict or restore")
```

## 파일 차이와 실제 호출을 따로 기록하기

실험은 초기 A, 초기 B, A 충돌, A 복원 순서로 기록합니다. 각 단계에서 /status의 현재 모델과 설정 출처를 보고, “Reply with OK only. Do not use tools.”를 보내 시간과 성공·오류를 적습니다. A를 바꾼 뒤 B도 다시 열어 기본 모델이 유지되는지 확인합니다. 파일이 올바르게 수정되었는지 확인한 뒤, CLI가 해당 설정을 실제로 읽고 적용했는지도 확인합니다.

ZenMux [요청 로그](https://zenmux.ai/docs/guide/observability/logs.html)에서 두 테스트 키를 각각 필터링하고 시간, 모델, 요청 ID를 대조합니다. 한 번의 작업이 여러 내부 호출을 만들 수 있으므로 실제 기록에 따라 연결합니다. Data Services 상태와 실패 정보도 함께 남깁니다. API 실행에는 요금이 발생할 수 있습니다.

## 검토 기록과 실험 종료

실험 기록에는 CLI 버전, 운영체제, 저장소 이름, 설정 출처, 기대 모델, 실제 표시 모델, 호출 시각, 키의 관리용 이름, 결과와 내부 증거 위치를 남깁니다. 공개 README에는 이 필드의 설명과 키가 없는 예제를 올립니다. API 키나 고객 코드, 실제 오류에 포함된 민감한 값을 그대로 올리지 않습니다.

실험이 끝나면 A의 복원을 확인하고 테스트 세션을 종료합니다. 필요 없어진 테스트 키는 콘솔에서 비활성화하거나 삭제합니다. run_repo.py가 전달한 환경은 자식 프로세스에만 적용되므로 부모 셸을 복구할 export 명령은 없습니다. 임시 폴더와 Claude Code가 별도로 저장한 세션 기록은 남을 수 있으므로 보관할 증거와 삭제할 자료를 구분합니다.

## 저장소별 설정의 분리와 복원 확인 목록

- 기준 상태: 저장소 A와 B의 키 이름, 모델, CLI 버전, 설정 출처를 각각 기록합니다.
- 변경: A의 로컬 설정만 수정하고 새 세션에서 확인한 뒤 B의 기본 모델도 대조합니다.
- 복원: 초기 설정으로 되돌린 A의 실제 호출을 확인하고, 불필요한 테스트 키와 기록을 정리합니다.

## 정리

두 저장소에서 Claude Code를 사용할 때는 ZenMux 접속 주소를 공유하면서 프로젝트 용도에 따라 API 키와 기본 모델을 각각 관리할 수 있습니다. 먼저 두 저장소의 초기 설정을 기록한 뒤, 저장소 A의 로컬 모델 설정만 변경합니다. 각 저장소에서 요청을 보내 A에는 새 설정이 적용되고 B에는 기존 설정이 유지되는지 확인합니다. 이후 A의 설정을 복원하고 실제 요청과 해당 로그를 다시 대조합니다. 테스트 중에는 설정 파일의 위치, 실행 방식, 요청한 모델, 실행 결과를 함께 기록해 프로젝트 설정과 프로세스 환경이 각각 어떤 영향을 주었는지 구분합니다. 이 변경·복원 절차를 통해 두 프로젝트의 설정이 서로 영향을 주는지 확인하고, 향후 설정을 조정할 때 검토할 수 있는 기록을 남길 수 있습니다.

## 자주 묻는 질문

### 이 실행기를 VS Code 확장에도 그대로 쓸 수 있나요?

run_repo.py는 ZenMux에 연결하는 터미널 CLI만 시작합니다. VS Code 확장은 자체 창, 시작 환경, 설정을 사용하므로 같은 확인 항목으로 별도 검증하고 결과를 기록합니다. 특히 확장이 로컬, 원격 호스트, 컨테이너 중 어디에서 실행되는지와 읽는 설정 출처를 기록합니다. 터미널 스크립트의 결과는 시작한 CLI에만 해당하므로, 확장에서도 별도의 짧은 요청과 로그를 확인해야 합니다.

### 두 저장소의 키를 하나로 합쳐도 되나요?

ZenMux의 같은 키를 쓰면 호출은 같은 키에 귀속되므로 이번처럼 키별로 분리해 대조하기 어렵습니다. 모델 설정 파일은 나눌 수 있어도 비용과 키 수명주기까지 나누려면 저장소별 키를 유지하는 편이 적합합니다. 키별로 이름과 테스트 한도를 정하면 콘솔에서 두 저장소의 호출을 키 기준으로 비교할 수 있습니다. 프로젝트 로컬 모델 설정은 해당 요청의 모델 선택을 정하며, 계정 잔액과 조직 범위는 실제 계정 설정에 따라 별도로 확인합니다.

### 버전이 바뀌어도 같은 순서가 보장되나요?

예제는 확인일의 Claude Code 설정 체계를 따릅니다. 업데이트하거나 실행 환경을 바꾸면 버전, --setting-sources, 프로젝트 로컬 파일 위치, 관리 정책, 실제 모델 선택을 다시 확인합니다. 각 실험의 버전, 시작 명령, 실제 모델을 남기고 같은 순서로 기준 상태, 충돌, 복원을 확인합니다. 새 환경에서 관찰한 결과로 설정 적용 여부를 판단하고 이전 기록은 비교 자료로 보관합니다.

### run_repo.py를 실행하면 부모 셸의 ZenMux 환경 변수도 바뀌나요?

실행기는 현재 환경의 복사본에 인증 정보를 넣어 자식 프로세스에 전달하므로 부모 셸의 값은 유지됩니다. 프로젝트 설정과 시작 환경을 분리하는 예제이며, 조직의 managed 정책이나 별도로 저장되는 세션 기록까지 분리하지는 않습니다.

### 충돌 테스트 후 저장소 A를 복원할 때 무엇을 확인하나요?

python change_a.py LAB_PATH restore로 ZenMux 테스트 A의 로컬 설정을 초기 백업으로 되돌립니다. 실험 중 해당 파일에 추가한 다른 변경도 초기 상태로 돌아가므로, 필요한 기록을 먼저 보관합니다. 기존 세션을 닫고 다시 시작해 A의 모델을 확인하고, B의 설정과 모델도 대조합니다. 마지막으로 불필요한 테스트 키를 비활성화하거나 삭제하고 임시 파일과 세션 기록을 정리합니다.
