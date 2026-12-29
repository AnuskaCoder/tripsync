# TripSync External API & Integration Requirements

Last Updated: 2026-12-23

No paid external APIs are enabled without explicit user approval. Configure via environment variables.

| Integration | Env Vars | Behavior When Unconfigured |
|---|---|---|
| PostgreSQL | DATABASE_URL, DB_USERNAME, DB_PASSWORD | Required for backend startup |
| LLM Provider | AI_GEMINI_API_KEY / GEMINI_API_KEY / AI_OPENAI_API_KEY / OPENAI_API_KEY / AI_ANTHROPIC_API_KEY / ANTHROPIC_API_KEY | Returns structured error / deterministic fallback |
| S3 / MinIO | S3_ENDPOINT, S3_ACCESS_KEY, S3_SECRET_KEY, S3_BUCKET, S3_REGION | Clear configuration error when unreachable |
| Google Maps / Places / Routes | GOOGLE_MAPS_API_KEY | Falls back to Haversine distance & speed-based travel-time estimates (dataSource: ESTIMATE) |
| Weather API | WEATHER_API_KEY | Returns unavailable notice (dataSource: ESTIMATE) |
| SMTP / Email | MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM | Logs email payload and persists in-app notification |
| Redis | REDIS_URL | Optional; features degrade gracefully |
| Payment Webhooks | RAZORPAY_WEBHOOK_SECRET, PHONEPE_SALT_KEY | Manual UPI intent + manual verification remain functional |