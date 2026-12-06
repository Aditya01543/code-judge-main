import pool from "../lib/db.js";

const Submission = {
    async create({
        userId,
        problemId,
        sourceCode,
        language
    }, db = pool) {

        const { rows } = await db.query(
            `INSERT INTO submissions (
                user_id,
                problem_id,
                source_code,
                language,
                verdict
            )
            VALUES ($1, $2, $3, $4, 'PENDING')
            RETURNING *`,
            [userId, problemId, sourceCode, language]
        );

        return rows[0];
    },

    async findById(id, userId) {
        const { rows } = await pool.query(
            `SELECT *
             FROM submissions
             WHERE id = $1 AND user_id = $2`,
            [id, userId]
        );

        return rows[0];
    },

    async findByUserId(userId, limit = 20, offset = 0) {
        const { rows } = await pool.query(
            `SELECT
                s.id,
                s.problem_id,
                p.title,
                p.slug,
                s.language,
                s.verdict,
                s.created_at
             FROM submissions s
             JOIN problems p ON p.id = s.problem_id
             WHERE s.user_id = $1
             ORDER BY s.created_at DESC, s.id DESC
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );

        return rows;
    },

    async updateVerdict(id, verdict, db = pool) {
        const { rows } = await db.query(
            `UPDATE submissions
             SET verdict = $2
             WHERE id = $1
             RETURNING *`,
            [id, verdict]
        );

        return rows[0];
    }
};

export default Submission;