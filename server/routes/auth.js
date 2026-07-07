// ======================================================
// META_EARN ENTERPRISE AUTH ROUTES
// ======================================================

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const router = express.Router();

const db = require("../config/db.js");


// ======================================================
// REGISTER
// POST /api/auth/register
// ======================================================

router.post("/register", async (req, res) => {

    try {

        const {

            fullname,
            username,
            email,
            password,
            referral_code

        } = req.body;



        // ===========================
        // VALIDATION
        // ===========================

        if (
            !fullname ||
            !username ||
            !email ||
            !password
        ) {

            return res.status(400).json({

                success: false,

                message:
                "Please fill all required fields."

            });

        }



        // ===========================
        // CHECK USER EXISTS
        // ===========================

        const [existing] =
        await db.query(

            `SELECT id
             FROM users
             WHERE username=?
             OR email=?`,

            [username, email]

        );


        if (existing.length > 0) {

            return res.status(409).json({

                success: false,

                message:
                "Username or email already exists."

            });

        }



        // ===========================
        // HASH PASSWORD
        // ===========================

        const hashedPassword =
        await bcrypt.hash(
            password,
            12
        );



        // ===========================
        // REFERRAL
        // ===========================

        let referredBy = null;


        if (
            referral_code &&
            referral_code.trim() !== ""
        ) {

            const [referrer] =
            await db.query(

                `SELECT id
                 FROM users
                 WHERE referral_code=?`,

                [referral_code]

            );


            if (
                referrer.length > 0
            ) {

                referredBy =
                referrer[0].id;

            }

        }



        // ===========================
        // GENERATE REFERRAL CODE
        // ===========================

        const myReferralCode =
        "META" +
        Math.floor(
            100000 +
            Math.random() * 900000
        );



        // ===========================
        // CREATE ACCOUNT
        // ===========================

        await db.query(

            `INSERT INTO users(

                fullname,
                username,
                email,
                password,
                referral_code,
                referred_by,
                role,
                status,
                balance,
                vip_level

            )

            VALUES(

                ?,?,?,?,?,?,
                'user',
                'active',
                0,
                1

            )`,

            [

                fullname,
                username,
                email,
                hashedPassword,
                myReferralCode,
                referredBy

            ]

        );



        return res.status(201).json({

            success: true,

            message:
            "Registration completed successfully."

        });


    }

    catch(error){

        console.log(
            "REGISTER ERROR:",
            error
        );

        return res.status(500).json({

            success:false,

            message:
            "Internal server error."

        });

    }

});
// ======================================================
// LOGIN
// POST /api/auth/login
// ======================================================

router.post("/login", async (req, res) => {

    try {

        const { username, password } = req.body;

        if (!username || !password) {

            return res.status(400).json({
                success: false,
                message: "Username and password are required."
            });

        }

        // Find user by username OR email
        const [users] = await db.query(

            `SELECT
                id,
                fullname,
                username,
                email,
                password,
                role,
                status,
                balance,
                vip_level,
                referral_code
             FROM users
             WHERE username=? OR email=?`,

            [username, username]

        );

        if (users.length === 0) {

            return res.status(401).json({
                success: false,
                message: "Invalid username/email or password."
            });

        }

        const user = users[0];

        // Check account status
        if (user.status !== "active") {

            return res.status(403).json({
                success: false,
                message: "Your account has been disabled."
            });

        }

        // Verify password
        const validPassword =
        await bcrypt.compare(
            password,
            user.password
        );

        if (!validPassword) {

            return res.status(401).json({
                success: false,
                message: "Invalid username/email or password."
            });

        }

        // Generate JWT
        const token = jwt.sign(

            {
                id: user.id,
                username: user.username,
                role: user.role
            },

            process.env.JWT_SECRET || "MetaEarnSuperSecret2026",

            {
                expiresIn: "7d"
            }

        );

        // Update login time
        await db.query(

            "UPDATE users SET last_login=NOW() WHERE id=?",

            [user.id]

        );

        return res.json({

            success: true,

            message: "Login successful.",

            token,

            user: {

                id: user.id,
                fullname: user.fullname,
                username: user.username,
                email: user.email,
                role: user.role,
                balance: user.balance,
                vip_level: user.vip_level,
                referral_code: user.referral_code

            }

        });

    }

    catch(error){

        console.log("LOGIN ERROR:", error);

        return res.status(500).json({

            success:false,

            message:"Internal server error."

        });

    }

});



// ======================================================
// VERIFY TOKEN
// GET /api/auth/verify
// ======================================================

router.get("/verify", async (req, res) => {

    try {

        const authHeader =
        req.headers.authorization;

        if (!authHeader) {

            return res.status(401).json({

                success:false,

                message:"No token provided."

            });

        }

        const token =
        authHeader.replace("Bearer ","");

        const decoded =
        jwt.verify(

            token,

            process.env.JWT_SECRET || "MetaEarnSuperSecret2026"

        );

        return res.json({

            success:true,

            user:decoded

        });

    }

    catch(error){

        return res.status(401).json({

            success:false,

            message:"Invalid or expired token."

        });

    }

});
// ======================================================
// PROFILE
// GET /api/auth/profile
// ======================================================

router.get("/profile", async (req, res) => {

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

        const [users] = await db.query(

            `SELECT
                id,
                fullname,
                username,
                email,
                balance,
                vip_level,
                referral_code,
                role,
                status,
                created_at,
                last_login
            FROM users
            WHERE id=?`,

            [decoded.id]

        );

        if (users.length === 0) {

            return res.status(404).json({
                success: false,
                message: "User not found."
            });

        }

        return res.json({

            success: true,

            user: users[0]

        });

    }

    catch(error){

        console.log(error);

        return res.status(401).json({

            success:false,

            message:"Invalid or expired token."

        });

    }

});



// ======================================================
// CHANGE PASSWORD
// PUT /api/auth/change-password
// ======================================================

router.put("/change-password", async (req,res)=>{

    try{

        const authHeader=req.headers.authorization;

        if(!authHeader){

            return res.status(401).json({

                success:false,

                message:"Unauthorized."

            });

        }

        const token=authHeader.replace("Bearer ","");

        const decoded=jwt.verify(

            token,

            process.env.JWT_SECRET || "MetaEarnSuperSecret2026"

        );

        const{

            currentPassword,

            newPassword

        }=req.body;


        if(!currentPassword || !newPassword){

            return res.status(400).json({

                success:false,

                message:"Please enter both passwords."

            });

        }


        const [users]=await db.query(

            "SELECT password FROM users WHERE id=?",

            [decoded.id]

        );


        if(users.length===0){

            return res.status(404).json({

                success:false,

                message:"User not found."

            });

        }


        const match=await bcrypt.compare(

            currentPassword,

            users[0].password

        );


        if(!match){

            return res.status(400).json({

                success:false,

                message:"Current password is incorrect."

            });

        }


        const hash=await bcrypt.hash(

            newPassword,

            12

        );


        await db.query(

            "UPDATE users SET password=? WHERE id=?",

            [

                hash,

                decoded.id

            ]

        );


        return res.json({

            success:true,

            message:"Password changed successfully."

        });

    }

    catch(error){

        console.log(error);

        return res.status(500).json({

            success:false,

            message:"Internal server error."

        });

    }

});



// ======================================================
// LOGOUT
// POST /api/auth/logout
// ======================================================

router.post("/logout",(req,res)=>{

    return res.json({

        success:true,

        message:"Logout successful."

    });

});



// ======================================================
// EXPORT ROUTER
// ======================================================

module.exports = router;