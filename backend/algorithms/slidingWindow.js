
function slidingWindow({ limit, windowSizeMs, requests }) {
    let previousWindowCount = 0;
    let currentWindowCount = 0;
    let currentWindow = -1;

    const results = [];

    for (const timestamp of requests) {
        const windowId = Math.floor(timestamp / windowSizeMs);

        // Move to the next window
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

        const elapsedTime = timestamp % windowSizeMs;

        const previousWeight =
            1 - (elapsedTime / windowSizeMs);

        const estimatedCount =
            previousWindowCount * previousWeight +
            currentWindowCount;

        if (estimatedCount < limit) {
            currentWindowCount++;

            results.push({
                timestamp,
                status: "allowed",
                estimatedCount
            });
        } else {
            results.push({
                timestamp,
                status: "blocked",
                estimatedCount
            });
        }
    }

    const allowedCount = results.filter(
        request => request.status === "allowed"
    ).length;

    return {
        algorithm: "slidingWindow",
        totalRequests: results.length,
        allowedCount,
        blockedCount: results.length - allowedCount,
        results
    };
}

module.exports = slidingWindow;
