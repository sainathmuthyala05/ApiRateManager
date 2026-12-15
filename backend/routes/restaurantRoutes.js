const express = require("express");
const restaurantService = require("../services/restaurantService");

const router = express.Router();
const ALGORITHMS = ["fixed-window", "sliding-window", "token-bucket"];

function positiveNumber(value, field) {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
        return `${field} must be a positive number.`;
    }
    return null;
}

function validateConfig(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return "Configuration must be an object.";
    }
    if (body.algorithm !== undefined && !ALGORITHMS.includes(body.algorithm)) {
        return "Algorithm must be fixed-window, sliding-window, or token-bucket.";
    }
    if (body.limit !== undefined) {
        if (!Number.isInteger(body.limit) || body.limit <= 0) return "Limit must be a positive integer.";
    }
    for (const [field, label] of [["windowSizeMs", "Window size"], ["capacity", "Capacity"], ["refillRate", "Refill rate"], ["requestCost", "Request cost"]]) {
        if (body[field] !== undefined) {
            const error = positiveNumber(body[field], label);
            if (error) return error;
        }
    }
    return null;
}

router.post("/tokens", (req, res) => {
    try {
        const result = restaurantService.generateToken();
        if (!result.allowed) {
            return res.status(429).json({
                error: "Token generation is temporarily rate-limited.",
                message: "Please wait and try again.",
                retryAfterMs: result.retryAfterMs,
                algorithm: result.algorithm
            });
        }
        return res.status(201).json(result);
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
});

router.get("/tokens", (req, res) => res.json({ tokens: restaurantService.getTokens() }));

router.get("/tokens/:tokenId", (req, res) => {
    const token = restaurantService.getToken(req.params.tokenId);
    if (!token) return res.status(404).json({ error: "Token not found." });
    return res.json({ token });
});

router.get("/queue", (req, res) => res.json(restaurantService.getQueueOverview()));

router.post("/queue/reset", (req, res) => {
    try {
        return res.json({
            message: "Queue reset successfully.",
            queue: restaurantService.resetQueue()
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
});

router.post("/queue/next", (req, res) => {
    const result = restaurantService.callNextToken();
    if (result.conflict) return res.status(409).json({ error: "Complete the currently called token first.", token: result.token });
    if (result.empty) return res.status(404).json({ error: "No waiting customers." });
    return res.json(result);
});

router.patch("/tokens/:tokenId/complete", (req, res) => {
    const result = restaurantService.completeToken(req.params.tokenId);
    if (!result) return res.status(404).json({ error: "Token not found." });
    if (result.invalidStatus) return res.status(409).json({ error: "Only a called token can be completed.", token: result.token });
    return res.json(result);
});

router.get("/config", (req, res) => res.json({ config: restaurantService.getConfig(), algorithms: ALGORITHMS }));

router.put("/config", (req, res) => {
    const error = validateConfig(req.body);
    if (error) return res.status(400).json({ error });
    return res.json({ config: restaurantService.updateConfig(req.body) });
});

module.exports = router;
