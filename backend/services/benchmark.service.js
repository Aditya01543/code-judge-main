import pool, { withTransaction } from "../lib/db.js";

const SOURCE_CODE = `
#include <iostream>
using namespace std;

int main() {
    long long a, b;
    cin >> a >> b;
    cout << a + b;
    return 0;
}
`;

const WORKLOAD_PATTERN = [
    20, 2, 15, 1, 10, 3, 18, 5,
    12, 4, 8, 1
];

const BENCHMARK_MODES = [
    "FIFO",
    "SJF",
    "LJF",
    "TCAS"
];

export const generateWorkload = (jobCount) => {

    return Array.from(
        { length: jobCount },
        (_, index) => {

            const testcaseCount =
                WORKLOAD_PATTERN[
                    index % WORKLOAD_PATTERN.length
                ];

            const testCases = Array.from(
                { length: testcaseCount },
                (_, testIndex) => {

                    const a = index * 10 + testIndex;
                    const b = testIndex * 3 - 5;

                    return {
                        input: `${a} ${b}`,
                        expected_output: String(a + b)
                    };
                }
            );

            return {
                testcaseCount,
                testCases
            };
        }
    );
};

const enqueueBatch = async (
    client,
    benchmark,
    mode
) => {

    for (const workload of benchmark.workload) {

        const payload = {

            timeLimitMs: 2000,
            memoryLimitMb: 256,

            testCases: workload.testCases
        };

        await client.query(
            `INSERT INTO jobs (
                user_id,
                job_type,
                source_code,
                language,
                payload,
                testcase_count,
                status,
                benchmark_id,
                benchmark_mode
            )

            VALUES (
                $1,
                'RUN',
                $2,
                'cpp',
                $3,
                $4,
                'PENDING',
                $5,
                $6
            )`,
            [
                benchmark.user_id,
                SOURCE_CODE,
                JSON.stringify(payload),
                workload.testcaseCount,
                benchmark.id,
                mode
            ]
        );
    }
};

export const startBenchmark = async ({
    userId,
    jobCount,
    agingThresholdSeconds
}) => {

    return withTransaction(async client => {

        // Serialize benchmark creation and job claiming.
        await client.query(`
            SELECT id
            FROM scheduler_config
            WHERE id = 1
            FOR UPDATE
        `);

        const { rows: active } = await client.query(`
            SELECT id
            FROM benchmarks
            WHERE status = 'RUNNING'
        `);

        if (active.length) {

            throw new Error(
                "A benchmark is already running"
            );
        }

        const { rows: queued } = await client.query(`
            SELECT COUNT(*)::int AS count
            FROM jobs
            WHERE status IN ('PENDING', 'RUNNING')
        `);

        if (queued[0].count > 0) {

            throw new Error(
                "Wait for existing jobs to finish first"
            );
        }

        const { rows: workers } = await client.query(`
            SELECT id
            FROM workers
            WHERE status = 'IDLE'
            AND last_heartbeat >
                NOW() - INTERVAL '30 seconds'
        `);

        if (workers.length === 0) {

            throw new Error(
                "Start at least one worker first"
            );
        }

        const workload = generateWorkload(jobCount);

        const { rows } = await client.query(
            `INSERT INTO benchmarks (
                user_id,
                workload,
                worker_count,
                aging_threshold_seconds
            )
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [
                userId,
                JSON.stringify(workload),
                workers.length,
                agingThresholdSeconds
            ]
        );

        const benchmark = rows[0];

        await enqueueBatch(
            client,
            benchmark,
            "FIFO"
        );

        return {
            id: benchmark.id,
            phase: benchmark.phase,
            status: benchmark.status,
            workerCount: benchmark.worker_count,
            jobCount
        };
    });
};

const calculateMetrics = async (
    client,
    benchmarkId,
    mode
) => {

    const { rows } = await client.query(
        `WITH metrics AS (

            SELECT
                status,
                result,
                attempts,
                worker_id,
                created_at,
                completed_at,
                actual_time_ms,

                EXTRACT(EPOCH FROM
                    (started_at - created_at)
                ) * 1000 AS waiting_time_ms,

                EXTRACT(EPOCH FROM
                    (completed_at - created_at)
                ) * 1000 AS turnaround_time_ms

            FROM jobs

            WHERE benchmark_id = $1
            AND benchmark_mode = $2
        )

        SELECT

            COUNT(*)::int AS total_jobs,

            COUNT(*) FILTER (
                WHERE status = 'COMPLETED'
                AND result->>'verdict' = 'ACCEPTED'
            )::int AS successful_jobs,

            COUNT(*) FILTER (
                WHERE status = 'FAILED'
                OR (
                    status = 'COMPLETED'
                    AND result->>'verdict'
                        IS DISTINCT FROM 'ACCEPTED'
                )
            )::int AS failed_jobs,

            COUNT(*) FILTER (
                WHERE attempts > 1
            )::int AS retried_jobs,

            COUNT(DISTINCT worker_id)::int
                AS workers_used,

            AVG(waiting_time_ms)
                AS avg_waiting_time_ms,

            AVG(actual_time_ms)
                AS avg_processing_time_ms,

            AVG(turnaround_time_ms)
                AS avg_turnaround_time_ms,

            MAX(waiting_time_ms)
                AS max_waiting_time_ms,

            PERCENTILE_CONT(0.95)
            WITHIN GROUP (
                ORDER BY waiting_time_ms
            ) AS p95_waiting_time_ms,

            EXTRACT(EPOCH FROM (
                MAX(completed_at) -
                MIN(created_at)
            )) * 1000 AS makespan_ms

        FROM metrics`,
        [benchmarkId, mode]
    );

    const metrics = rows[0];

    return {

        ...metrics,

        throughput: Number(metrics.makespan_ms) > 0

            ? metrics.successful_jobs /
                (Number(metrics.makespan_ms) / 1000)

            : 0
    };
};

export const advanceBenchmark = async () => {

    return withTransaction(async client => {

        await client.query(`
            SELECT id
            FROM scheduler_config
            WHERE id = 1
            FOR UPDATE
        `);

        const { rows } = await client.query(`
            SELECT *
            FROM benchmarks
            WHERE status = 'RUNNING'
            FOR UPDATE
        `);

        const benchmark = rows[0];

        if (!benchmark) return;

        const { rows: unfinished } =
            await client.query(
                `SELECT COUNT(*)::int AS count
                 FROM jobs
                 WHERE benchmark_id = $1
                 AND benchmark_mode = $2
                 AND status IN ('PENDING', 'RUNNING')`,
                [
                    benchmark.id,
                    benchmark.phase
                ]
            );

        if (unfinished[0].count > 0) {
            return;
        }

        const currentIndex = BENCHMARK_MODES.indexOf(
            benchmark.phase
        );

        if (currentIndex === -1) {

            throw new Error(
                "Invalid benchmark phase"
            );
        }

        const nextMode =
            BENCHMARK_MODES[currentIndex + 1];

        // Start the next algorithm.

        if (nextMode) {

            await enqueueBatch(
                client,
                benchmark,
                nextMode
            );

            await client.query(
                `UPDATE benchmarks
                 SET phase = $2
                 WHERE id = $1`,
                [
                    benchmark.id,
                    nextMode
                ]
            );

            console.log(
                `[Benchmark #${benchmark.id}] ` +
                `Starting ${nextMode}`
            );

            return;
        }

        // All four algorithms have finished.

        const results = {};

        for (const mode of BENCHMARK_MODES) {

            results[mode.toLowerCase()] =
                await calculateMetrics(
                    client,
                    benchmark.id,
                    mode
                );
        }

        await client.query(
            `UPDATE benchmarks
             SET status = 'COMPLETED',
                 phase = 'DONE',
                 results = $2,
                 completed_at = NOW()
             WHERE id = $1`,
            [
                benchmark.id,
                JSON.stringify(results)
            ]
        );

        console.log(
            `[Benchmark #${benchmark.id}] Completed`
        );
    });
};

let benchmarkTimer = null;
let advancing = false;

export const startBenchmarkService = () => {

    if (benchmarkTimer) return;

    benchmarkTimer = setInterval(async () => {

        if (advancing) return;

        advancing = true;

        try {

            await advanceBenchmark();

        } catch (error) {

            console.error(
                "[Benchmark]",
                error.message
            );

        } finally {

            advancing = false;
        }

    }, 1000);

    console.log("Benchmark service started");
};