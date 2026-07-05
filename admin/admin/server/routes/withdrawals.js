// ===========================
// ADMIN GET ALL WITHDRAWALS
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


        const [withdrawals] = await db.query(
            `
            SELECT 
                withdrawals.id,
                users.username,
                withdrawals.amount,
                withdrawals.bank_name,
                withdrawals.bank_account,
                withdrawals.status,
                withdrawals.created_at
            FROM withdrawals
            JOIN users
            ON withdrawals.user_id = users.id
            ORDER BY withdrawals.id DESC
            `
        );


        res.json({
            success: true,
            withdrawals
        });


    } catch (error) {


        console.log(
            "ADMIN WITHDRAW ERROR:",
            error
        );


        res.status(500).json({
            success: false,
            error: error.message
        });

    }

});