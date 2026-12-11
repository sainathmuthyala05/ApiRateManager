
if (!Number.isFinite(limit) || limit <= 0) {
    throw new Error("Limit must be a positive number");
}

if (!Number.isFinite(windowSizeMs) || windowSizeMs <= 0) {
    throw new Error("Window size must be a positive number");
}

if (!Array.isArray(requests)) {
    throw new Error("Requests must be an array");
}

if (
    requests.some(timestamp =>
        !Number.isFinite(timestamp) || timestamp < 0
    )
) {
    throw new Error("Request timestamps must be non-negative numbers");
}

if (requests.some((timestamp, index) =>
    index > 0 && timestamp < requests[index - 1]
)) {
    throw new Error("Request timestamps must be in chronological order");
}

function fixedWindow({ limit, windowSizeMs, requests }) {
    let currentWindow = -1;
    let requestCount = 0;

    const results = [];

    for (const timestamp of requests) {
        const windowId = Math.floor(timestamp / windowSizeMs);

        if (windowId !== currentWindow) {
            currentWindow = windowId;
            requestCount = 0;
        }

        if (requestCount < limit) {
            requestCount++;

            results.push({
                timestamp,
                status: "allowed"
            });
        } else {
            results.push({
                timestamp,
                status: "blocked"
            });
        }
    }

    const allowedCount = results.filter(
        request => request.status === "allowed"
    ).length;

    return {
        algorithm: "fixedWindow",
        totalRequests: results.length,
        allowedCount,
        blockedCount: results.length - allowedCount,
        results
    };
}

module.exports = fixedWindow;
