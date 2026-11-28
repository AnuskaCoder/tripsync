from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # App
    app_name: str = "TripSync AI Service"
    environment: str = "development"
    log_level: str = "INFO"
    api_prefix: str = "/api/v1"

    # LLM Providers
    openai_api_key: Optional[str] = None
    anthropic_api_key: Optional[str] = None
    gemini_api_key: Optional[str] = None
    default_llm_provider: str = "openai"
    default_llm_model: str = "gpt-4-turbo-preview"

    # Backend Callback
    backend_url: str = "http://localhost:8080"
    backend_ai_api_key: str = "ai-service-secret"

    # Redis (optional)
    redis_url: Optional[str] = None

    # Rate Limiting
    rate_limit_requests_per_minute: int = 60


@lru_cache()
def get_settings() -> Settings:
    return Settings()