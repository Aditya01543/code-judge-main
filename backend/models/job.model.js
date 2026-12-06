import pool from "../lib/db.js";

const Job = {
    async create({
    userId,
    submissionId = null,
    jobType,
    sourceCode = null,
    language = null,
    customInput = null,
    payload
}, db = pool) {

        const testcaseCount = jobType === "RUN"
            ? 1
            : payload.testCases.length;
    
        const { rows } = await db.query(
            `INSERT INTO jobs (
                user_id,
                submission_id,
                job_type,
                source_code,
                language,
                custom_input,
                payload,
                testcase_count,
                status
            )
            VALUES (
                $1, $2, $3, $4,
                $5, $6, $7, $8,
                'PENDING'
            )
            RETURNING id, status, job_type,
                      testcase_count, created_at`,
            [
                userId,
                submissionId,
                jobType,
                sourceCode,
                language,
                customInput,
                JSON.stringify(payload),
                testcaseCount
            ]
        );
    
        return rows[0];
    },

    async findById(id, userId) {
        const { rows } = await pool.query(
            `SELECT
                id,
                submission_id,
                job_type,
                status,
                scheduler_mode,
                predicted_time_ms,
                actual_time_ms,
                result,
                error_message,
                created_at,
                started_at,
                completed_at
             FROM jobs
             WHERE id = $1 AND user_id = $2`,
            [id, userId]
        );

        return rows[0];
    },

    async findBySubmissionId(submissionId, userId) {
        const { rows } = await pool.query(
            `SELECT
                id,
                status,
                result,
                predicted_time_ms,
                actual_time_ms,
                created_at,
                started_at,
                completed_at
             FROM jobs
             WHERE submission_id = $1
             AND user_id = $2
             ORDER BY id DESC
             LIMIT 1`,
            [submissionId, userId]
        );

        return rows[0];
    }
};

export default Job;