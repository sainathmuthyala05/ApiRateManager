const fixedWindow = require("../algorithms/fixedWindow");
const slidingWindow = require("../algorithms/slidingWindow");
const tokenBucket = require("../algorithms/tokenBucket");

const DEFAULT_CONFIG = {
    algorithm: "fixed-window",
    limit: 5,
    windowSizeMs: 60 * 1000,
    capacity: 5,
    refillRate: 1,
    requestCost: 1
};

const tokens = [];
const requestTimestamps = [];
let config = { ...DEFAULT_CONFIG };
let nextTokenNumber = 1;
let currentCalledTokenId = null;

function getAlgorithmResult(timestamp) {
    requestTimestamps.push(timestamp);

    if (config.algorithm === "sliding-window") {
        return slidingWindow({
            limit: config.limit,
            windowSizeMs: config.windowSizeMs,
            requests: requestTimestamps
        });
    }

    if (config.algorithm === "token-bucket") {
        return tokenBucket({
            capacity: config.capacity,
            refillRate: config.refillRate,
            requestCost: config.requestCost,
            requests: requestTimestamps
        });
    }

    return fixedWindow({
        limit: config.limit,
        windowSizeMs: config.windowSizeMs,
        requests: requestTimestamps
    });
}

function publicToken(token) {
    return token ? { ...token } : null;
}

function getQueueOverview() {
    const waitingTokens = tokens.filter(token => token.status === "waiting");
    const completedTokens = tokens.filter(token => token.status === "completed");
    const currentToken = tokens.find(token => token.id === currentCalledTokenId) || null;

    return {
        totalGenerated: tokens.length,
        waitingCustomers: waitingTokens.length,
        completedTokens: completedTokens.length,
        currentCalledToken: publicToken(currentToken),
        tokens: tokens.map(publicToken)
    };
}

function generateToken() {
    const timestamp = Math.max(Date.now(), requestTimestamps.at(-1) || 0);
    const result = getAlgorithmResult(timestamp);
    const decision = result.results.at(-1);
    const allowed = decision.status.toLowerCase() === "allowed";

    if (!allowed) {
        return {
            allowed: false,
            retryAfterMs: config.algorithm === "token-bucket"
                ? Math.ceil((config.requestCost - (decision.remainingTokens || 0)) / config.refillRate * 1000)
                : config.windowSizeMs,
            algorithm: config.algorithm
        };
    }

    const token = {
        id: `token-${String(nextTokenNumber).padStart(4, "0")}`,
        tokenNumber: `A${String(nextTokenNumber).padStart(3, "0")}`,
        status: "waiting",
        createdAt: new Date(timestamp).toISOString(),
        algorithm: config.algorithm
    };

    nextTokenNumber += 1;
    tokens.push(token);

    return {
        allowed: true,
        token: publicToken(token),
        queue: getQueueOverview()
    };
}

function getTokens() {
    return tokens.map(publicToken);
}

function getToken(tokenId) {
    return publicToken(tokens.find(token => token.id === tokenId));
}

function callNextToken() {
    if (currentCalledTokenId) {
        const currentToken = getToken(currentCalledTokenId);
        return { conflict: true, token: currentToken };
    }

    const nextToken = tokens.find(token => token.status === "waiting");
    if (!nextToken) {
        return { empty: true };
    }

    nextToken.status = "called";
    currentCalledTokenId = nextToken.id;
    return { token: publicToken(nextToken), queue: getQueueOverview() };
}

function completeToken(tokenId) {
    const token = tokens.find(item => item.id === tokenId);
    if (!token) return null;
    if (token.status !== "called") return { invalidStatus: true, token: publicToken(token) };

    token.status = "completed";
    currentCalledTokenId = null;
    return { token: publicToken(token), queue: getQueueOverview() };
}

function getConfig() {
    return { ...config };
}

function resetQueue() {
    tokens.splice(0, tokens.length);
    requestTimestamps.splice(0, requestTimestamps.length);
    nextTokenNumber = 1;
    currentCalledTokenId = null;

    return getQueueOverview();
}

function updateConfig(nextConfig) {
    const algorithmChanged = nextConfig.algorithm && nextConfig.algorithm !== config.algorithm;
    config = { ...config, ...nextConfig };
    if (algorithmChanged) requestTimestamps.splice(0, requestTimestamps.length);
    return getConfig();
}

module.exports = {
    generateToken,
    getTokens,
    getToken,
    getQueueOverview,
    callNextToken,
    completeToken,
    getConfig,
    updateConfig,
    resetQueue
};
