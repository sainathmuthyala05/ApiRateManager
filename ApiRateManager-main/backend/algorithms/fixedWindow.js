function fixedWindow({ limit, windowSizeMs, requests }) {

    // Validate input
    if (
        typeof limit !== "number" ||
        typeof windowSizeMs !== "number" ||
        !Array.isArray(requests) ||
        limit <= 0 ||
        windowSizeMs <= 0
    ) {
        throw new Error("Invalid input");
    }

    const windowCounts = {};
    const results = [];

    for (let time of requests) {

        // Find the fixed window
        const windowId = Math.floor(time / windowSizeMs);

        // Initialize counter
        if (windowCounts[windowId] === undefined) {
            windowCounts[windowId] = 0;
        }

        // Check request limit
        if (windowCounts[windowId] < limit) {

            windowCounts[windowId]++;

            results.push({
                timestamp: time,
                status: "Allowed",
                remaining: limit - windowCounts[windowId]
            });

        } else {

            results.push({
                timestamp: time,
                status: "Blocked",
                remaining: 0
            });

        }
    }

    return {
        algorithm: "Fixed Window",
        limit: limit,
        windowSizeMs: windowSizeMs,
        totalRequests: requests.length,

        allowedRequests: results.filter(
            r => r.status === "Allowed"
        ).length,

        blockedRequests: results.filter(
            r => r.status === "Blocked"
        ).length,

        results: results
    };
}

module.exports = fixedWindow;