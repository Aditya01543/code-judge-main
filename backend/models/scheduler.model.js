import pool from "../lib/db.js";

const Scheduler = {

    async getConfig(db = pool) {

        const { rows } = await db.query(
            `SELECT *
             FROM scheduler_config
             WHERE id = 1`
        );

        return rows[0];
    },

    async updateConfig(mode, agingThresholdSeconds) {

        const { rows } = await pool.query(
            `UPDATE scheduler_config
             SET mode = $1,
                 aging_threshold_seconds = $2,
                 updated_at = NOW()
             WHERE id = 1
             RETURNING *`,
            [mode, agingThresholdSeconds]
        );

        return rows[0];
    }
};

export default Scheduler;