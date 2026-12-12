const express = require("express");
const router = express.Router();

const fixedWindow = require("../algorithms/fixedWindow");
const slidingWindow = require("../algorithms/slidingWindow");
const tokenBucket = require("../algorithms/tokenBucket");

// Fixed Window API
router.post("/fixed-window", (req, res) => {
    try {
        const { limit, windowSizeMs, requests } = req.body;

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
        const { limit, windowSizeMs, requests } = req.body;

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
        } = req.body;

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