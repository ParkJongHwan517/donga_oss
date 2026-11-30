"""배포된 FIT(웹 화면 + API)가 정상인지 확인한다.

사용법: python scripts/deploy_health.py https://donga-oss.vercel.app

웹 화면, /api/health, /api/compare를 차례로 호출해서 상태 코드, 응답 내용, 응답 시간을 본다.
서버리스 함수는 처음 호출할 때 느릴 수 있어서(cold start) 실패하면 몇 번 다시 시도한다.
결과는 표로 출력하고, GITHUB_STEP_SUMMARY가 있으면 Actions 요약에도 쓴다.
하나라도 실패하면 종료 코드 1을 돌려준다.
"""

from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.request
from collections.abc import Callable
from dataclasses import dataclass

COMPARE_BODY = {
    "reference": {"허리": 38, "총장": 105, "허벅지": 30},
    "product": {"허리": 38.5, "총장": 101, "허벅지": 31.5},
}
EXPECTED_SUMMARY = "총장 많이 작음, 허벅지 조금 큼"
SLOW_MS = 3000


@dataclass
class Result:
    name: str
    ok: bool
    status: int
    ms: int
    detail: str


Fetch = Callable[[str, str, bytes | None], tuple[int, str]]


def http_fetch(method: str, url: str, body: bytes | None) -> tuple[int, str]:
    request = urllib.request.Request(url, data=body, method=method)
    if body is not None:
        request.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            return response.status, response.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode("utf-8", "replace")
    except (urllib.error.URLError, TimeoutError) as error:
        return 0, str(error)


def check_page(status: int, text: str) -> str | None:
    if status != 200:
        return f"HTTP {status}"
    return None if "FIT" in text else "화면에 FIT 문구가 없음"


def check_health(status: int, text: str) -> str | None:
    if status != 200:
        return f"HTTP {status}"
    try:
        body = json.loads(text)
    except json.JSONDecodeError:
        return "JSON이 아님"
    return None if body.get("status") == "ok" else f"status={body.get('status')}"


def check_compare(status: int, text: str) -> str | None:
    if status != 200:
        return f"HTTP {status}"
    try:
        body = json.loads(text)
    except json.JSONDecodeError:
        return "JSON이 아님"
    summary = body.get("summary")
    return None if summary == EXPECTED_SUMMARY else f"summary={summary!r}"


def run_check(
    name: str,
    method: str,
    url: str,
    body: bytes | None,
    check: Callable[[int, str], str | None],
    fetch: Fetch = http_fetch,
    attempts: int = 3,
    wait: float = 5.0,
    clock: Callable[[], float] = time.monotonic,
    sleep: Callable[[float], None] = time.sleep,
) -> Result:
    for attempt in range(1, attempts + 1):
        started = clock()
        status, text = fetch(method, url, body)
        ms = round((clock() - started) * 1000)
        problem = check(status, text)
        if problem is None:
            return Result(
                name, True, status, ms, "정상" if attempt == 1 else f"{attempt}번째 시도에 정상"
            )
        if attempt < attempts:
            sleep(wait)
    return Result(name, False, status, ms, problem)


def check_deployment(base_url: str, fetch: Fetch = http_fetch, **options) -> list[Result]:
    base = base_url.rstrip("/")
    compare_body = json.dumps(COMPARE_BODY).encode("utf-8")
    return [
        run_check("웹 화면 /", "GET", f"{base}/", None, check_page, fetch, **options),
        run_check(
            "API /api/health", "GET", f"{base}/api/health", None, check_health, fetch, **options
        ),
        run_check(
            "API /api/compare",
            "POST",
            f"{base}/api/compare",
            compare_body,
            check_compare,
            fetch,
            **options,
        ),
    ]


def to_markdown(base_url: str, results: list[Result]) -> str:
    lines = [
        f"## 배포 헬스체크: {base_url}",
        "",
        "| 항목 | 결과 | HTTP | 응답 시간 | 내용 |",
        "|---|---|---|---|---|",
    ]
    for r in results:
        mark = "통과" if r.ok else "실패"
        slow = " (느림)" if r.ok and r.ms > SLOW_MS else ""
        lines.append(f"| {r.name} | {mark} | {r.status} | {r.ms}ms{slow} | {r.detail} |")
    return "\n".join(lines) + "\n"


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print("사용법: python scripts/deploy_health.py <배포 주소>", file=sys.stderr)
        return 2
    base_url = argv[1]
    results = check_deployment(base_url)
    report = to_markdown(base_url, results)
    print(report)
    summary_path = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary_path:
        with open(summary_path, "a", encoding="utf-8") as summary:
            summary.write(report)
    return 0 if all(r.ok for r in results) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
