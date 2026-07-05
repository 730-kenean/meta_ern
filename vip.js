const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const db = require("../config/db");
// tasks rout

router.get("/tasks", async (req, res) => {

    try {

        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const token = authHeader.replace("Bearer ", "");

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || "MetaEarnSuperSecret2026"
        );

        const [users] = await db.query(
            "SELECT vip_level FROM users WHERE id=?",
            [decoded.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const vipLevel = users[0].vip_level;

        const [tasks] = await db.query(
            "SELECT id, task_name, reward, duration FROM daily_tasks WHERE vip_level=? ORDER BY id ASC",
            [vipLevel]
        );

        res.json({
            success: true,
            vip_level: vipLevel,
            tasks
        });

    } catch (err) {

        console.log(err);

        res.status(500).json({
            success: false,
            message: "Server error"
        });

    }

});
// ==========================================
// REQUEST VIP LEVEL
// POST /api/vip/request
// ==========================================

router.post("/request", async (req, res) => {

    try {

        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized."
            });
        }

        const token = authHeader.replace("Bearer ", "");

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || "MetaEarnSuperSecret2026"
        );

        const { vip_level } = req.body;

        if (!vip_level || vip_level < 1 || vip_level > 5) {
            return res.status(400).json({
                success: false,
                message: "Invalid VIP level."
            });
        }

        await db.query(
            "UPDATE users SET requested_level=?, account_status='pending' WHERE id=?",
            [vip_level, decoded.id]
        );

        res.json({
            success: true,
            message: "VIP request submitted successfully. Waiting for admin approval."
        });

    } catch (err) {

        console.log(err);

        res.status(500).json({
            success: false,
            message: "Internal server error."
        });

    }

});
// ==========================================
// ADMIN APPROVE VIP
// POST /api/vip/approve
// ==========================================

router.post("/approve", async (req, res) => {

    try {

        const { user_id } = req.body;

        const [rows] = await db.query(
            "SELECT requested_level FROM users WHERE id=?",
            [user_id]
        );

        if (rows.length === 0) {

            return res.status(404).json({

                success: false,

                message: "User not found."

            });

        }

        const vip = rows[0].requested_level;

        if (!vip) {

            return res.status(400).json({

                success: false,

                message: "No VIP request."

            });

        }

        await db.query(
            "UPDATE users SET vip_level=?, membership_level_id=?, requested_level=NULL, account_status='approved' WHERE id=?",
            [
                vip,
                vip,
                user_id
            ]
        );

        res.json({

            success: true,

            message: "VIP approved successfully."

        });

    }

    catch(err){

        console.log(err);

        res.status(500).json({

            success:false

        });

    }

});
// ==========================================
// COMPLETE TASK
// POST /api/vip/complete-task
// ==========================================

router.post("/complete-task", async (req, res) => {

    try {

        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const token = authHeader.replace("Bearer ", "");

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || "MetaEarnSuperSecret2026"
        );

        const { task_id } = req.body;

        // Check task
        const [tasks] = await db.query(
            "SELECT * FROM daily_tasks WHERE id=?",
            [task_id]
        );

        if (tasks.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        const task = tasks[0];

        // Prevent duplicate completion
        const [completed] = await db.query(
            "SELECT id FROM user_daily_tasks WHERE user_id=? AND task_id=?",
            [decoded.id, task_id]
        );

        if (completed.length > 0) {

            return res.json({

                success: false,

                message: "Task already completed."

            });

        }

        // Save completed task

        await db.query(
            "INSERT INTO user_daily_tasks (user_id, task_id, completed, reward_paid, completed_at) VALUES (?, ?, 1, 1, NOW())",
            [
                decoded.id,
                task_id
            ]
        );

        // Update wallet

        await db.query(
            "UPDATE users SET balance=balance+? WHERE id=?",
            [
                task.reward,
                decoded.id
            ]
        );

        res.json({

            success:true,

            reward:task.reward,

            message:"Reward added successfully."

        });

    }

    catch(err){

        console.log(err);

        res.status(500).json({

            success:false

        });

    }

});
async function createTasks() {

    const token = localStorage.getItem("token");

    const response = await fetch(
        API_URL + "/vip/tasks",
        {
            headers: {
                Authorization: "Bearer " + token
            }
        }
    );

    const result = await response.json();

    if (!result.success) return;

    taskContainer.innerHTML = "";

    result.tasks.forEach(task => {

        taskContainer.innerHTML += 

        <div class="task">

            <div class="left">

                <h3>${task.task_name}</h3>

                <div class="reward">

                    Reward : ${task.reward} ETB

                </div>

                <div class="timer">

                    ${task.duration} Seconds

                </div>

            </div>

            <button

                id="task${task.id}"

                onclick="startTask(${task.id},${task.duration})">

                Start

            </button>

        </div>

        ;

    });

}
let runningTask = false;

function startTask(taskId, duration) {

    if (runningTask) {

        alert("Please finish the current task first.");

        return;

    }

    runningTask = true;

    const button = document.getElementById("task" + taskId);

    let seconds = duration;

    button.disabled = true;

    button.innerHTML = seconds + " s";

    const timer = setInterval(() => {

        seconds--;

        button.innerHTML = seconds + " s";

        if (seconds <= 0) {

            clearInterval(timer);

            finishTask(taskId, button);

        }

    }, 1000);

}
async function finishTask(taskId,button){

    try{

        const token =
        localStorage.getItem("token");

        const response =
        await fetch(

        API_URL+"/vip/complete-task",

        {

            method:"POST",

            headers:{

                "Content-Type":"application/json",

                Authorization:
                "Bearer "+token

            },

            body:JSON.stringify({

                task_id:taskId

            })

        });

        const result =
        await response.json();

        if(result.success){

            completedTasks++;

            updateProgress();

            button.innerHTML="Completed";

            button.style.background="#00cc66";

            walletBalance.innerHTML=

            (

                parseFloat(

                    walletBalance.innerHTML

                )+

                result.reward

            ).toFixed(2)

            +" ETB";

        }

        else{

            alert(result.message);

            button.innerHTML="Completed";

        }

    }

    catch(err){

        console.log(err);

    }

    runningTask=false;

}

module.exports = router;