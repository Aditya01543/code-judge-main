import pool, { withTransaction } from "../lib/db.js";

import Job from "../models/job.model.js";
import Submission from "../models/submission.model.js";
import Scheduler from "../models/scheduler.model.js";

import {
    getSchedulingOrder
} from "./scheduler.service.js";

export const enqueueRun = async ({
    userId,
    sourceCode,
    language,
    input
}) => {

    return Job.create({
        userId,
        jobType: "RUN",
        sourceCode,
        language,
        customInput: input,

        payload: {
            timeLimitMs: 2000,
            memoryLimitMb: 256
        }
    });
};

export const enqueueSubmission = async ({
    userId,
    problemId,
    sourceCode,
    language
}) => {

    return withTransaction(async (client) => {

        const { rows } = await client.query(
            `SELECT *
             FROM problems
             WHERE id = $1
             AND is_published = TRUE
             FOR SHARE`,
            [problemId]
        );

        const problem = rows[0];

        if (!problem) {
            return null;
        }

        const { rows: testCases } = await client.query(
            `SELECT input, expected_output
             FROM test_cases
             WHERE problem_id = $1
             ORDER BY id`,
            [problemId]
        );

        if (
            testCases.length === 0 ||
            testCases.length > 50
        ) {
            throw new Error(
                "Invalid test case configuration"
            );
        }

        const submission = await Submission.create({
            userId,
            problemId,
            sourceCode,
            language
        }, client);

        const job = await Job.create({
            userId,
            submissionId: submission.id,
            jobType: "SUBMIT",

            payload: {
                timeLimitMs: problem.time_limit_ms,
                memoryLimitMb: problem.memory_limit_mb,
                testCases
            }
        }, client);

        return {
            submissionId: submission.id,
            jobId: job.id,
            testcaseCount: job.testcase_count,
            status: job.status
        };
    });
};

export const claimJob = async (workerId) => {

    return withTransaction(async client => {

        await client.query(`
            SELECT id
            FROM scheduler_config
            WHERE id = 1
            FOR UPDATE
        `);

        const { rows: workers } = await client.query(
            `SELECT id
             FROM workers
             WHERE id = $1
             AND status = 'IDLE'
             AND last_heartbeat >
                 NOW() - INTERVAL '30 seconds'
             FOR UPDATE`,
            [workerId]
        );

        if (!workers.length) return null;

        const config = await Scheduler.getConfig(client);

        const { rows: benchmarks } = await client.query(`
            SELECT id, phase, aging_threshold_seconds
            FROM benchmarks
            WHERE status = 'RUNNING'
        `);

        const benchmark = benchmarks[0];

        const mode = benchmark
            ? benchmark.phase
            : config.mode;

        const agingThreshold = benchmark
            ? benchmark.aging_threshold_seconds
            : config.aging_threshold_seconds;

        const orderBy = getSchedulingOrder(mode);

        const params = [
            workerId,
            mode
        ];

        if (mode === "TCAS") {
            params.push(agingThreshold);
        }

        let benchmarkFilter = "benchmark_id IS NULL";

        if (benchmark) {

            params.push(benchmark.id);

            benchmarkFilter = `
                benchmark_id = $${params.length}
                AND benchmark_mode = $2
            `;
        }

        const { rows } = await client.query(
            `WITH next_job AS (

                SELECT id
                FROM jobs
                WHERE status = 'PENDING'
                AND ${benchmarkFilter}

                ORDER BY ${orderBy}

                LIMIT 1
                FOR UPDATE SKIP LOCKED
            )

            UPDATE jobs j

            SET
                status = 'RUNNING',
                worker_id = $1,
                scheduler_mode = $2,
                started_at = NOW(),
                attempts = attempts + 1

            FROM next_job

            WHERE j.id = next_job.id

            RETURNING j.*`,

            params
        );

        const job = rows[0];

        if (!job) return null;

        await client.query(
            `UPDATE workers
             SET status = 'BUSY',
                 last_heartbeat = NOW()
             WHERE id = $1`,
            [workerId]
        );

        if (job.submission_id) {

            await Submission.updateVerdict(
                job.submission_id,
                "RUNNING",
                client
            );
        }

        return job;
    });
};

export const completeJob = async (
    job,
    result,
    actualTimeMs
) => {

    return withTransaction(async (client) => {

        const { rowCount: activeWorker } =
            await client.query(
                `SELECT id
                 FROM workers
                 WHERE id = $1
                 AND status = 'BUSY'
                 FOR UPDATE`,
                [job.worker_id]
            );

        if (!activeWorker) return false;

        const { rowCount } = await client.query(
            `UPDATE jobs
             SET
                 status = 'COMPLETED',
                 result = $2,
                 actual_time_ms = $3,
                 completed_at = NOW(),
                 error_message = NULL

             WHERE id = $1
             AND status = 'RUNNING'
             AND worker_id = $4
             AND attempts = $5`,
            [
                job.id,
                JSON.stringify(result),
                Math.round(actualTimeMs),
                job.worker_id,
                job.attempts
            ]
        );

        if (rowCount !== 1) {
            return false;
        }

        if (job.submission_id) {

            await client.query(
                `UPDATE submissions
                 SET
                     verdict = $2,
                     execution_time_ms = $3,
                     tests_passed = $4,
                     total_tests = $5,
                     error_message = $6,
                     completed_at = NOW()
                 WHERE id = $1`,
                [
                    job.submission_id,
                    result.verdict,
                    result.executionTimeMs ?? null,
                    result.testsPassed ?? 0,
                    result.totalTests ?? 0,
                    result.errorMessage ?? null
                ]
            );
        }

        await client.query(
            `UPDATE workers
             SET status = 'IDLE',
                 last_heartbeat = NOW()
             WHERE id = $1`,
            [job.worker_id]
        );

        return true;
    });
};

export const failJob = async (
    job,
    actualTimeMs
) => {

    return withTransaction(async (client) => {

        const { rowCount: activeWorker } =
            await client.query(
                `SELECT id
                 FROM workers
                 WHERE id = $1
                 AND status = 'BUSY'
                 FOR UPDATE`,
                [job.worker_id]
            );

        if (!activeWorker) return false;

        const { rowCount } = await client.query(
            `UPDATE jobs
             SET
                 status = 'FAILED',
                 error_message = $2,
                 actual_time_ms = $3,
                 completed_at = NOW()

             WHERE id = $1
             AND status = 'RUNNING'
             AND worker_id = $4
             AND attempts = $5`,
            [
                job.id,
                "Execution infrastructure failed",
                Math.round(actualTimeMs),
                job.worker_id,
                job.attempts
            ]
        );

        if (rowCount !== 1) {
            return false;
        }

        if (job.submission_id) {

            await client.query(
                `UPDATE submissions
                 SET verdict = 'INTERNAL_ERROR',
                     error_message = 'Execution infrastructure failed',
                     completed_at = NOW()
                 WHERE id = $1`,
                [job.submission_id]
            );
        }

        await client.query(
            `UPDATE workers
             SET status = 'IDLE',
                 last_heartbeat = NOW()
             WHERE id = $1`,
            [job.worker_id]
        );

        return true;
    });
};