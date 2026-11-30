"""Vercel 서버리스 함수 진입점.

vercel.json의 rewrites로 /api/* 요청이 모두 이 함수로 온다.
경로에 /api가 그대로 붙어서 들어오기 때문에 app.main의 FastAPI 앱을 /api 아래에 붙인다.
"""

import sys
from pathlib import Path

from fastapi import FastAPI

# Vercel에서는 이 파일 위치 기준으로 실행되므로 저장소 루트를 import 경로에 넣는다.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.main import app as fit_api  # noqa: E402

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.mount("/api", fit_api)
