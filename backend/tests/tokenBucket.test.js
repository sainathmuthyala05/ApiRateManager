
const tokenBucket = require("../algorithms/tokenBucket");

const output = tokenBucket({
    capacity: 10,
    refillRate: 10,
    requests: [
        90, 91, 92, 93, 94,
        95, 96, 97, 98, 99,
        100, 101, 102, 103, 104,
        105, 106, 107, 108, 109
    ]
});

console.log("Algorithm:", output.algorithm);
console.log("Total Requests:", output.totalRequests);
console.log("Allowed:", output.allowedCount);
console.log("Blocked:", output.blockedCount);
console.table(output.results);
