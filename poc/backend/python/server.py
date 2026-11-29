import os
import time
from datetime import datetime, timezone
from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel, Field

VERSION = "1.0.0"
STARTED = time.monotonic()

app = FastAPI(
    title = "AREA Server",
    description = "AREA backend spike",
    version = VERSION,
    docs_url = "/docs",
    openapi_url = "/openapi.json",
    redoc_url = None,
)

class StatusResponse(BaseModel):
    status: Literal["ok"]
    version: str
    timestamp: datetime
    uptime: float = Field(description="seconds")

@app.get(
    "/status",
    response_model=StatusResponse,
    summary="Service health probe",
    description="Returns service status, uptime and version",
    tags=["health"],
)
def get_status() -> StatusResponse:
    return StatusResponse(
        status="ok",
        version=VERSION,
        timestamp=datetime.now(timezone.utc),
        uptime=time.monotonic() - STARTED,
    )
