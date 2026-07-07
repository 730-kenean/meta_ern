/* =========================================================
   DEPOSITS ROUTES - META_EARN
   Secure Admin + User Deposit System
========================================================= */

const express = require("express");
const router = express.Router();

const db = require("../config/db.js");
const auth = require("../middleware/auth");

// =========================================================
// CREATE DEPOSIT (USER)
// =========================================================
router.post("/", auth, async (req, res) => {
    try {
        const { amount } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid deposit amount"
            });
        }

        await db.query(
            "INSERT INTO deposits (user_id, amount, status, created_at) VALUES (?, ?, 'pending', NOW())",
            [req.user.id, amount]
        );

        res.json({
            success: true,
            message: "Deposit request submitted successfully"
        });

    } catch (error) {
        console.error("CREATE DEPOSIT ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
});

// =========================================================
// GET USER DEPOSITS
// =========================================================
router.get("/my", auth, async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM deposits WHERE user_id=? ORDER BY id DESC",
            [req.user.id]
        );

        res.json({
            success: true,
            deposits: rows
        });

    } catch (error) {
        console.error("USER DEPOSITS ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// =========================================================
// ADMIN GET ALL DEPOSITS
// =========================================================
router.get("/admin/all", auth, async (req, res) => {
    try {
        const [admin] = await db.query(
            "SELECT role FROM users WHERE id=?",
            [req.user.id]
        );

        if (!admin.length || admin[0].role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        const [deposits] = await db.query(
            "SELECT deposits.id, users.username, deposits.amount, deposits.status, deposits.created_at FROM deposits JOIN users ON deposits.user_id = users.id ORDER BY deposits.id DESC"
        );

        res.json({
            success: true,
            deposits
        });

    } catch (error) {
        console.error("ADMIN DEPOSITS ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
});

// =========================================================
// UPDATE DEPOSIT STATUS (ADMIN)
// =========================================================
router.put("/admin/status/:id", auth, async (req, res) => {
    try {
        const { status } = req.body;

        const [admin] = await db.query(
            "SELECT role FROM users WHERE id=?",
            [req.user.id]
        );

        if (!admin.length || admin[0].role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        await db.query(
            "UPDATE deposits SET status=? WHERE id=?",
            [status, req.params.id]
        );

        res.json({
            success: true,
            message: "Deposit status updated"
        });

    } catch (error) {
        console.error("UPDATE DEPOSIT ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
});

module.exports = router;
