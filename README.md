# API Rate Manager

A restaurant queue application and rate-limiting simulator. Customers can request a queue token while restaurant staff manage waiting, called, and completed tokens. The backend also exposes simulation endpoints for three rate-limiting algorithms.

## Features

- Customer token generation with rate-limit feedback.
- Restaurant queue management: call next, mark completed, refresh, and reset.
- Configurable policy selection and limits for Fixed Window, Sliding Window, and Token Bucket.
- Standalone API endpoints for simulating each algorithm with timestamped requests.
- In-memory queue and rate-limiter state; no database or API credentials are required.

## Rate-limiting algorithms

- **Fixed Window Counter** counts requests in fixed, aligned time windows. It is simple and efficient, but a burst around a window boundary can allow requests from both adjacent windows close together.
- **Sliding Window Counter** combines the current window's count with a weighted portion of the previous window. This smooths boundary bursts with a small amount of state.
- **Token Bucket** replenishes tokens at a configured rate up to a capacity. A request consumes its configured cost; bursts are allowed while tokens are available and throttled after the bucket is depleted.

## Architecture

- `frontend/`: React, TypeScript, and Vite customer and restaurant-management interface.
- `backend/`: Node.js and Express API, queue service, rate-limit algorithms, and API tests.
- `docs/API_CONTRACT.md`: request/response contract and implemented endpoints.

The frontend sends requests to the Express API at `VITE_API_URL`. The backend accepts the configured frontend origin through `CLIENT_ORIGIN` and listens on `PORT` (default `3000`).

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Local setup

Install and start the backend in one terminal:

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm start
```

By default, the API is available at `http://localhost:3000`. `PORT` and `CLIENT_ORIGIN` can be set in `backend/.env`.

In another terminal, install and start the frontend:

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Set `VITE_API_URL` in `frontend/.env.local` to the backend API base URL, including `/api`, if it differs from `http://localhost:3000/api`.

## Checks

Run backend tests:

```powershell
cd backend
npm test
```

Build and lint the frontend:

```powershell
cd frontend
npm run build
npm run lint
```

## API examples

Simulate Fixed Window (timestamps are milliseconds and must be sorted):

```json
{
  "limit": 5,
  "windowSizeMs": 1000,
  "requests": [0, 100, 200, 1100]
}
```

Send this body to `POST /api/rate-limit/fixed-window`. The other simulation endpoints are `/api/rate-limit/sliding-window` and `/api/rate-limit/token-bucket`; Token Bucket accepts `capacity`, `refillRate` (tokens per second), optional `requestCost`, and `requests`.

Restaurant endpoints and response shapes are documented in [docs/API_CONTRACT.md](docs/API_CONTRACT.md).

## Deployment

A suitable split deployment is **Render** for the Express backend and **Vercel** for the Vite frontend:

1. Create a Render Web Service from this repository with root directory `backend`, build command `npm install`, and start command `npm start`. Configure `CLIENT_ORIGIN` to the deployed frontend's exact origin (for example, `https://your-app.vercel.app`). Render supplies `PORT`.
2. Deploy `frontend/` as a Vercel project. Set `VITE_API_URL` to the public backend URL followed by `/api` (for example, `https://your-service.onrender.com/api`) and redeploy after setting it.
3. Keep secrets out of frontend variables; the current app does not require API keys.

Free-tier availability and limits can change. A free Render service may sleep when idle and cold-start on its next request. Since queue and rate-limiter state are in memory, a restart or sleep can clear them; persistent production queues would require external storage.

No screenshots are included because the repository currently has no captured application screenshots.
