
// routes/users.js

const express = require("express");
const router = express.Router();

const db = require("../config/db");
const auth = require("../middleware/auth");

router.get("/profile", auth, async (req, res) => {

    console.log("PROFILE REQUEST");
console.log("USER ID:", req.user.id);
    try {

        const [users] = await db.query(
            `SELECT
            id,
            username,
            email,
            balance,
            vip_level,
            referral_code,
            bank_name,
            bank_account,
            role,
            created_at
            FROM users
            WHERE id=?`,
            [req.user.id]
        );

        console.log("Database users:", users);

        if(users.length === 0){

            return res.status(404).json({
                success:false,
                message:"User not found"
            });

        }

        res.json({
            success:true,
            user:users[0]
        });

    } catch(error){
        console.log("PROFILE ERROR:", error);
        res.status(500).json({
            success:false,
            error:error.message
        });
    }
});

router.put("/bank", auth, async (req, res) => {

    try {

        const {
            bank_name,
            bank_account
        } = req.body;
//console.log("DATABASE RESULT:", users);
        await db.query(
            `UPDATE users
            SET bank_name=?,
            bank_account=?
            WHERE id=?`,
            [
                bank_name,
                bank_account,
                req.user.id
            ]
        );

        res.json({
            success:true,
            message:"Bank information updated"
        });

    } catch(error){
        console.log("PROFILE ERROR:", error);
        res.status(500).json({
            success:false,
            error:error.message
        });
    }

});

module.exports = router;