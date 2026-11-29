# TripSync free deployment

## Architecture

- `frontend/`: Vercel static Vite deployment.
- `backend/`: Render free Docker web service running Spring Boot.
- `ai-service/`: Render free Docker web service running FastAPI.
- PostgreSQL: Neon free PostgreSQL database.
- Redis: optional Upstash free Redis database. Leave `REDIS_URL` empty if Redis is not required by the deployed features.
- AI: Google Gemini API free tier, configured with `GEMINI_API_KEY` and `AI_GEMINI_API_KEY`.

The repository includes [`render.yaml`](./render.yaml) as a Render Blueprint. Both Render services have `autoDeploy: true`, so pushes to the connected branch automatically rebuild and deploy them.

## One-time provider setup

1. Push this repository to GitHub, including `render.yaml`.
2. In Vercel, import the repository and set **Root Directory** to `frontend`. Keep the existing `frontend/vercel.json`. Add this environment variable:
   - `VITE_API_URL=https://<backend-render-host>/api`
3. In Render, create a new Blueprint from the repository and select `render.yaml`.
4. Create a Neon PostgreSQL database and copy its connection values into the `tripsync-backend` service:
   - `DATABASE_URL=jdbc:postgresql://<neon-host>/<database>?sslmode=require`
   - `DB_USERNAME=<neon-user>`
   - `DB_PASSWORD=<neon-password>`
5. Set the generated service URLs after the first deploy:
   - backend `FRONTEND_URL=https://<vercel-host>`
   - backend `AI_SERVICE_URL=https://<ai-render-host>`
   - AI `BACKEND_URL=https://<backend-render-host>`
   - backend `AI_SERVICE_API_KEY=<one-long-random-value>`
   - AI `BACKEND_AI_API_KEY=<the-same-value>`
6. Add one Gemini API key to both Render services:
   - backend: `AI_GEMINI_API_KEY`
   - AI service: `GEMINI_API_KEY`
7. Redeploy the backend and AI service once after setting the secrets. Do not commit these values to Git.

## Automatic deployment

- Vercel deploys every push to the connected production branch and creates preview deployments for pull requests.
- Render deploys every push to the connected production branch because both services use `autoDeploy: true`.
- GitHub Actions in `.github/workflows/ci.yml` continues to run tests on pushes and pull requests.

## Important free-tier limitations

Render free services sleep when idle, so the first request after inactivity can be slow. Neon free databases may also suspend when idle. Free tiers are suitable for a demo or low-traffic deployment, not production reliability. Media uploads currently need an S3-compatible provider; configure `S3_*` variables before relying on persistent media storage.
