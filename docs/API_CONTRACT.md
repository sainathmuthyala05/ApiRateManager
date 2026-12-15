# API Rate Manager – API Contract

## 1. Project Overview

API Rate Manager is a Rate Limiting Simulator and Benchmarking Platform.

It demonstrates how different rate-limiting algorithms control incoming requests and compares their behaviour.

## 2. Algorithms

The backend implements three algorithms:

1. Fixed Window Counter
2. Sliding Window Counter
3. Token Bucket

## 3. Standard Simulation Configuration

Our first common test scenario:

| Parameter | Value |
|---|---|
| Maximum requests | 10 |
| Time window | 100 milliseconds |
| Simulated requests | 15 |
| Time unit | Milliseconds |

This is our initial benchmark scenario. Users can configure different values later.

## 4. Input Format

### Fixed Window and Sliding Window Counter

```json
{
  "algorithm": "fixedWindow",
  "limit": 10,
  "windowSizeMs": 100,
  "requests": [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 100, 110, 120, 130]
}
```

### Token Bucket

```json
{
  "algorithm": "tokenBucket",
  "capacity": 10,
  "refillRate": 100,
  "requests": [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 100, 110, 120, 130]
}
```

`refillRate` means tokens added per second. The bucket starts full.

## 5. Output Format

Every algorithm must return a common result structure.

```json
{
  "algorithm": "fixedWindow",
  "totalRequests": 15,
  "allowedCount": 10,
  "blockedCount": 5,
  "results": [
    {
      "timestamp": 0,
      "status": "allowed"
    },
    {
      "timestamp": 10,
      "status": "allowed"
    }
  ]
}
```

The results array must contain one decision for every request.

The example shows the output structure; actual results must be calculated by the algorithm.

## 6. Common Rules

1. All timestamps are in milliseconds.
2. Requests must be processed in chronological order.
3. Every request must receive an allowed or blocked decision.
4. Allowed and blocked counts must be calculated correctly.
5. All algorithms must receive the same simulated traffic during comparison.
6. Simulations must use supplied timestamps instead of real system time.
7. Token Bucket uses capacity and refill rate instead of a fixed request limit and window.

## 7. Team Responsibilities

### Member 1 – Core Algorithms
- Implement all three algorithms.
- Test algorithm behaviour.
- Validate boundary conditions.
- Support benchmarking and integration.

### Member 2 – Backend
- Set up Node.js and Express.
- Create API endpoints.
- Integrate all three algorithms.
- Validate incoming data.
- Return simulation results to the frontend.

### Member 3 – Frontend
- Build the React interface.
- Provide algorithm selection.
- Allow users to configure simulation parameters.
- Display allowed and blocked requests.
- Show algorithm comparisons and visualisations.

## 8. Implemented API Endpoints

- `POST /api/rate-limit/fixed-window` – Run a Fixed Window simulation.
- `POST /api/rate-limit/sliding-window` – Run a Sliding Window simulation.
- `POST /api/rate-limit/token-bucket` – Run a Token Bucket simulation.
- `POST /api/restaurant/tokens` – Generate a restaurant queue token.
- `GET /api/restaurant/queue` – Read the queue and token statuses.
- `POST /api/restaurant/queue/next` – Call the next waiting token.
- `PATCH /api/restaurant/tokens/:tokenId/complete` – Complete a called token.
- `POST /api/restaurant/queue/reset` – Clear queue and rate-limiter state.
- `GET` and `PUT /api/restaurant/config` – Read or update the active policy.

Simulation requests must be sorted by non-decreasing timestamp.

## 9. Important Note

This document defines the initial integration contract. Any changes to input/output formats must be discussed and agreed upon by the team before implementation.