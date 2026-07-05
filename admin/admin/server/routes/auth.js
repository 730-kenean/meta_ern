// ===========================
// ADMIN LOGIN
// ===========================

router.post("/admin-login", async (req, res) => {

    try {

        const { username, password } = req.body;


        if (!username || !password) {
            return res.json({
                success: false,
                message: "Please enter username and password"
            });
        }


        const [users] = await db.query(
            `
            SELECT *
            FROM users
            WHERE username = ?
            OR email = ?
            `,
            [username, username]
        );


        if (users.length === 0) {

            return res.json({
                success: false,
                message: "Admin account not found"
            });

        }


        const user = users[0];


        // Check admin role
        if (user.role !== "admin") {

            return res.json({
                success: false,
                message: "Access denied. Admin only"
            });

        }


        // Check password
        const match = await bcrypt.compare(
            password,
            user.password
        );


        if (!match) {

            return res.json({
                success: false,
                message: "Incorrect password"
            });

        }


        // Create JWT token
        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "7d"
            }
        );


        res.json({

            success: true,
            message: "Login successful",
            token

        });


    } catch (error) {


        console.log("ADMIN LOGIN ERROR:", error);


        res.status(500).json({

            success: false,
            error: error.message

        });

    }

});