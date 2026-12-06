import pool from "../lib/db.js";

export const getSchedulerAnalytics = async (req, res) => {

    try {

        const { rows } = await pool.query(
            `WITH metrics AS (

                SELECT
                    scheduler_mode,

                    EXTRACT(EPOCH FROM
                        (started_at - created_at)
                    ) * 1000 AS waiting_time_ms,

                    actual_time_ms,

                    EXTRACT(EPOCH FROM
                        (completed_at - created_at)
                    ) * 1000 AS turnaround_time_ms

                FROM jobs

                WHERE status = 'COMPLETED' AND benchmark_id IS NULL
                AND scheduler_mode IN ('FIFO', 'SJF', 'LJF', 'TCAS')
                AND started_at IS NOT NULL
                AND completed_at IS NOT NULL
            )

            SELECT
                scheduler_mode,

                COUNT(*)::int AS total_jobs,

                ROUND(
                    AVG(waiting_time_ms)::numeric, 2
                ) AS avg_waiting_time_ms,

                ROUND(
                    AVG(actual_time_ms)::numeric, 2
                ) AS avg_processing_time_ms,

                ROUND(
                    AVG(turnaround_time_ms)::numeric, 2
                ) AS avg_turnaround_time_ms,

                ROUND(
                    MAX(waiting_time_ms)::numeric, 2
                ) AS max_waiting_time_ms,

                ROUND(
                    PERCENTILE_CONT(0.95)
                    WITHIN GROUP (
                        ORDER BY waiting_time_ms
                    )::numeric, 2
                ) AS p95_waiting_time_ms

            FROM metrics

            GROUP BY scheduler_mode
            ORDER BY scheduler_mode`
        );

        return res.status(200).json(rows);

    } catch (error) {

        console.error(
            "Scheduler analytics:",
            error.message
        );

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getOverview = async (req, res) => {

    try {

        const [
            users,
            problems,
            submissions,
            jobs,
            workers
        ] = await Promise.all([

            pool.query(`
                SELECT COUNT(*)::int AS total
                FROM users
            `),

            pool.query(`
                SELECT
                    COUNT(*)::int AS total,

                    COUNT(*) FILTER (
                        WHERE is_published = TRUE
                    )::int AS published

                FROM problems
            `),

            pool.query(`
                SELECT
                    COUNT(*)::int AS total,

                    COUNT(*) FILTER (
                        WHERE verdict = 'ACCEPTED'
                    )::int AS accepted,

                    COUNT(*) FILTER (
                        WHERE verdict = 'WRONG_ANSWER'
                    )::int AS wrong_answer,

                    COUNT(*) FILTER (
                        WHERE verdict = 'PENDING'
                    )::int AS pending,

                    COUNT(*) FILTER (
                        WHERE verdict = 'RUNNING'
                    )::int AS running

                FROM submissions
            `),

            pool.query(`
                SELECT
                    COUNT(*)::int AS total,

                    COUNT(*) FILTER (
                        WHERE status = 'PENDING'
                    )::int AS pending,

                    COUNT(*) FILTER (
                        WHERE status = 'RUNNING'
                    )::int AS running,

                    COUNT(*) FILTER (
                        WHERE status = 'COMPLETED'
                    )::int AS completed,

                    COUNT(*) FILTER (
                        WHERE status = 'FAILED'
                    )::int AS failed,

                    ROUND(
                        AVG(actual_time_ms) FILTER (
                            WHERE status = 'COMPLETED'
                        )::numeric,
                        2
                    ) AS avg_processing_time_ms

                FROM jobs
            `),

            pool.query(`
                SELECT
                    COUNT(*)::int AS registered,

                    COUNT(*) FILTER (
                        WHERE status = 'IDLE'
                        AND last_heartbeat >
                            NOW() - INTERVAL '30 seconds'
                    )::int AS idle,

                    COUNT(*) FILTER (
                        WHERE status = 'BUSY'
                        AND last_heartbeat >
                            NOW() - INTERVAL '30 seconds'
                    )::int AS busy,

                    COUNT(*) FILTER (
                        WHERE status = 'OFFLINE'
                        OR last_heartbeat <=
                            NOW() - INTERVAL '30 seconds'
                    )::int AS offline

                FROM workers
            `)

        ]);

        return res.status(200).json({
            users: users.rows[0],
            problems: problems.rows[0],
            submissions: submissions.rows[0],
            jobs: jobs.rows[0],
            workers: workers.rows[0]
        });

    } catch (error) {

        console.error(
            "Analytics overview:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to retrieve analytics"
        });
    }
};

export const getVerdictDistribution = async (req, res) => {

    try {

        const { rows } = await pool.query(
            `SELECT
                verdict,
                COUNT(*)::int AS count
             FROM submissions
             WHERE verdict NOT IN ('PENDING', 'RUNNING')
             GROUP BY verdict
             ORDER BY count DESC`
        );

        return res.status(200).json(rows);

    } catch (error) {

        console.error(
            "Verdict distribution:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to retrieve verdict distribution"
        });
    }
};

export const getWorkerAnalytics = async (req, res) => {

    try {

        const { rows } = await pool.query(
            `SELECT
                w.id,
                w.name,
                w.status,
                w.last_heartbeat,

                COUNT(j.id) FILTER (
                    WHERE j.status = 'COMPLETED'
                )::int AS completed_jobs,

                COUNT(j.id) FILTER (
                    WHERE j.status = 'FAILED'
                )::int AS failed_jobs,

                ROUND(
                    AVG(j.actual_time_ms) FILTER (
                        WHERE j.status = 'COMPLETED'
                    )::numeric,
                    2
                ) AS avg_processing_time_ms,

                ROUND(
                    SUM(j.actual_time_ms) FILTER (
                        WHERE j.status = 'COMPLETED'
                    )::numeric,
                    2
                ) AS total_processing_time_ms

             FROM workers w

             LEFT JOIN jobs j
                ON w.id = j.worker_id

             GROUP BY
                w.id,
                w.name,
                w.status,
                w.last_heartbeat

             ORDER BY w.id`
        );

        return res.status(200).json(rows);

    } catch (error) {

        console.error(
            "Worker analytics:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to retrieve worker analytics"
        });
    }
};