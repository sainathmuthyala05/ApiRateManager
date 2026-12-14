ApiRateManager – Frontend

Project Overview

ApiRateManager is a Developer Rate Limiting Simulator and Benchmarking Platform.

The frontend is built using React, TypeScript, and Vite. It provides an interactive dashboard to run rate-limiting simulations, compare algorithms, and view benchmark results.

Technologies Used

- React
- TypeScript
- Vite
- CSS
- XLSX export library

Features

- Select Fixed Window, Sliding Window, and Token Bucket algorithms.
- Configure simulation parameters.
- Generate and simulate request traffic.
- View allowed and blocked requests.
- Compare the results of all three algorithms.
- Run a Boundary Burst Test.
- View simulation statistics and request timelines.
- Export benchmark results to Excel.

Project Setup

1. Install dependencies

Open a terminal in the frontend directory and run:

npm install

2. Start the backend

Start the ApiRateManager backend separately. The frontend currently connects to the backend at:

"http://localhost:3000"

3. Start the frontend

npm run dev

Open the local URL displayed in the terminal, usually:

"http://localhost:5173"

Production Build

To check and build the frontend:

npm run build

Backend API Endpoints

The frontend uses these simulation endpoints:

- "POST /api/rate-limit/fixed-window"
- "POST /api/rate-limit/sliding-window"
- "POST /api/rate-limit/token-bucket"

The backend must be running for simulations to work.

Team Responsibility

Frontend development: React dashboard, simulation controls, result display, comparison interface, and Excel export.

Backend development: Rate-limiting algorithm implementation and API integration.