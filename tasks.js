const express = require("express");
const router = express.Router();

const db = require("../config/db");
const auth = require("../middleware/auth");
const payReferralCommission = require("../utils/referralCommission");


// ==============================
// GET AVAILABLE TASKS
// ==============================

router.get("/", auth, async (req, res) => {

    try {

        // Get user VIP level
        const [users] = await db.query(
            "SELECT vip_level FROM users WHERE id=?",
            [req.user.id]
        );


        if(users.length === 0){

            return res.status(404).json({
                success: false,
                message: "User not found"
            });

        }


        const vipLevel = users[0].vip_level;


        // Get tasks available for this VIP
        const [tasks] = await db.query(
            "SELECT * FROM tasks WHERE status = 'active' ORDER BY id ASC"
        );

        res.json({
            success: true,
            tasks: tasks
        });


    } catch(error){

       console.error("LOAD TASK ERROR:", error.message);


        res.status(500).json({
            success: false,
            message: "Server error loading tasks"
        });

    }

});
// ==============================
// COMPLETE TASK
// ==============================

router.post("/complete/:id", auth, async (req, res) => {

    try {

        const taskId = req.params.id;


        // Check task exists
        const [tasks] = await db.query(
            "SELECT * FROM tasks WHERE id=?",
            [taskId]
        );


        if (tasks.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Task not found"
            });

        }


        const task = tasks[0];


        // Check if completed within 24 hours
        const [history] = await db.query(
            `
            SELECT id
            FROM orders
            WHERE user_id = ?
            AND task_id = ?
            AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
            `,
            [req.user.id, task.id]
        );


        if (history.length > 0) {

            return res.json({
                success: false,
               message: "Work activity already completed. Next activity available after 24 hours."
            });

        }


        // Check user VIP level
        const [users] = await db.query(
            "SELECT vip_level FROM users WHERE id=?",
            [req.user.id]
        );


        if (users.length === 0) {

            return res.status(404).json({
                success: false,
                message: "User not found"
            });

        }


        if (users[0].vip_level < task.required_vip) {

            return res.status(403).json({
                success: false,
                message: "Your VIP level is too low for this task"
            });

        }


        // Save task completion history
        await db.query(
            `
            INSERT INTO orders
            (user_id, task_id, commission, status)
            VALUES (?, ?, ?, 'completed')
            `,
            [
                req.user.id,
                task.id,
                task.commission
            ]
        );


        // Add reward to user balance
        await db.query(
            `
            UPDATE users
            SET balance = balance + ?
            WHERE id = ?
            `,
            [
                task.commission,
                req.user.id
            ]
        );


        // Pay referral commission
        await payReferralCommission(
            req.user.id,
            task.commission
        );


        // Get updated balance
        const [balanceResult] = await db.query(
            "SELECT balance FROM users WHERE id=?",
            [req.user.id]
        );


        res.json({
            success: true,
            message: "You have completed your daily work activity successfully.",
            reward: task.commission,
            balance: balanceResult[0].balance
        });


    } catch(error) {


        console.log("TASK COMPLETE ERROR:", error);


        res.status(500).json({
            success: false,
            message: "Server error while completing task"
        });

    }

});
// ==============================
// TELEGRAM SUBMISSION
// ==============================

router.post("/telegram-submit", auth, async (req, res) => {

    try {

        const { username, members } = req.body;


        if (!username || !members) {

            return res.status(400).json({
                success: false,
                message: "Please provide Telegram username and member count"
            });

        }


        await db.query(
            `
            INSERT INTO telegram_tasks
            (user_id, username, members, status)
            VALUES (?, ?, ?, 'pending')
            `,
            [
                req.user.id,
                username,
                members
            ]
        );


        res.json({
            success: true,
            message: "Submitted successfully. Waiting for admin approval."
        });


    } catch(error) {

        console.log("TELEGRAM SUBMIT ERROR:", error);


        res.status(500).json({
            success: false,
            message: "Unable to submit Telegram task"
        });

    }

});


// ==============================
// FEEDBACK SUBMISSION
// ==============================

router.post("/feedback", auth, async (req, res) => {

    try {

        const { text } = req.body;


        if (!text || text.trim() === "") {

            return res.status(400).json({
                success: false,
                message: "Feedback text is required"
            });

        }


        // Check today's feedback count
        const [todayFeedback] = await db.query(
            `
            SELECT id
            FROM feedback
            WHERE user_id = ?
            AND DATE(created_at) = CURDATE()
            `,
            [req.user.id]
        );


        if (todayFeedback.length >= 2) {

            return res.json({
                success: false,
                message:
                "You have reached your daily feedback limit. Try again tomorrow."
            });

        }


        // Save feedback
        await db.query(
            `
            INSERT INTO feedback
            (user_id, text, status)
            VALUES (?, ?, 'approved')
            `,
            [
                req.user.id,
                text
            ]
        );


        // Add 10 Birr reward
        await db.query(
            `
            UPDATE users
            SET balance = balance + 10
            WHERE id = ?
            `,
            [req.user.id]
        );


        // Get updated balance
        const [balanceResult] = await db.query(
            `
            SELECT balance
            FROM users
            WHERE id = ?
            `,
            [req.user.id]
        );


        res.json({
            success: true,
            message: "Submitted successfully. Thank you for your support.",
            reward: 10,
            balance: balanceResult[0].balance
        });


    } catch(error) {

        console.log("FEEDBACK ERROR:", error);


        res.status(500).json({
            success: false,
            message: "Unable to submit feedback"
        });

    }

});
// ==============================
// USER ORDER HISTORY
// ==============================

router.get("/orders/history", auth, async (req, res) => {

    try {

        const [orders] = await db.query(
            `
            SELECT 
                orders.id,
                tasks.title,
                orders.commission,
                orders.status,
                orders.created_at
            FROM orders
            JOIN tasks 
            ON orders.task_id = tasks.id
            WHERE orders.user_id = ?
            ORDER BY orders.created_at DESC
            `,
            [req.user.id]
        );


        res.json({
            success: true,
            orders: orders
        });


    } catch (error) {

        console.log("ORDER HISTORY ERROR:", error);


        res.status(500).json({
            success: false,
            message: "Unable to load order history"
        });

    }

});


// ==============================
// ADMIN CREATE TASK
// ==============================

router.post("/admin/create", auth, async (req, res) => {

    try {

        // Check if user is admin
        const [users] = await db.query(
            "SELECT role FROM users WHERE id=?",
            [req.user.id]
        );


        if (
            users.length === 0 ||
            users[0].role !== "admin"
        ) {

            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });

        }


        const {
            title,
            description,
            task_value,
            commission,
            required_vip
        } = req.body;


        // Validate data
        if (
            !title ||
            !description ||
            !commission
        ) {

            return res.status(400).json({
                success: false,
                message: "Please fill all required fields"
            });

        }


        // Create task
        await db.query(
            `
            INSERT INTO tasks
            (
                title,
                description,
                task_value,
                commission,
                required_vip,
                status
            )
            VALUES (?, ?, ?, ?, ?, 'active')
            `,
            [
                title,
                description,
                task_value || 0,
                commission,
                required_vip || 1
            ]
        );


        res.json({
            success: true,
            message: "Task created successfully"
        });


    } catch (error) {

        console.log("CREATE TASK ERROR:", error);


        res.status(500).json({
            success: false,
            message: "Unable to create task"
        });

    }

});


// ==============================
// EXPORT ROUTER
// ==============================

module.exports = router;