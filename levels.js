const express = require("express");
const router = express.Router();
const db = require("../config/db");

/* =====================================
   GET ALL MEMBERSHIP LEVELS
===================================== */
router.get("/", async (req, res) => {
    try {

        const [levels] = await db.query(
            "SELECT * FROM membership_levels ORDER BY id ASC"
        );

        res.json({
            success: true,
            levels
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: error.message
        });

    }
});

/* =====================================
   REQUEST VIP LEVEL CHANGE
===================================== */
router.post("/request", async (req, res) => {
    try {

        const { userId, levelId } = req.body;

        if (!userId || !levelId) {
            return res.status(400).json({
                success: false,
                message: "User ID and Level ID are required."
            });
        }

        await db.query(
            "UPDATE users SET requested_level = ? WHERE id = ?",
            [levelId, userId]
        );

        res.json({
            success: true,
            message: "VIP level request submitted successfully. Waiting for admin approval."
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: error.message
        });

    }
});

/* =====================================
   GET USER LEVEL
===================================== */
router.get("/user/:id", async (req, res) => {
    try {

        const [user] = await db.query(
            "SELECT id, username, membership_level_id, requested_level FROM users WHERE id = ?",
            [req.params.id]
        );

        if (user.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.json({
            success: true,
            user: user[0]
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: error.message
        });

    }
});
module.exports = router;

module.exports = router;