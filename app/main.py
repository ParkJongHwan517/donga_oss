"""FIT API: 기준 옷과 상품의 실측 비교를 HTTP로 제공한다."""

from __future__ import annotations

from fastapi import FastAPI
from pydantic import BaseModel, Field

from fit import __version__, compare_garments, summarize_fit

app = FastAPI(title="FIT API", version=__version__)


class CompareRequest(BaseModel):
    reference: dict[str, float] = Field(description="기준 옷의 실측값(cm)")
    product: dict[str, float] = Field(description="상품의 실측값(cm)")


class CompareItem(BaseModel):
    diff_cm: float
    summary: str


class CompareResponse(BaseModel):
    items: dict[str, CompareItem]
    summary: str


@app.get("/health")
def health() -> dict[str, str]:
    """헬스체크. 컨테이너와 배포 환경에서 서버 상태를 확인할 때 쓴다."""
    return {"status": "ok", "version": __version__}


@app.post("/compare", response_model=CompareResponse)
def compare(request: CompareRequest) -> CompareResponse:
    """기준 옷과 상품의 공통 측정 항목을 비교한다."""
    items = compare_garments(request.reference, request.product)
    return CompareResponse(items=items, summary=summarize_fit(items))
