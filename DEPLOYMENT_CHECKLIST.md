# TripSync Deployment Checklist

## Prerequisites
- [ ] Neon PostgreSQL account
- [ ] Render account (for Backend + AI Service)
- [ ] Vercel account (for Frontend)
- [ ] GitHub repo connected to all platforms

---

## 1. Database: Neon PostgreSQL

### Create Database
1. Go to https://console.neon.tech
2. Create project → `tripsync-prod`
3. Create branch `main` (or use default)
4. Note connection details

### Required Environment Variables (Backend)
| Variable | Value |
|----------|-------|
| `DATABASE_URL` | `postgresql://user:pass@ep-xxx.region.aws.neon.tech/tripsync?sslmode=require` |
| `DB_USERNAME` | From Neon connection string |
| `DB_PASSWORD` | From Neon connection string |

### Run Migrations
```bash
# Flyway runs automatically on backend startup (application.yml: flyway.enabled=true)
# Or manually:
cd backend && ./mvnw flyway:migrate -Dflyway.url=$DATABASE_URL -Dflyway.user=$DB_USERNAME -Dflyway.password=$DB_PASSWORD -Pprod
```

---

## 2. Backend: Render (Web Service)

### Create Service
1. New Web Service → Connect GitHub repo
2. Root Directory: `backend`
3. Runtime: Docker
4. Dockerfile: `./Dockerfile`
5. Plan: Free (or Starter for production)

### Environment Variables (Render Dashboard → Environment)
| Variable | Value | Notes |
|----------|-------|-------|
| `SPRING_PROFILES_ACTIVE` | `prod` | |
| `DATABASE_URL` | *Neon connection string* | **Secret** |
| `DB_USERNAME` | *Neon username* | **Secret** |
| `DB_PASSWORD` | *Neon password* | **Secret** |
| `JWT_SECRET` | *Generate 64-char base64* | **Secret** - `openssl rand -base64 48` |
| `JWT_ACCESS_TTL_MINUTES` | `15` | |
| `JWT_REFRESH_TTL_DAYS` | `30` | |
| `FRONTEND_URL` | `https://tripsync-frontend.vercel.app` | Update after Vercel deploy |
| `AI_SERVICE_URL` | `https://tripsync-ai.onrender.com` | Update after AI service deploy |
| `AI_SERVICE_API_KEY` | *Shared secret* | **Secret** - `openssl rand -hex 32` |
| `AI_GEMINI_API_KEY` | *Your Gemini API key* | **Secret** - Get from https://aistudio.google.com |
| `AI_GEMINI_DEFAULT_MODEL` | `gemini-1.5-flash` | |
| `REDIS_URL` | *Redis connection* | **Secret** - Use Upstash or Render Redis |
| `MAIL_HOST` | `smtp.sendgrid.net` | |
| `MAIL_PORT` | `587` | |
| `MAIL_USERNAME` | `apikey` | |
| `MAIL_PASSWORD` | *SendGrid API key* | **Secret** |
| `MAIL_FROM` | `noreply@yourdomain.com` | |
| `S3_ENDPOINT` | *MinIO/S3 endpoint* | **Secret** |
| `S3_ACCESS_KEY` | *Access key* | **Secret** |
| `S3_SECRET_KEY` | *Secret key* | **Secret** |
| `S3_BUCKET` | `tripsync-media` | |
| `S3_REGION` | `us-east-1` | |
| `GOOGLE_MAPS_API_KEY` | *Optional* | **Secret** |
| `WEATHER_API_KEY` | *Optional* | **Secret** |

### Health Check
- Path: `/api/actuator/health`
- Render will auto-detect from `render.yaml`

### Build Command (auto from Dockerfile)
```dockerfile
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /app
COPY .mvn/ .mvn/
COPY mvnw pom.xml lombok.config ./
RUN mvn dependency:go-offline -B
COPY src/ src/
RUN mvn package -DskipTests -B
...
```

---

## 3. AI Service: Render (Web Service)

### Create Service
1. New Web Service → Connect GitHub repo
2. Root Directory: `ai-service`
3. Runtime: Docker
4. Dockerfile: `./Dockerfile`
5. Plan: Free

### Environment Variables
| Variable | Value | Notes |
|----------|-------|-------|
| `ENVIRONMENT` | `production` | |
| `LOG_LEVEL` | `INFO` | |
| `DEFAULT_LLM_PROVIDER` | `gemini` | |
| `DEFAULT_LLM_MODEL` | `gemini-1.5-flash` | |
| `GEMINI_API_KEY` | *Same as backend* | **Secret** |
| `OPENAI_API_KEY` | *Optional fallback* | **Secret** |
| `ANTHROPIC_API_KEY` | *Optional fallback* | **Secret** |
| `BACKEND_URL` | `https://tripsync-backend.onrender.com` | |
| `BACKEND_AI_API_KEY` | *Same as `AI_SERVICE_API_KEY` in backend* | **Secret** |
| `REDIS_URL` | *Same Redis as backend* | **Secret** |

### Health Check
- Path: `/health` (implemented in `main.py`)

---

## 4. Frontend: Vercel

### Create Project
1. Import GitHub repo
2. Root Directory: `frontend`
3. Framework Preset: Vite
4. Build Command: `npm run build`
5. Output Directory: `dist`

### Environment Variables (Vercel Dashboard → Settings → Environment Variables)
| Variable | Value | Environment |
|----------|-------|-------------|
| `VITE_API_URL` | `https://tripsync-backend.onrender.com/api` | Production |
| `VITE_API_URL` | `http://localhost:8080/api` | Preview/Development |

### Build Settings
- Node.js Version: 20.x
- Install Command: `npm ci`
- Output Directory: `dist`

---

## 5. Redis: Upstash (Recommended)

### Create Database
1. Go to https://console.upstash.com
2. Create Redis database → `tripsync-prod`
3. Region: Same as Render (Oregon/us-west-2 or Virginia/us-east-1)
4. Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`

### Format for Spring Boot
```
REDIS_URL=rediss://:TOKEN@HOST:PORT
# Or for Upstash REST:
# Use Lettuce with Upstash REST client (add dependency if needed)
```

---

## 6. Object Storage: MinIO (Self-hosted) or AWS S3

### Option A: MinIO on Render (Disk-backed)
- Create separate Render Disk service
- Mount persistent volume
- Expose via Render private network

### Option B: AWS S3 (Recommended for Production)
| Variable | Value |
|----------|-------|
| `S3_ENDPOINT` | `https://s3.us-east-1.amazonaws.com` |
| `S3_ACCESS_KEY` | `AKIAXXXXXXXXXXXXXXXX` |
| `S3_SECRET_KEY` | `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` |
| `S3_BUCKET` | `tripsync-media-prod` |
| `S3_REGION` | `us-east-1` |
| `S3_PATH_STYLE_ACCESS` | `false` |

---

## 7. Deployment Order (Critical)

```
1. Neon PostgreSQL (Database)
   ↓
2. Upstash Redis
   ↓
3. Backend (Render) → Wait for healthy + migrations complete
   ↓
4. AI Service (Render) → Wait for healthy
   ↓
5. Frontend (Vercel) → Set VITE_API_URL to backend URL
```

### Verify Each Step
```bash
# 1. Database
psql $DATABASE_URL -c "SELECT version();"

# 2. Redis
redis-cli -u $REDIS_URL ping

# 3. Backend
curl https://tripsync-backend.onrender.com/api/actuator/health
# Expected: {"status":"UP",...}

# 4. AI Service
curl https://tripsync-ai.onrender.com/health
# Expected: {"status":"healthy","service":"tripsync-ai"}

# 5. Frontend
# Visit https://tripsync-frontend.vercel.app
# Check browser console for API errors
```

---

## 8. Post-Deployment Verification

### Authentication Flow
- [ ] Register new user → Email verification (if enabled)
- [ ] Login → Receive access + refresh tokens
- [ ] Access protected route → Token auto-refresh on 401
- [ ] Logout → Tokens cleared, redirect to login
- [ ] Refresh token rotation → Old refresh token invalidated

### Core Features
- [ ] Create trip → Appears in dashboard
- [ ] Invite participant → Email sent (check SendGrid)
- [ ] Accept invitation → Join trip
- [ ] Add expense → Split calculation works
- [ ] View settlements → Balances calculated
- [ ] Record payment → Settlement updated
- [ ] Upload media → S3/MinIO upload works
- [ ] Generate AI itinerary → Returns valid JSON
- [ ] AI chat → Responds with context

### Monitoring
- [ ] Render logs: Backend + AI Service
- [ ] Vercel analytics: Frontend
- [ ] Neon metrics: Database CPU/connections
- [ ] Upstash metrics: Redis memory/ops

---

## 9. Rollback Plan

### Backend
```bash
# Render: Manual deploy → Select previous successful build
# Or: git revert <bad-commit> && push
```

### Frontend
```bash
# Vercel: Dashboard → Deployments → Promote previous deployment
```

### Database (Flyway)
```bash
# Flyway doesn't support down migrations by default
# Option 1: Restore Neon branch from instant restore point
# Option 2: Manually run compensating SQL
```

---

## 10. Secrets Generation Commands

```bash
# JWT Secret (64 chars base64)
openssl rand -base64 48

# API Keys (32 bytes hex)
openssl rand -hex 32

# Redis password (if self-hosted)
openssl rand -base64 32
```

---

## 11. Known Issues to Fix Before Deploy

### API Path Mismatches (42 endpoints)
- **Files to fix**: `expenseApi.ts`, `settlementApi.ts`, `mediaApi.ts`, `aiApi.ts`
- **Change**: Prepend `/v1` to all endpoint paths
- **Example**: `/trips/${tripId}/expenses` → `/v1/trips/${tripId}/expenses`

### Missing Backend Endpoint
- **Endpoint**: `GET /v1/trips/{tripId}/summary`
- **Needed by**: `tripApi.getTripDashboard()`
- **Location**: Add to `TripController.java`

### DTO Type Mismatches
- `authApi.logout()` - verify `RefreshTokenRequest` field name
- `authApi.updateProfile()` - align `Partial<User>` with `UserProfileUpdateRequest`

---

## 12. Support Contacts

| Service | Support |
|---------|---------|
| Neon | https://neon.tech/docs/support |
| Render | https://render.com/docs/support |
| Vercel | https://vercel.com/support |
| Upstash | https://upstash.com/docs/support |

---

*Generated: $(date)*
*TripSync v1.0.0*