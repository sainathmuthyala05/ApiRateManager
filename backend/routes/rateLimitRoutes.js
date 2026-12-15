
const express = require("express");
const router = express.Router();

const fixedWindow = require("../algorithms/fixedWindow");
const slidingWindow = require("../algorithms/slidingWindow");
const tokenBucket = require("../algorithms/tokenBucket");

// Common input validation
function validateRequests(requests) {
    if (!Array.isArray(requests)) {
        return "Requests must be an array.";
    }

    for (let i = 0; i < requests.length; i++) {
        const request = requests[i];

        const timestamp = typeof request === "number" ? request : request && request.timestamp;
        if (typeof timestamp !== "number" || !Number.isFinite(timestamp) || timestamp < 0) {
            return `Request ${i + 1} must have a valid non-negative timestamp.`;
        }
        if (i > 0) {
            const previousTimestamp = typeof requests[i - 1] === "number"
                ? requests[i - 1]
                : requests[i - 1].timestamp;
            if (timestamp < previousTimestamp) {
                return "Requests must be sorted by timestamp.";
            }
        }
    }

    return null;
}

function normalizeRequests(requests) {
    return requests.map(request => typeof request === "number" ? request : request.timestamp);
}

function withCommonCounts(result) {
    const allowed = result.allowedRequests ?? result.allowedCount ?? 0;
    const blocked = result.blockedRequests ?? result.blockedCount ?? 0;
    return {
        ...result,
        results: result.results.map(request => ({
            ...request,
            status: request.status.toLowerCase()
        })),
        allowedRequests: allowed,
        blockedRequests: blocked,
        allowedCount: allowed,
        blockedCount: blocked
    };
}

function validatePositiveNumber(value, field) {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value <= 0
    ) {
        return `${field} must be a positive number.`;
    }

    return null;
}

function validatePositiveInteger(value, field) {
    if (!Number.isInteger(value) || value <= 0) {
        return `${field} must be a positive integer.`;
    }

    return null;
}

// Fixed Window API
router.post("/fixed-window", (req, res) => {
    try {
        const { limit, windowSizeMs, requests } = req.body || {};

        const error =
            validatePositiveInteger(limit, "Limit") ||
            validatePositiveNumber(windowSizeMs, "Window size") ||
            validateRequests(requests);

        if (error) {
            return res.status(400).json({ error });
        }

        const result = fixedWindow({
            limit,
            windowSizeMs,
            requests: normalizeRequests(requests)
        });

        res.json(withCommonCounts(result));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Sliding Window API
router.post("/sliding-window", (req, res) => {
    try {
        const { limit, windowSizeMs, requests } = req.body || {};

        const error =
            validatePositiveInteger(limit, "Limit") ||
            validatePositiveNumber(windowSizeMs, "Window size") ||
            validateRequests(requests);

        if (error) {
            return res.status(400).json({ error });
        }

        const result = slidingWindow({
            limit,
            windowSizeMs,
            requests: normalizeRequests(requests)
        });

        res.json(withCommonCounts(result));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Token Bucket API
router.post("/token-bucket", (req, res) => {
    try {
        const {
            capacity,
            refillRate,
            requests,
            requestCost
        } = req.body || {};

        const error =
            validatePositiveNumber(capacity, "Capacity") ||
            validatePositiveNumber(refillRate, "Refill rate") ||
            validateRequests(requests) ||
            (requestCost !== undefined
                ? validatePositiveNumber(requestCost, "Request cost")
                : null);

        if (error) {
            return res.status(400).json({ error });
        }

        const result = tokenBucket({
            capacity,
            refillRate,
            requests: normalizeRequests(requests),
            requestCost
        });

        res.json(withCommonCounts(result));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
