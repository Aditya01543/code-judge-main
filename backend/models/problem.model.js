import pool from "../lib/db.js";

const Problem = {
    async create(problem) {
        const {
            title,
            slug,
            description,
            constraints,
            inputFormat,
            outputFormat,
            difficulty,
            timeLimitMs = 2000,
            memoryLimitMb = 256,
            tags = [],
            createdBy
        } = problem;

        const { rows } = await pool.query(
            `INSERT INTO problems (
                title, slug, description, constraints,
                input_format, output_format, difficulty,
                time_limit_ms, memory_limit_mb,
                tags, created_by
            )
            VALUES (
                $1, $2, $3, $4, $5, $6,
                $7, $8, $9, $10, $11
            )
            RETURNING *`,
            [
                title, slug, description, constraints,
                inputFormat, outputFormat, difficulty,
                timeLimitMs, memoryLimitMb,
                tags, createdBy
            ]
        );

        return rows[0];
    },

    async findAll({
        limit = 20,
        offset = 0,
        difficulty = null,
        search = null,
        tag = null
    } = {}) {
        const { rows } = await pool.query(
            `SELECT id, title, slug, difficulty, tags
             FROM problems
             WHERE is_published = TRUE
             AND ($1::text IS NULL OR difficulty = $1)
             AND ($2::text IS NULL OR title ILIKE '%' || $2 || '%')
             AND ($3::text IS NULL OR $3 = ANY(tags))
             ORDER BY id
             LIMIT $4 OFFSET $5`,
            [difficulty, search, tag, limit, offset]
        );

        return rows;
    },

    async count({
        difficulty = null,
        search = null,
        tag = null
    } = {}) {
        const { rows } = await pool.query(
            `SELECT COUNT(*) AS total
             FROM problems
             WHERE is_published = TRUE
             AND ($1::text IS NULL OR difficulty = $1)
             AND ($2::text IS NULL OR title ILIKE '%' || $2 || '%')
             AND ($3::text IS NULL OR $3 = ANY(tags))`,
            [difficulty, search, tag]
        );

        return Number(rows[0].total);
    },

    async findAllAdmin() {
        const { rows } = await pool.query(
            `SELECT p.*,
                (
                    SELECT COUNT(*)::int
                    FROM test_cases t
                    WHERE t.problem_id = p.id
                ) AS testcase_count
             FROM problems p
             ORDER BY p.id DESC`
        );

        return rows;
    },

    async findById(id, db = pool) {
        const { rows } = await db.query(
            "SELECT * FROM problems WHERE id = $1",
            [id]
        );

        return rows[0];
    },

    async findBySlug(slug) {
        const { rows } = await pool.query(
            "SELECT * FROM problems WHERE slug = $1",
            [slug]
        );

        return rows[0];
    },

    async update(id, problem, db = pool) {
        const { rows } = await db.query(
            `UPDATE problems SET
                title = $2,
                description = $3,
                constraints = $4,
                input_format = $5,
                output_format = $6,
                difficulty = $7,
                time_limit_ms = $8,
                memory_limit_mb = $9,
                tags = $10,
                updated_at = NOW()
             WHERE id = $1
             AND is_published = FALSE
             RETURNING *`,
            [
                id,
                problem.title,
                problem.description,
                problem.constraints,
                problem.input_format,
                problem.output_format,
                problem.difficulty,
                problem.time_limit_ms,
                problem.memory_limit_mb,
                problem.tags
            ]
        );

        return rows[0];
    },

    async setPublished(id, published, db = pool) {
        const { rows } = await db.query(
            `UPDATE problems
             SET is_published = $2,
                 updated_at = NOW()
             WHERE id = $1
             RETURNING *`,
            [id, published]
        );

        return rows[0];
    },

    async delete(id, db = pool) {
        const { rowCount } = await db.query(
            `DELETE FROM problems
             WHERE id = $1
             AND is_published = FALSE`,
            [id]
        );

        return rowCount > 0;
    }
};

export default Problem;