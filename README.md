# TripSync

> Your AI-powered travel companion that plans, manages, optimizes and remembers every journey.

[![CI](https://github.com/yourusername/tripsync/workflows/CI/badge.svg)](https://github.com/yourusername/tripsync/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Overview

TripSync is a full-stack TravelTech + FinTech + AI platform that helps individuals, friends, and families manage their entire travel experience through one application.

### Key Features

- **AI Travel Planner**: Describe your trip in natural language → get complete itinerary with budgets, activities, and recommendations
- **Smart Expense Splitting**: 9 splitting methods (equal, family-wise, percentage, weighted, custom, etc.) with perfect rounding
- **Family & Group Management**: Create families within trips, assign representatives, manage permissions
- **Settlement Optimization**: Greedy debtor-creditor matching minimizes transfer count
- **UPI Payment Integration**: Generate deep links for Google Pay, PhonePe, etc.
- **Live Travel Copilot**: Real-time budget tracking, itinerary optimization, smart savings recommendations
- **Shared Memories**: Photo/video uploads with comments, reactions, and albums
- **Analytics & Reports**: Category/family/individual breakdowns, daily spending, post-trip PDF reports

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form, Zod, Recharts |
| **Backend** | Java 21, Spring Boot 3.2, Spring Security, Spring Data JPA, Flyway, PostgreSQL |
| **AI Service** | Python 3.11, FastAPI, OpenAI/Anthropic/Gemini, Pydantic, Jinja2 |
| **Database** | PostgreSQL 16 with Flyway migrations |
| **Cache/Queue** | Redis 7 |
| **Object Storage** | MinIO (S3-compatible) |
| **Auth** | JWT with refresh token rotation |
| **Deployment** | Docker, Docker Compose, GitHub Actions |

## Architecture

```
┌─────────────┐     HTTPS/REST      ┌────────────────────┐
│  Frontend   │ ◄─────────────────► │    Backend         │
│  (React)    │   JWT + JSON        │  (Spring Boot)     │
│  Port: 5173 │                     │  Port: 8080        │
└─────────────┘                     └─────────┬──────────┘
                                               │
                    ┌──────────────────────────┼──────────────┐
                    │                          ▼              ▼
                    │  ┌─────────────┐   ┌─────────────┐ ┌─────────┐
                    │  │ PostgreSQL  │   │   Redis     │ │  MinIO  │
                    │  │  (Primary)  │   │  (Cache)    │ │ (S3)    │
                    │  └─────────────┘   └─────────────┘ └─────────┘
                    │
                    │  ┌─────────────────────────────────────────┐
                    └►│         AI Service (FastAPI)            │
                       │  Port: 8000  ◄──► LLM Providers         │
                       └─────────────────────────────────────────┘
```

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Java 21 (for local backend development)
- Node.js 20+ (for local frontend development)
- Python 3.11+ (for local AI service development)

### Development Setup

1. **Clone and configure**
   ```bash
   git clone <repo-url>
   cd tripsync
   cp .env.example .env
   # Edit .env with your API keys
   ```

2. **Start all services**
   ```bash
   docker compose up -d
   ```

3. **Access services**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:8080/api
   - AI Service: http://localhost:8000
   - MinIO Console: http://localhost:9001 (minioadmin/minioadmin)
   - API Docs: http://localhost:8080/api/swagger-ui.html

### Local Development (without Docker)

**Backend:**
```bash
cd backend
cp ../.env.example .env
./mvnw spring-boot:run
```

**Frontend:**
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

**AI Service:**
```bash
cd ai-service
cp .env.example .env
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

## Project Structure

```
tripsync/
├── frontend/                 # React + TypeScript + Vite
│   ├── src/
│   │   ├── components/       # Shared UI components
│   │   ├── pages/            # Route-level pages
│   │   ├── features/         # Feature-specific logic
│   │   ├── hooks/            # Custom React hooks
│   │   ├── services/         # API clients, TanStack Query hooks
│   │   ├── types/            # TypeScript interfaces
│   │   ├── utils/            # Helpers
│   │   └── routes/           # Router configuration
│   └── Dockerfile
│
├── backend/                  # Spring Boot 3.x (Java 21)
│   ├── src/main/java/com/tripsync/
│   │   ├── auth/             # JWT, registration, login
│   │   ├── user/             # Profile, preferences
│   │   ├── trip/             # Trip CRUD, participants, invitations
│   │   ├── family/           # Family CRUD, members
│   │   ├── expense/          # Expense CRUD, categories, audit
│   │   ├── splitting/        # Split engine, validation
│   │   ├── settlement/       # Balance calc, optimization
│   │   ├── payment/          # Payments, UPI intents, webhooks
│   │   ├── media/            # Upload, signed URLs, comments
│   │   ├── analytics/        # Aggregations, reports
│   │   ├── notification/     # In-app notifications
│   │   └── ai/               # AI service client
│   └── src/main/resources/db/migration/  # Flyway SQL migrations
│
├── ai-service/               # FastAPI (Python 3.11+)
│   ├── app/
│   │   ├── api/v1/           # REST endpoints
│   │   ├── services/         # LLM client, prompt templates
│   │   ├── models/           # Pydantic schemas
│   │   ├── core/             # Config, security
│   │   └── tools/            # Function calling definitions
│   └── prompt_templates/     # Jinja2 templates
│
├── docs/                     # Documentation
├── docker-compose.yml        # Local development stack
├── .github/workflows/        # CI/CD pipelines
└── README.md
```

## Database Schema

Key tables:
- `users` - Authentication & profiles
- `trips` - Trip aggregate root
- `trip_participants` - Many-to-many users↔trips with roles
- `families` / `family_members` - Family groups within trips
- `expenses` / `expense_splits` - Core financial records
- `payments` / `payment_events` - Settlement records with idempotent webhooks
- `trip_itineraries` / `itinerary_days` / `itinerary_activities` - AI-generated plans
- `activity_progress` - Planned vs actual tracking
- `ai_recommendations` / `ai_conversations` - Copilot outputs
- `media` / `media_comments` - Shared memories

All financial amounts stored as **integer minor units** (paise for INR) to avoid floating-point errors.

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Refresh token
- `POST /api/v1/auth/logout` - Logout

### Trips
- `POST /api/v1/trips` - Create trip
- `GET /api/v1/trips` - List my trips
- `GET /api/v1/trips/{id}` - Get trip details
- `PATCH /api/v1/trips/{id}` - Update trip

### Expenses
- `POST /api/v1/trips/{id}/expenses` - Create expense
- `GET /api/v1/trips/{id}/expenses` - List expenses
- `POST /api/v1/expenses/{id}/splits` - Create/update splits
- `POST /api/v1/expenses/{id}/splits/validate` - Validate custom splits

### Settlements
- `GET /api/v1/trips/{id}/balances` - Get all balances
- `GET /api/v1/trips/{id}/settlements/optimize` - Optimized transfers
- `POST /api/v1/trips/{id}/settlements` - Record settlement

### AI Planner
- `POST /api/v1/trips/{id}/itineraries/generate` - Generate itinerary
- `GET /api/v1/trips/{id}/itineraries` - List itineraries

### AI Copilot
- `WS /api/v1/trips/{id}/copilot/ws` - Real-time chat
- `POST /api/v1/trips/{id}/copilot/chat` - Single message
- `GET /api/v1/trips/{id}/copilot/savings` - Smart savings
- `GET /api/v1/trips/{id}/copilot/optimize` - Itinerary optimization

Full API docs available at `/api/swagger-ui.html` when running locally.

## AI Service Architecture

The AI service is a separate FastAPI application that:
1. Receives requests from the backend
2. Renders Jinja2 prompt templates with trip context
3. Calls LLM providers (OpenAI, Anthropic, Gemini) via unified client
4. Validates structured JSON responses
5. Returns typed responses to backend

**Provider Abstraction**: Swap LLM providers without changing business logic.

**Tools/Function Calling**: AI invokes backend endpoints via authenticated HTTP calls.

## Security

- BCrypt password hashing (cost 12)
- JWT RS256 with 15-min access tokens
- Refresh token rotation with reuse detection
- Role-based + trip-level authorization
- Bean Validation on all inputs
- Signed S3 URLs for file uploads
- Idempotent payment event processing
- Audit logs for all financial changes
- Rate limiting on auth/AI endpoints
- CORS restricted to frontend origin

## Testing

```bash
# Backend
cd backend && ./mvnw test

# Frontend
cd frontend && npm run test:run

# AI Service
cd ai-service && pytest -v

# E2E (when implemented)
cd frontend && npm run test:e2e
```

## Deployment

### Production Docker Compose
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Environment Variables
See `.env.example` for all required variables.

### CI/CD
GitHub Actions workflow (`.github/workflows/ci.yml`) runs:
- Backend: tests, checkstyle, build
- Frontend: lint, typecheck, tests, build
- AI Service: ruff, mypy, pytest
- Docker image builds on main branch push

## Development Roadmap

| Phase | Focus | Status |
|-------|-------|--------|
| 0 | Analysis & Architecture | ✅ Complete |
| 1 | Foundation (this setup) | ✅ Complete |
| 2 | Auth & Trip Management | 🔄 Next |
| 3 | Expense Management | ⏳ Pending |
| 4 | Settlements & Payments | ⏳ Pending |
| 5 | AI Travel Planner | ⏳ Pending |
| 6 | Live Travel Copilot | ⏳ Pending |
| 7 | Memories & Analytics | ⏳ Pending |
| 8 | Testing & Deployment | ⏳ Pending |

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Acknowledgments

- Spring Boot team for the excellent framework
- React team for the frontend library
- FastAPI for the modern Python API framework
- All open-source contributors whose libraries make this possible