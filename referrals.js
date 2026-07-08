// routes/referrals.js

const express = require("express");
const router = express.Router();

const db = require("../config/db");
const auth = require("../middleware/auth");

router.get("/", auth, async (req,res)=>{

    try{

        const [rows] = await db.query(

            `SELECT
            referrals.*,
            users.username

            FROM referrals

            JOIN users

            ON referrals.referred_user_id = users.id

            WHERE referrals.referrer_id=?`,

            [req.user.id]

        );

        res.json({
            success:true,
            referrals:rows
        });

    }catch(error){

        res.status(500).json({
            success:false,
            error:error.message
        });

    }

});

module.exports = router;