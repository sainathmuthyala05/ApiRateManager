
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const allowedOrigins = new Set([
    CLIENT_ORIGIN,
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]);

// Enable CORS before registering routes
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) return callback(null, true);
        return callback(new Error("Origin not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type"]
}));

app.use(express.json());

const rateLimitRoutes = require("./routes/rateLimitRoutes");
const restaurantRoutes = require("./routes/restaurantRoutes");

app.use("/api/rate-limit", rateLimitRoutes);
app.use("/api/restaurant", restaurantRoutes);

app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
});

app.get("/", (req, res) => {
    res.send("API Rate Limiter Server Running!");
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
