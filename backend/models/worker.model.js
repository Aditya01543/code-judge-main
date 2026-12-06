import pool from "../lib/db.js";

const Worker = {

    async register(name) {

        const { rows } = await pool.query(
            `INSERT INTO workers (
                name,
                status,
                last_heartbeat
            )
            VALUES ($1, 'IDLE', NOW())
            RETURNING *`,
            [name]
        );

        return rows[0];
    },

    async heartbeat(id) {

        const { rowCount } = await pool.query(
            `UPDATE workers
             SET last_heartbeat = NOW()
             WHERE id = $1
             AND status != 'OFFLINE'`,
            [id]
        );

        return rowCount === 1;
    },

    async updateStatus(id, status) {

        const { rowCount } = await pool.query(
            `UPDATE workers
             SET status = $2,
                 last_heartbeat = NOW()
             WHERE id = $1
             AND status != 'OFFLINE'`,
            [id, status]
        );

        return rowCount === 1;
    },

    async findAll() {

        const { rows } = await pool.query(
            `SELECT *
             FROM workers
             ORDER BY id`
        );

        return rows;
    },

    async findActive() {

        const { rows } = await pool.query(
            `SELECT *
             FROM workers
             WHERE status != 'OFFLINE'
             AND last_heartbeat >
                 NOW() - INTERVAL '30 seconds'
             ORDER BY id`
        );

        return rows;
    }

};

export default Worker;