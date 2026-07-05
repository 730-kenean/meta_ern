/* =========================================================
   META_EARN ENTERPRISE SERVER
   Professional Express Backend
========================================================= */

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const db = require("./config/db");

const app = express();

// ===============================
// SECURITY + MIDDLEWARE
// ===============================
app.use(cors({
    origin: "*", // change to frontend domain in production
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ===============================
// REQUEST LOGGER (PROFESSIONAL)
// ===============================
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
});

// ===============================
// STATIC FILES
// ===============================
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ===============================
// ROUTES
// ===============================
app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));
app.use("/api/tasks", require("./routes/tasks"));
app.use("/api/deposits", require("./routes/deposits"));
app.use("/api/withdrawals", require("./routes/withdrawals"));

// ===============================
// HEALTH CHECK
// ===============================
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        status: "OK",
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        timestamp: new Date().toISOString()
    });
});

// ===============================
// DATABASE CHECK
// ===============================
app.get("/api/database", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT NOW() AS server_time");

        res.json({
            success: true,
            database: "Connected",
            server_time: rows[0].server_time
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            database: "Disconnected",
            error: error.message
        });
    }
});

// ===============================
// 404 HANDLER
// ===============================
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

// ===============================
// GLOBAL ERROR HANDLER
// ===============================
app.use((err, req, res, next) => {
    console.error("SERVER ERROR:", err);

    res.status(500).json({
        success: false,
        message: "Internal Server Error",
        error: process.env.NODE_ENV === "development" ? err.message : undefined
    });
});

// ===============================
// START SERVER
// ===============================
const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await db.query("SELECT 1");

        console.log("\n====================================");
        console.log("   META_EARN SERVER STARTED");
        console.log("====================================");
        console.log("Database : Connected");
        console.log(`Port     : ${PORT}`);
        console.log(`URL      : http://localhost:${PORT}`);
        console.log("====================================\n");

        app.listen(PORT);

    } catch (error) {
        console.log("\n====================================");
        console.log(" DATABASE CONNECTION FAILED");
        console.log(error.message);
        console.log("====================================\n");

        process.exit(1);
    }
}

startServer();