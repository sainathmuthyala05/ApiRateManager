const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const test = require("node:test");
const rateLimitRoutes = require("../routes/rateLimitRoutes");

async function withApi(callback) {
    const app = express();
    app.use(express.json());
    app.use("/api/rate-limit", rateLimitRoutes);
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");

    try {
        const { port } = server.address();
        await callback(`http://127.0.0.1:${port}/api/rate-limit`);
    } finally {
        server.close();
        await once(server, "close");
    }
}

test("simulation endpoints return consistent allowed and blocked counts", async () => {
    await withApi(async baseUrl => {
        const cases = [
            {
                path: "fixed-window",
                body: { limit: 2, windowSizeMs: 100, requests: [0, 1, 2] }
            },
            {
                path: "sliding-window",
                body: { limit: 2, windowSizeMs: 100, requests: [0, 1, 2] }
            },
            {
                path: "token-bucket",
                body: { capacity: 2, refillRate: 1, requests: [0, 1, 2] }
            }
        ];

        for (const { path, body } of cases) {
            const response = await fetch(`${baseUrl}/${path}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body)
            });
            const result = await response.json();

            assert.equal(response.status, 200, path);
            assert.equal(result.allowedRequests, 2, path);
            assert.equal(result.blockedRequests, 1, path);
            assert.equal(result.results.length, body.requests.length, path);
            assert.deepEqual(
                result.results.map(request => request.status),
                ["allowed", "allowed", "blocked"],
                path
            );
        }
    });
});

test("simulation endpoints reject requests that are not chronological", async () => {
    await withApi(async baseUrl => {
        for (const path of ["fixed-window", "sliding-window", "token-bucket"]) {
            const response = await fetch(`${baseUrl}/${path}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    limit: 2,
                    windowSizeMs: 100,
                    capacity: 2,
                    refillRate: 1,
                    requests: [10, 5]
                })
            });
            const result = await response.json();

            assert.equal(response.status, 400, path);
            assert.match(result.error, /sorted by timestamp/, path);
        }
    });
});
