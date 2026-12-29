# TripSync Test Report

Last Updated: 2026-12-29

## Latest Results
| Component | Command | Result |
|---|---|---|
| Frontend Lint | npm run lint | PASS |
| Frontend Typecheck | npm run typecheck | PASS |
| Frontend Build | npm run build | PASS |
| Frontend Unit Tests | npm run test:run | PASS (1) |
| Backend Compile | mvn compile | PASS |
| Backend Unit Tests | mvn test -Dtest=... | PASS (9) |
| Backend Integration Tests | mvn test (isolated PostgreSQL) | PASS (21) |
| Backend Full Test Suite | mvn test (isolated PostgreSQL) | PASS (30) |
| AI Service Tests | pytest | PASS (7) |
| AI Service Lint | ruff check . | PASS |

## Backend Integration Test Setup

The integration tests use Testcontainers by default. To use a disposable local PostgreSQL database instead, set these variables before running `mvn test`:

```powershell
$env:TEST_DATABASE_URL = "jdbc:postgresql://localhost:5432/tripsync_integration_test"
$env:TEST_DATABASE_USERNAME = "<test database user>"
$env:TEST_DATABASE_PASSWORD = "<test database password>"
```

The test database must be disposable because Flyway applies the application migrations to it.
