from fastapi import APIRouter
from pydantic import BaseModel

from app.core.response import ApiResponse, success

router = APIRouter(tags=["health"])


class HealthData(BaseModel):
    status: str


@router.get(
    "/health",
    response_model=ApiResponse[HealthData],
    summary="服务健康检查",
)
def health_check() -> ApiResponse[HealthData]:
    return success(
        data=HealthData(status="healthy"),
        message="SpeakUp backend is running",
    )