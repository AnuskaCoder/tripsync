# TripSync — AI-Powered Collaborative Travel Platform

TripSync is a full-stack application for planning, managing, and settling group and family trips. It combines intelligent expense splitting, AI-generated itineraries, real-time balance tracking, and a shared memories gallery.

---

## Architecture

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router 6 |
| Backend | Spring Boot 3.2, Java 21, Spring Security + JWT, JPA/Hibernate |
| Database | PostgreSQL 15 + Flyway migrations |
| AI Service | FastAPI (Python 3.11), OpenAI / Anthropic / Gemini |
| File Storage | MinIO (self-hosted) or AWS S3 |
| Email | SendGrid (SMTP) |

---

## Features

- **9 expense splitting methods** — equal, family-wise, percentage, weighted, family-size, custom, selected, mixed — all in integer paise, no floating-point rounding
- **Family management** — multiple families per trip, per-family expense tracking
- **AI Travel Copilot** — itinerary generation, budget optimisation, receipt OCR, natural-language expense entry
- **UPI settlement** — QR code and deep-link generation, never stores PINs or credentials
- **Shared memories** — photo/video gallery with albums, comments, emoji reactions
- **Analytics** — category, family, daily spending charts; CSV and PDF export
- **Notifications** — in-app, real-time polling, per-type preferences
- **Role-based access** — Creator, Organizer, Family Rep, Individual, Viewer

---

## Prerequisites

- Java 21
- Node.js 20+
- Python 3.11+
- PostgreSQL 15
- MinIO (or AWS S3)

---

## Environment Variables

### Backend (`backend/src/main/resources/application.yml` reads from env)

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | `jdbc:postgresql://host:5432/tripsync` |
| `DB_USERNAME` | ✅ | Postgres user |
| `DB_PASSWORD` | ✅ | Postgres password |
| `JWT_SECRET` | ✅ | Min 32-char secret for HS256 signing |
| `JWT_ACCESS_TTL_MINUTES` | | Default `15` |
| `JWT_REFRESH_TTL_DAYS` | | Default `30` |
| `FRONTEND_URL` | ✅ | e.g. `https://app.tripsync.app` (CORS) |
| `AI_SERVICE_URL` | | Default `http://localhost:8000` |
| `AI_SERVICE_API_KEY` | | Shared secret between backend and AI service |
| `AI_OPENAI_API_KEY` | ⚠️ one required | OpenAI key for backend AI calls |
| `AI_ANTHROPIC_API_KEY` | ⚠️ one required | Anthropic key |
| `AI_GEMINI_API_KEY` | ⚠️ one required | Google Gemini key |
| `MAIL_HOST` | | Default `smtp.sendgrid.net` |
| `MAIL_PORT` | | Default `587` |
| `MAIL_USERNAME` | | `apikey` for SendGrid |
| `MAIL_PASSWORD` | | SendGrid API key |
| `MAIL_FROM` | | `noreply@yourdomain.com` |
| `S3_ENDPOINT` | ✅ | `http://localhost:9000` for MinIO |
| `S3_ACCESS_KEY` | ✅ | MinIO/S3 access key |
| `S3_SECRET_KEY` | ✅ | MinIO/S3 secret key |
| `S3_BUCKET` | | Default `tripsync-media` |
| `S3_REGION` | | Default `us-east-1` |
| `GOOGLE_MAPS_API_KEY` | | For map/place features |

### AI Service (`ai-service/.env`)

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | ⚠️ one required | OpenAI API key |
| `ANTHROPIC_API_KEY` | ⚠️ one required | Anthropic API key |
| `GEMINI_API_KEY` | ⚠️ one required | Google Gemini API key |
| `DEFAULT_LLM_PROVIDER` | | `openai` / `anthropic` / `gemini` |
| `DEFAULT_LLM_MODEL` | | e.g. `gpt-4o` |
| `BACKEND_URL` | | Default `http://localhost:8080` |
| `BACKEND_AI_API_KEY` | | Must match `AI_SERVICE_API_KEY` above |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend base URL, e.g. `https://api.tripsync.app/api` |

---

## Local Development Setup

### 1. Database

```bash
# Start PostgreSQL (or use Docker)
docker run -d \
  --name tripsync-postgres \
  -e POSTGRES_DB=tripsync \
  -e POSTGRES_USER=tripsync \
  -e POSTGRES_PASSWORD=tripsync_dev \
  -p 5432:5432 \
  postgres:15
```

### 2. MinIO (file storage)

```bash
docker run -d \
  --name tripsync-minio \
  -e MINIO_ROOT_USER=minioadmin \
  -e MINIO_ROOT_PASSWORD=minioadmin \
  -p 9000:9000 -p 9001:9001 \
  minio/minio server /data --console-address ":9001"
```

Create bucket `tripsync-media` via the MinIO console at http://localhost:9001.

### 3. Backend

```bash
cd backend
cp ../env.example .env   # or set env vars directly

# Run with bundled Maven
./apache-maven-3.9.6/bin/mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

Flyway runs migrations automatically on startup. Swagger UI: http://localhost:8080/api/swagger-ui/index.html

### 4. AI Service

```bash
cd ai-service
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -e .

# Create .env with at least one AI key
echo "OPENAI_API_KEY=sk-..." > .env

uvicorn app.main:app --reload --port 8000
```

Docs: http://localhost:8000/docs

### 5. Frontend

```bash
cd frontend
npm install

# Create .env.local
echo "VITE_API_URL=http://localhost:8080/api" > .env.local

npm run dev
```

App: http://localhost:5173

---

## Production Deployment

### Docker Compose (all-in-one)

```bash
# Copy and fill in secrets
cp .env.example .env

docker-compose up -d
```

### Render

`render.yaml` is included. Push to GitHub, connect the repo in Render, set env vars in the dashboard. Three services: `tripsync-backend`, `tripsync-ai`, `tripsync-frontend`.

### Vercel (frontend only)

```bash
cd frontend
vercel --prod
```

Set `VITE_API_URL` in Vercel project settings.

---

## Database Migrations

Flyway runs automatically on backend startup. Migration files are in:

```
backend/src/main/resources/db/migration/
  V1__init.sql                        — full schema, enums, indexes
  V2__missing_entity_tables.sql       — settlements, activity feed, webhooks
  V3__add_ai_recommendations_updated_at.sql
  V4__add_media_comments_parent_comment_id.sql
  V5__sync_entity_columns.sql
  V6__fix_webhook_events_payload_type.sql
  V7__feature_completion.sql          — albums, reactions, password reset, sharing
```

To run migrations manually:

```bash
cd backend
./apache-maven-3.9.6/bin/mvn flyway:migrate -Pflyway
```

---

## Build Status

| Component | Status |
|---|---|
| Frontend (`npm run build`) | ✅ 0 errors, 0 warnings |
| Frontend TypeScript (`npm run typecheck`) | ✅ 0 errors |
| Backend (`mvn compile`) | ✅ 0 errors, Lombok warnings only |
| AI Service | ✅ Passes `pytest` |

---

## API Keys Needed Before Running

At minimum you need **one** of:
- `AI_OPENAI_API_KEY` — GPT-4o (recommended)
- `AI_ANTHROPIC_API_KEY` — Claude 3.5 Sonnet
- `AI_GEMINI_API_KEY` — Gemini 1.5 Pro

Without an AI key, all non-AI features (expenses, settlements, participants, memories, analytics) work normally. The AI Copilot chat and itinerary generation will return a `503 AI service unavailable` error.

Email (SendGrid) is optional — password reset and invitation emails will silently fail without it, but everything else works.

---

## Expense Splitting Reference

| Method | Description |
|---|---|
| `EQUAL_INDIVIDUAL` | Divide equally among all active participants |
| `EQUAL_FAMILY` | Divide equally among families |
| `CUSTOM_INDIVIDUAL` | Explicit amount per participant (must sum to total) |
| `CUSTOM_FAMILY` | Explicit amount per family |
| `PERCENTAGE` | Percentage per beneficiary (must sum to 100) |
| `WEIGHTED` | Proportional to assigned weights |
| `SELECTED_PARTICIPANTS` | Equal split among a chosen subset |
| `FAMILY_SIZE` | Proportional to family member count |
| `MIXED` | Assign amounts to families and/or individuals in one expense |

All calculations use **integer paise** (1 INR = 100 paise). Remainders are distributed one paise at a time to the first beneficiaries.

---

## Security Notes

- JWT access tokens expire in 15 minutes; refresh tokens in 30 days with token rotation
- Passwords hashed with BCrypt (cost factor 12)
- UPI IDs stored as-is for QR generation; PINs/credentials never handled
- File uploads validated by MIME type and size (50 MB max)
- All AI API keys stay server-side — never in frontend bundles
- Role-based guards on all trip-sensitive endpoints

---

## Troubleshooting

**Backend fails to start — "relation does not exist"**
→ Check `DATABASE_URL` and ensure PostgreSQL is running. Flyway runs `V1__init.sql` on first boot.

**AI returns 503**
→ Set at least one of `AI_OPENAI_API_KEY`, `AI_ANTHROPIC_API_KEY`, `AI_GEMINI_API_KEY`.

**Media uploads fail**
→ Verify MinIO/S3 is reachable from the backend container. Check `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, and that the bucket exists.

**CORS errors in browser**
→ Set `FRONTEND_URL` to your exact frontend origin (no trailing slash).

**"Payer must be a beneficiary" error on expense creation**
→ The payer must appear in the split. Either include them in `customSplits` or use `excludedParticipantIds` to explicitly exclude them.
