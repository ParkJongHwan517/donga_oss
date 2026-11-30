"""배포 헬스체크 스크립트(scripts/deploy_health.py) 테스트. 실제 네트워크 대신 가짜 응답을 쓴다."""

import importlib
import json
import sys
from pathlib import Path

import pytest

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
if not SCRIPTS.is_dir():
    pytest.skip("scripts 폴더가 없는 환경(설치본 테스트)에서는 건너뛴다", allow_module_level=True)
sys.path.insert(0, str(SCRIPTS))

deploy_health = importlib.import_module("deploy_health")

HEALTHY = {
    "/": (200, "<title>FIT</title>"),
    "/api/health": (200, json.dumps({"status": "ok", "version": "0.2.0"})),
    "/api/compare": (200, json.dumps({"summary": "총장 많이 작음, 허벅지 조금 큼", "items": {}})),
}
NO_WAIT = {"wait": 0, "sleep": lambda _: None}


def fake_fetch(responses, calls=None):
    def fetch(method, url, body):
        path = url.removeprefix("https://fit.example")
        if calls is not None:
            calls.append((method, path))
        value = responses[path]
        return value.pop(0) if isinstance(value, list) else value

    return fetch


def test_all_checks_pass_on_healthy_deployment():
    calls = []
    results = deploy_health.check_deployment(
        "https://fit.example/", fake_fetch(HEALTHY, calls), **NO_WAIT
    )

    assert [r.ok for r in results] == [True, True, True]
    assert calls == [("GET", "/"), ("GET", "/api/health"), ("POST", "/api/compare")]


def test_retries_until_cold_start_finishes():
    responses = dict(HEALTHY, **{"/api/health": [(504, "timeout"), HEALTHY["/api/health"]]})

    results = deploy_health.check_deployment(
        "https://fit.example", fake_fetch(responses), **NO_WAIT
    )

    assert results[1].ok
    assert results[1].detail == "2번째 시도에 정상"


def test_reports_failure_after_all_attempts():
    responses = dict(HEALTHY, **{"/api/health": (500, "error")})

    results = deploy_health.check_deployment(
        "https://fit.example", fake_fetch(responses), **NO_WAIT
    )

    assert not results[1].ok
    assert results[1].detail == "HTTP 500"


@pytest.mark.parametrize(
    ("check", "status", "text", "expected"),
    [
        ("check_page", 200, "<h1>다른 사이트</h1>", "화면에 FIT 문구가 없음"),
        ("check_health", 200, "not json", "JSON이 아님"),
        ("check_health", 200, json.dumps({"status": "down"}), "status=down"),
        ("check_compare", 401, "", "HTTP 401"),
        ("check_compare", 200, "not json", "JSON이 아님"),
        ("check_compare", 200, json.dumps({"summary": "다름"}), "summary='다름'"),
    ],
)
def test_checks_explain_what_is_wrong(check, status, text, expected):
    assert getattr(deploy_health, check)(status, text) == expected


def test_markdown_marks_slow_response():
    results = [deploy_health.Result("API /api/health", True, 200, 4200, "정상")]

    report = deploy_health.to_markdown("https://fit.example", results)

    assert "| API /api/health | 통과 | 200 | 4200ms (느림) | 정상 |" in report


def test_main_writes_summary_and_exit_code(monkeypatch, tmp_path):
    summary = tmp_path / "summary.md"
    monkeypatch.setenv("GITHUB_STEP_SUMMARY", str(summary))
    monkeypatch.setattr(
        deploy_health,
        "check_deployment",
        lambda url: [deploy_health.Result("API /api/health", False, 500, 10, "HTTP 500")],
    )

    assert deploy_health.main(["deploy_health.py", "https://fit.example"]) == 1
    assert "실패" in summary.read_text(encoding="utf-8")
    assert deploy_health.main(["deploy_health.py"]) == 2
