import pool from "../lib/db.js";

import {
    startBenchmark
} from "../services/benchmark.service.js";


export const createBenchmark = async (req, res) => {

    try {

        const {
            jobCount = 12,
            agingThresholdSeconds = 30
        } = req.body;

        if (
            !Number.isInteger(jobCount) ||
            jobCount < 2 ||
            jobCount > 30
        ) {

            return res.status(400).json({
                message: "Job count must be between 2 and 30"
            });
        }

        if (
            !Number.isInteger(agingThresholdSeconds) ||
            agingThresholdSeconds < 1 ||
            agingThresholdSeconds > 3600
        ) {

            return res.status(400).json({
                message: "Invalid aging threshold"
            });
        }

        const benchmark = await startBenchmark({

            userId: req.user.id,

            jobCount,

            agingThresholdSeconds
        });

        return res.status(202).json(benchmark);

    } catch (error) {

        const conflicts = [
            "A benchmark is already running",
            "Wait for existing jobs to finish first",
            "Start at least one worker first"
        ];

        if (conflicts.includes(error.message)) {

            return res.status(409).json({
                message: error.message
            });
        }

        console.error(
            "Create benchmark:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to start benchmark"
        });
    }
};

export const getBenchmark = async (req, res) => {

    try {

        const id = Number(req.params.id);

        if (
            !Number.isInteger(id) ||
            id < 1 ||
            id > 2147483647
        ) {

            return res.status(400).json({
                message: "Invalid benchmark ID"
            });
        }

        const { rows } = await pool.query(
            `SELECT
                id,
                status,
                phase,
                worker_count,
                aging_threshold_seconds,
                jsonb_array_length(workload) AS job_count,
                results,
                created_at,
                completed_at

             FROM benchmarks
             WHERE id = $1`,
            [id]
        );

        const benchmark = rows[0];

        if (!benchmark) {

            return res.status(404).json({
                message: "Benchmark not found"
            });
        }

        const { rows: progress } = await pool.query(
            `SELECT
                benchmark_mode AS mode,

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
                )::int AS failed

             FROM jobs
             WHERE benchmark_id = $1
             GROUP BY benchmark_mode`,
            [id]
        );

        return res.status(200).json({
            ...benchmark,
            progress
        });

    } catch (error) {

        console.error(
            "Get benchmark:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to retrieve benchmark"
        });
    }
};

export const getBenchmarks = async (req, res) => {

    try {

        const { rows } = await pool.query(`
            SELECT
                id,
                status,
                phase,
                worker_count,
                jsonb_array_length(workload) AS job_count,
                created_at,
                completed_at

            FROM benchmarks
            ORDER BY id DESC
            LIMIT 50
        `);

        return res.status(200).json(rows);

    } catch (error) {

        console.error(
            "Get benchmarks:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to retrieve benchmarks"
        });
    }
};