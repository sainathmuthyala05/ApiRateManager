function tokenBucket({
    capacity,
    refillRate,
    requests,
    requestCost = 1
}) {
    let tokens = capacity;

    let lastRefillTimestamp =
        requests.length > 0 ? requests[0] : 0;

    const results = [];

    for (const timestamp of requests) {
        const elapsedMs = timestamp - lastRefillTimestamp;

        // Refill tokens based on elapsed time
        tokens = Math.min(
            capacity,
            tokens + elapsedMs * (refillRate / 1000)
        );

        lastRefillTimestamp = timestamp;

        if (tokens >= requestCost) {
            tokens -= requestCost;

            results.push({
                timestamp,
                status: "allowed",
                remainingTokens: Number(tokens.toFixed(4))
            });
        } else {
            results.push({
                timestamp,
                status: "blocked",
                remainingTokens: Number(tokens.toFixed(4))
            });
        }
    }

    const allowedCount = results.filter(
        request => request.status === "allowed"
    ).length;

    return {
        algorithm: "Token Bucket",
        totalRequests: results.length,
        allowedCount,
        blockedCount: results.length - allowedCount,
        results
    };
}

module.exports = tokenBucket;