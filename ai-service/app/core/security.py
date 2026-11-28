from fastapi import HTTPException, Security, Depends
from fastapi.security import APIKeyHeader
from typing import Optional
from app.core.config import get_settings

settings = get_settings()

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


async def verify_api_key(api_key: str = Security(api_key_header)) -> str:
    if not api_key or api_key != settings.backend_ai_api_key:
        raise HTTPException(status_code=401, detail="Invalid API key")
    return api_key


def require_internal_call(api_key: str = Depends(verify_api_key)) -> str:
    return api_key