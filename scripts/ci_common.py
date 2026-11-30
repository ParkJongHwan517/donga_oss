"""CI 집계 스크립트 공통 함수 (GitHub CLI 호출, 시간·개선률 계산)."""

from __future__ import annotations

import json
import subprocess
from datetime import datetime


def gh_text(*args: str) -> str:
    """gh CLI를 실행하고 표준 출력을 문자열로 돌려준다."""
    return subprocess.run(
        ["gh", *args],
        check=True,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    ).stdout


def gh_json(*args: str) -> object:
    """gh CLI의 JSON 출력을 파싱해 돌려준다."""
    return json.loads(gh_text(*args))


def elapsed_seconds(start: str, end: str) -> float:
    """ISO 8601 시각 두 개 사이의 초."""
    parse = lambda value: datetime.fromisoformat(value.replace("Z", "+00:00"))  # noqa: E731
    return (parse(end) - parse(start)).total_seconds()


def improvement(before: float, after: float) -> float:
    """before 대비 after의 개선률(%). 양수면 줄어든 것(개선)."""
    return (before - after) / before * 100 if before else 0.0
