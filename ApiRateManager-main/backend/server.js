
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3000;

// Enable CORS before registering routes
app.use(cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"]
}));

app.use(express.json());

const rateLimitRoutes = require("./routes/rateLimitRoutes");

app.use("/api/rate-limit", rateLimitRoutes);

app.get("/", (req, res) => {
    res.send("API Rate Limiter Server Running!");
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
