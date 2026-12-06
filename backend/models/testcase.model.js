import pool from "../lib/db.js";

const TestCase = {
    async create({
        problemId,
        input,
        expectedOutput,
        explanation = null,
        isSample = false
    }, db = pool) {
        const { rows } = await db.query(
            `INSERT INTO test_cases (
                problem_id, input, expected_output,
                explanation, is_sample
            )
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *`,
            [
                problemId,
                input,
                expectedOutput,
                explanation,
                isSample
            ]
        );

        return rows[0];
    },

    async findSamples(problemId) {
        const { rows } = await pool.query(
            `SELECT id, input, expected_output, explanation
             FROM test_cases
             WHERE problem_id = $1
             AND is_sample = TRUE
             ORDER BY id`,
            [problemId]
        );

        return rows;
    },

    async findByProblemId(problemId, db = pool) {
        const { rows } = await db.query(
            `SELECT * FROM test_cases
             WHERE problem_id = $1
             ORDER BY id`,
            [problemId]
        );

        return rows;
    },

    async findById(problemId, testcaseId, db = pool) {
        const { rows } = await db.query(
            `SELECT * FROM test_cases
             WHERE problem_id = $1 AND id = $2`,
            [problemId, testcaseId]
        );

        return rows[0];
    },

    async update(problemId, testcaseId, testcase, db = pool) {
        const { rows } = await db.query(
            `UPDATE test_cases SET
                input = $3,
                expected_output = $4,
                explanation = $5,
                is_sample = $6
             WHERE problem_id = $1 AND id = $2
             RETURNING *`,
            [
                problemId,
                testcaseId,
                testcase.input,
                testcase.expected_output,
                testcase.explanation,
                testcase.is_sample
            ]
        );

        return rows[0];
    },

    async delete(problemId, testcaseId, db = pool) {
        const { rowCount } = await db.query(
            `DELETE FROM test_cases
             WHERE problem_id = $1 AND id = $2`,
            [problemId, testcaseId]
        );

        return rowCount > 0;
    },

    async getCounts(problemId, db = pool) {
        const { rows } = await db.query(
            `SELECT
                COUNT(*)::int AS total,
                COUNT(*) FILTER (
                    WHERE is_sample = TRUE
                )::int AS samples,
                COUNT(*) FILTER (
                    WHERE is_sample = FALSE
                )::int AS hidden
             FROM test_cases
             WHERE problem_id = $1`,
            [problemId]
        );

        return rows[0];
    }
};

export default TestCase;