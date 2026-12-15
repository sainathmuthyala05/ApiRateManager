
const fixedWindow = require("../algorithms/fixedWindow");

// 10 requests just before the boundary
// 10 requests immediately after the boundary

const requests = [
    90, 91, 92, 93, 94,
    95, 96, 97, 98, 99,

    100, 101, 102, 103, 104,
    105, 106, 107, 108, 109
];

const result = fixedWindow({
    limit: 10,
    windowSizeMs: 100,
    requests
});

console.log("Algorithm:", result.algorithm);
console.log("Total Requests:", result.totalRequests);
console.log("Allowed:", result.allowedRequests);
console.log("Blocked:", result.blockedRequests);

console.table(result.results);
