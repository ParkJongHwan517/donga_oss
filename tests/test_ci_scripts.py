"""레거시 CI 집계 스크립트(scripts/)의 특성 테스트.

리팩터링 전후에 출력이 바뀌지 않는지 확인하려고, 지금 동작을 그대로 고정한다.
외부 호출(gh CLI)은 subprocess.run을 가짜로 바꿔서 막는다.
"""

import importlib
import json
import subprocess
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
if not SCRIPTS.is_dir():
    pytest.skip("scripts 폴더가 없는 환경(설치본 테스트)에서는 건너뛴다", allow_module_level=True)
sys.path.insert(0, str(SCRIPTS))

cache_report = importlib.import_module("cache_benchmark_report")
run_compare = importlib.import_module("ci_run_compare")


def ts(second: int) -> str:
    return f"2026-11-30T10:00:{second:02d}Z"


def job(name: str, prep: int, total: int) -> dict:
    return {
        "name": name,
        "started_at": ts(0),
        "completed_at": ts(total),
        "steps": [
            {"name": "Set up job", "started_at": ts(0), "completed_at": ts(1)},
            {"name": "Setup Python environment", "started_at": ts(1), "completed_at": ts(1 + prep)},
        ],
    }


BENCH_RUNS = [{"databaseId": 111}, {"databaseId": 222}, {"databaseId": 333}]
BENCH_JOBS = {
    111: [
        job("no-cache", 9, 13),
        job("cache-cold", 9, 14),
        job("cache-warm", 6, 11),
        job("report", 1, 3),
    ],
    222: [job("no-cache", 8, 13), job("cache-cold", 8, 14), job("cache-warm", 8, 11)],
    # cache-warm 잡이 없는 실행은 제외되어야 한다
    333: [job("no-cache", 8, 13), job("cache-cold", 8, 14)],
}

LOGS = {
    "1": "\n".join(
        [
            "Test (ubuntu)\tS\tT Dependencies installed in 7s (cache-hit: '')",
            "Test (windows)\tS\tT Dependencies installed in 18s (cache-hit: '')",
            "Test (macos)\tS\tT Dependencies installed in 7s (cache-hit: 'true')",
            "Test (ubuntu)\tS\tT echo \"Dependencies installed in 1s (cache-hit: '')\"",
        ]
    ),
    "2": "\n".join(
        [
            "Test (ubuntu)\tS\tT Dependencies installed in 5s (cache-hit: 'true')",
            "Test (windows)\tS\tT Dependencies installed in 15s (cache-hit: 'true')",
            "Test (macos)\tS\tT Dependencies installed in 8s (cache-hit: 'true')",
        ]
    ),
}


def fake_run(cmd, **kwargs):
    """gh CLI 호출을 흉내 낸다."""
    assert cmd[0] == "gh"
    args = cmd[1:]
    if args[:2] == ["run", "list"]:
        out = json.dumps(BENCH_RUNS)
    elif args[0] == "api":
        run_id = int(args[1].split("/runs/")[1].split("/")[0])
        out = json.dumps({"jobs": BENCH_JOBS[run_id]})
    elif args[:2] == ["run", "view"]:
        out = LOGS[args[2]]
    else:
        raise AssertionError(f"예상하지 못한 gh 호출: {cmd}")
    return SimpleNamespace(stdout=out, returncode=0)


@pytest.fixture(autouse=True)
def fake_gh(monkeypatch):
    monkeypatch.setattr(subprocess, "run", fake_run)


def run_main(module, monkeypatch, capsys, argv):
    monkeypatch.setattr(sys, "argv", ["prog", *argv])
    module.main()
    return capsys.readouterr().out


def test_cache_report_helpers():
    assert cache_report.seconds(ts(0), ts(7)) == 7
    assert cache_report.gain(10, 7) == pytest.approx(30)
    assert cache_report.gain(0, 5) == 0.0


def test_cache_report_collect_skips_incomplete_runs():
    results = cache_report.collect("o/r", "cache-benchmark.yml", 3)
    assert [r["id"] for r in results] == [111, 222]
    assert results[0]["cache-warm"] == {"prep": 6.0, "job": 11.0}


def test_cache_report_main_output(monkeypatch, capsys):
    out = run_main(cache_report, monkeypatch, capsys, ["--repo", "o/r", "--limit", "3"])
    assert out == EXPECTED_CACHE_REPORT


def test_run_compare_helpers():
    assert run_compare.platform("Test (windows-latest, 3.12)") == "windows"
    assert run_compare.platform("Test (macos-latest, 3.13)") == "macos"
    assert run_compare.platform("Lint (ruff)") == "ubuntu"


def test_run_compare_reads_installs_and_ignores_echo_lines():
    rows = run_compare.read_installs("o/r", "1")
    assert rows == [("ubuntu", 7, False), ("windows", 18, False), ("macos", 7, True)]


def test_run_compare_main_output(monkeypatch, capsys):
    out = run_main(run_compare, monkeypatch, capsys, ["--repo", "o/r", "1", "2"])
    assert out == EXPECTED_RUN_COMPARE


EXPECTED_CACHE_REPORT = (
    "| 실행 | no-cache 준비(초) | cache-cold 준비(초) | cache-warm 준비(초) | 개선률(warm) |\n"
    "|---|---|---|---|---|\n"
    "| #111 | 9 | 9 | 6 | 33.3% |\n"
    "| #222 | 8 | 8 | 8 | 0.0% |\n"
    "\n"
    "**환경 준비 단계 평균** (n=2)\n"
    "- no-cache: 8.5s\n"
    "- cache-cold: 8.5s (0.0%)\n"
    "- cache-warm: 7.0s (17.6%)\n"
    "\n"
    "**잡 전체 평균** (n=2)\n"
    "- no-cache: 13.0s\n"
    "- cache-cold: 14.0s (-7.7%)\n"
    "- cache-warm: 11.0s (15.4%)\n"
)
EXPECTED_RUN_COMPARE = (
    "| 구분 | 이전 설치(초) | 이전 캐시 적중 | 이후 설치(초) | 이후 캐시 적중 | 변화 |\n"
    "|---|---|---|---|---|---|\n"
    "| ubuntu | 7.0 | 0/1 | 5.0 | 1/1 | +28.6% |\n"
    "| windows | 18.0 | 0/1 | 15.0 | 1/1 | +16.7% |\n"
    "| macos | 7.0 | 1/1 | 8.0 | 1/1 | -14.3% |\n"
    "| all | 10.7 | 1/3 | 9.3 | 3/3 | +12.5% |\n"
)
