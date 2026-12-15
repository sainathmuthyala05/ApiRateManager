
const fixedWindow = require("../algorithms/fixedWindow");
const slidingWindow = require("../algorithms/slidingWindow");
const tokenBucket = require("../algorithms/tokenBucket");

// Same traffic for all three algorithms
const requests = [
    90, 91, 92, 93, 94,
    95, 96, 97, 98, 99,
    100, 101, 102, 103, 104,
    105, 106, 107, 108, 109
];

const fixedResult = fixedWindow({
    limit: 10,
    windowSizeMs: 100,
    requests
});

const slidingResult = slidingWindow({
    limit: 10,
    windowSizeMs: 100,
    requests
});

const bucketResult = tokenBucket({
    capacity: 10,
    refillRate: 10,
    requests
});

function getAllowedCount(result) {
    return result.allowedRequests ?? result.allowedCount;
}

function getBlockedCount(result) {
    return result.blockedRequests ?? result.blockedCount;
}

console.log("\n===== ALGORITHM COMPARISON =====\n");

console.table([
    {
        Algorithm: "Fixed Window",
        Total: fixedResult.totalRequests,
        Allowed: getAllowedCount(fixedResult),
        Blocked: getBlockedCount(fixedResult)
    },
    {
        Algorithm: "Sliding Window",
        Total: slidingResult.totalRequests,
        Allowed: getAllowedCount(slidingResult),
        Blocked: getBlockedCount(slidingResult)
    },
    {
        Algorithm: "Token Bucket",
        Total: bucketResult.totalRequests,
        Allowed: bucketResult.allowedCount,
        Blocked: bucketResult.blockedCount
    }
]);
