import pool from "../lib/db.js";

const User = {
    async create({ username, email, passwordHash, fullName }) {
        const { rows } = await pool.query(
            `INSERT INTO users
                (username, email, password_hash, full_name)
             VALUES ($1, $2, $3, $4)
             RETURNING id, username, email,
                       full_name, role, created_at`,
            [username, email, passwordHash, fullName]
        );

        return rows[0];
    },

    async findByEmail(email) {
        const { rows } = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );

        return rows[0];
    },

    async findByUsername(username) {
        const { rows } = await pool.query(
            "SELECT * FROM users WHERE username = $1",
            [username]
        );

        return rows[0];
    },

    async findById(id) {
        const { rows } = await pool.query(
            `SELECT id, username, email, full_name,
                    profile_pic, role, created_at
             FROM users WHERE id = $1`,
            [id]
        );

        return rows[0];
    }
};

export default User;