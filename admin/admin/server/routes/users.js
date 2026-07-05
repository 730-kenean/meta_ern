// ===========================
// ADMIN - GET ALL USERS
// ===========================

router.get("/admin/all", auth, async (req, res) => {

    try {

        // Check if logged in user is admin
        const [admins] = await db.query(
            "SELECT role FROM users WHERE id = ?",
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


        // Get all users
        const [users] = await db.query(
            `
            SELECT
                id,
                username,
                email,
                balance,
                vip_level,
                referral_code,
                role,
                created_at
            FROM users
            ORDER BY id DESC
            `
        );


        res.json({

            success: true,
            users

        });


    } catch (error) {


        console.log("ADMIN USERS ERROR:", error);


        res.status(500).json({

            success: false,
            error: error.message

        });

    }


    // ===========================
// ADMIN / USER CHANGE PASSWORD
// ===========================

    // close admin all users route
});

router.put("/change-password", auth, async (req, res) => {

    try {

        const { password } = req.body;


        if (!password || password.length < 6) {

            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });

        }


        // Encrypt new password
        const hashedPassword = await bcrypt.hash(
            password,
            10
        );


        // Update password
        await db.query(
            `UPDATE users
            SET password = ?
            WHERE id = ?`,
            [
                hashedPassword,
                req.user.id
            ]
        );


        res.json({

            success: true,
            message: "Password updated successfully"

        });


    } catch (error) {


        console.log(
            "CHANGE PASSWORD ERROR:",
            error
        );


        res.status(500).json({

            success: false,
            error: error.message

        });

    }

});