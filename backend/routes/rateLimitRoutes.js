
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

        if (
            !request ||
            typeof request !== "object" ||
            Array.isArray(request)
        ) {
            return `Request ${i + 1} must be an object.`;
        }

        if (
            typeof request.timestamp !== "number" ||
            !Number.isFinite(request.timestamp) ||
            request.timestamp < 0
        ) {
            return `Request ${i + 1} must have a valid non-negative timestamp.`;
        }
    }

    return null;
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
            requests
        });

        res.json(result);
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
            requests
        });

        res.json(result);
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
            requests,
            requestCost
        });

        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
