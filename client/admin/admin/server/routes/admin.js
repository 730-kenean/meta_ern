const express = require("express");
const router = express.Router();

const db = require("../config/db.js");
const auth = require("../middleware/auth");


// ===========================
// ADMIN DASHBOARD STATISTICS
// ===========================

router.get("/dashboard", auth, async (req, res) => {

    try {

        // Check admin access
        const [admins] = await db.query(
            "SELECT role FROM users WHERE id=?",
            [req.user.id]
        );


        if (
            admins.length === 0 ||
            admins[0].role !== "admin"
        ) {

            return res.status(403).json({
                success: false,
                message: "Access denied"
            });

        }


        // Total users
        const [users] = await db.query(
            "SELECT COUNT(*) AS totalUsers FROM users"
        );


        // Total balance
        const [balance] = await db.query(
            "SELECT SUM(balance) AS totalBalance FROM users"
        );


        // Total deposits
        const [deposits] = await db.query(
            "SELECT COUNT(*) AS totalDeposits FROM deposits"
        );


        // Total withdrawals
        const [withdrawals] = await db.query(
            "SELECT COUNT(*) AS totalWithdrawals FROM withdrawals"
        );


        // Completed tasks
        const [orders] = await db.query(
            "SELECT COUNT(*) AS totalOrders FROM orders"
        );


        // Latest users
        const [recentUsers] = await db.query(
            `
            SELECT 
            username,
            created_at
            FROM users
            ORDER BY id DESC
            LIMIT 5
            `
        );


        res.json({

            success: true,

            stats: {

                users:
                users[0].totalUsers,

                balance:
                balance[0].totalBalance || 0,

                deposits:
                deposits[0].totalDeposits,

                withdrawals:
                withdrawals[0].totalWithdrawals,

                orders:
                orders[0].totalOrders

            },

            recentUsers

        });


    } catch(error) {


        console.log(
            "ADMIN DASHBOARD ERROR:",
            error
        );


        res.status(500).json({

            success: false,
            error: error.message

        });

    }

});


module.exports = router;