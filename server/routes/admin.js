const express = require("express");
const router = express.Router();
const db = require("../config/db.js");

/* =========================
GET ALL USERS
========================= */
router.get("/users", async (req, res) => {
try {

    const [users] = await db.query(`
    SELECT
id,
username,
balance,
vip_level,
requested_level,
account_status
FROM users
        ORDER BY id DESC
    `);

    res.json({
        success: true,
        users
    });

} catch (error) {

    res.status(500).json({
        success: false,
        message: error.message
    });

}

});

/* =========================
GET VIP REQUESTS
========================= */
router.get("/level-requests", async (req, res) => {
try {

    const [requests] = await db.query(`
        SELECT
        id,
        username,
        vip_level AS current_level,
        requested_level
        FROM users
        WHERE requested_level IS NOT NULL
    `);

    res.json({
        success: true,
        requests
    });

} catch (error) {

    res.status(500).json({
        success: false,
        message: error.message
    });

}

});

/* =========================
APPROVE VIP REQUEST
========================= */
router.put("/levels/:id/approve", async (req, res) => {
    try {
        const userId = req.params.id;

        const [rows] = await db.query(
            "SELECT requested_level FROM users WHERE id=?",
            [userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        if (rows[0].requested_level == null) {
            return res.status(400).json({
                success: false,
                message: "No pending VIP request."
            });
        }

        await db.query(
            `UPDATE users
             SET
                 vip_level = ?,
                               membership_level_id = ?,
                 requested_level = NULL,
                 account_status = 'approved'
             WHERE id = ?`,
            [
                rows[0].requested_level,
                rows[0].requested_level,
                userId
            ]
        );

        res.json({
            success: true,
            message: "VIP approved successfully."
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

/* =========================
REJECT VIP REQUEST
========================= */
router.put("/levels/:id/reject", async (req, res) => {
try {

    await db.query(`
        UPDATE users
         SET requested_level = NULL
         WHERE id=?`,
        [req.params.id]
    );

    res.json({
        success:true,
        message:"VIP request rejected"
    });

} catch(error){

    res.status(500).json({
        success:false,
        message:error.message
    });

}

});

/* =========================
TOGGLE TASK STATUS
========================= */
router.put("/tasks/:id/toggle", async (req, res) => {
try {

    const taskId = req.params.id;

    const [rows] = await db.query(
        "SELECT status FROM tasks WHERE id=?",
        [taskId]
    );

    if(rows.length === 0){
        return res.status(404).json({
            success:false,
            message:"Task not found"
        });
    }

    const newStatus =
        rows[0].status === "active"
        ? "inactive"
        : "active";

    await db.query(
        "UPDATE tasks SET status=? WHERE id=?",
        [newStatus, taskId]
    );

    res.json({
        success:true,
        status:newStatus,
        message:"Task updated"
    });

} catch(error){

    res.status(500).json({
        success:false,
        message:error.message
    });

}

});

module.exports = router;