function slidingWindow({ limit, windowSizeMs, requests }) {
    // Validate input
    if (
        typeof limit !== "number" ||
        typeof windowSizeMs !== "number" ||
        !Number.isInteger(limit) ||
        limit <= 0 ||
        !Number.isFinite(windowSizeMs) ||
        windowSizeMs <= 0 ||
        !Array.isArray(requests) ||
        !requests.every(
            timestamp =>
                typeof timestamp === "number" &&
                Number.isFinite(timestamp) &&
                timestamp >= 0
        )
    ) {
        throw new Error("Invalid input");
    }

    // Requests must be in chronological order
    for (let i = 1; i < requests.length; i++) {
        if (requests[i] < requests[i - 1]) {
            throw new Error("Requests must be sorted by timestamp");
        }
    }

    let previousWindowCount = 0;
    let currentWindowCount = 0;
    let currentWindow = -1;

    const results = [];

    for (const timestamp of requests) {

        // Identify current window
        const windowId = Math.floor(timestamp / windowSizeMs);

        // Move to next window
        if (windowId !== currentWindow) {

            const windowsPassed = windowId - currentWindow;

            if (windowsPassed === 1) {
                previousWindowCount = currentWindowCount;
            } else {
                previousWindowCount = 0;
            }

            currentWindowCount = 0;
            currentWindow = windowId;
        }

        // Calculate elapsed time in current window
        const elapsedTime = timestamp % windowSizeMs;

        // Calculate previous window weight
        const previousWeight =
            1 - (elapsedTime / windowSizeMs);

        // Calculate estimated request count
        const estimatedCount =
            previousWindowCount * previousWeight +
            currentWindowCount;

        // Check request limit
        if (estimatedCount < limit) {

            currentWindowCount++;

            results.push({
                timestamp: timestamp,
                status: "Allowed",
                estimatedCount: estimatedCount
            });

        } else {

            results.push({
                timestamp: timestamp,
                status: "Blocked",
                estimatedCount: estimatedCount
            });
        }
    }

    const allowedCount = results.filter(
        request => request.status === "Allowed"
    ).length;

    return {
        algorithm: "Sliding Window",
        limit: limit,
        windowSizeMs: windowSizeMs,
        totalRequests: requests.length,
        allowedRequests: allowedCount,
        blockedRequests: results.length - allowedCount,
        results: results
    };
}

module.exports = slidingWindow;