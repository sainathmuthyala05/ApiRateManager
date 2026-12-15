
const fixedWindow = require("../algorithms/fixedWindow");

const result = fixedWindow({
    limit: 10,
    windowSizeMs: 100,
    requests: [
        0, 10, 20, 30, 40,
        50, 60, 70, 80, 90,
        95, 100, 110, 120, 130
    ]
});

console.log("Algorithm:", result.algorithm);
console.log("Total Requests:", result.totalRequests);
console.log("Allowed:", result.allowedRequests);
console.log("Blocked:", result.blockedRequests);

console.table(result.results);
