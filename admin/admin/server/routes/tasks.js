// ===========================
// ADMIN GET ALL TASKS
// ===========================

router.get("/admin/all", auth, async (req, res) => {

    try {

        const [admin] = await db.query(
            "SELECT role FROM users WHERE id=?",
            [req.user.id]
        );


        if (
            admin.length === 0 ||
            admin[0].role !== "admin"
        ) {

            return res.status(403).json({
                success: false,
                message: "Access denied"
            });

        }


        const [tasks] = await db.query(
            "SELECT * FROM tasks ORDER BY id ASC"
        );


        res.json({
            success: true,
            tasks
        });


    } catch(error) {


        console.log(
            "ADMIN TASK ERROR:",
            error
        );


        res.status(500).json({
            success: false,
            error: error.message
        });


    }

});