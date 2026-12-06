import { withTransaction } from "../lib/db.js";

const OFFLINE_THRESHOLD = 30;
const RECOVERY_INTERVAL = 10000;
const MAX_ATTEMPTS = 3;

let recoveryTimer = null;
let recoveryRunning = false;

export const recoverWorkers = async () => {

    return withTransaction(async (client) => {

        // Find workers with expired heartbeats.
        const { rows: offlineWorkers } =
            await client.query(
                `UPDATE workers
                 SET status = 'OFFLINE'
                 WHERE status != 'OFFLINE'
                 AND last_heartbeat <= NOW() -
                     ($1::integer * INTERVAL '1 second')
                 RETURNING id, name`,
                [OFFLINE_THRESHOLD]
            );

        // Recover jobs belonging to offline workers.
        const { rows: recoveredJobs } =
            await client.query(
                `UPDATE jobs j
                 SET
                     status = CASE
                         WHEN attempts >= $1
                         THEN 'FAILED'
                         ELSE 'PENDING'
                     END,

                     worker_id = NULL,

                     started_at = CASE
                         WHEN attempts >= $1
                         THEN started_at
                         ELSE NULL
                     END,

                     completed_at = CASE
                         WHEN attempts >= $1
                         THEN NOW()
                         ELSE NULL
                     END,

                     error_message = CASE
                         WHEN attempts >= $1
                         THEN 'Maximum execution attempts exceeded'
                         ELSE NULL
                     END,

                     result = NULL,
                     actual_time_ms = NULL

                 WHERE j.status = 'RUNNING'
                 AND EXISTS (
                     SELECT 1
                     FROM workers w
                     WHERE w.id = j.worker_id
                     AND w.status = 'OFFLINE'
                 )

                 RETURNING
                     id,
                     submission_id,
                     status,
                     attempts`,
                [MAX_ATTEMPTS]
            );

        // Synchronize submission verdicts.
        for (const job of recoveredJobs) {

            if (!job.submission_id) continue;

            const verdict = job.status === "FAILED"
                ? "INTERNAL_ERROR"
                : "PENDING";

            await client.query(
                `UPDATE submissions
                 SET verdict = $2,
                     completed_at = CASE
                         WHEN $2 = 'INTERNAL_ERROR'
                         THEN NOW()
                         ELSE NULL
                     END
                 WHERE id = $1`,
                [job.submission_id, verdict]
            );
        }

        return {
            offlineWorkers,
            recoveredJobs
        };
    });
};

const runRecovery = async () => {

    if (recoveryRunning) return;

    recoveryRunning = true;

    try {

        const {
            offlineWorkers,
            recoveredJobs
        } = await recoverWorkers();

        for (const worker of offlineWorkers) {

            console.log(
                `[Recovery] Worker ${worker.name} is offline`
            );
        }

        for (const job of recoveredJobs) {

            console.log(
                `[Recovery] Job #${job.id} | ` +
                `Attempts: ${job.attempts} | ` +
                `Status: ${job.status}`
            );
        }

    } catch (error) {

        console.error(
            "[Recovery] Error:",
            error.message
        );

    } finally {

        recoveryRunning = false;
    }
};


export const startRecoveryService = () => {

    if (recoveryTimer) return;

    console.log("Worker recovery service started");

    void runRecovery();

    recoveryTimer = setInterval(
        runRecovery,
        RECOVERY_INTERVAL
    );
};


export const stopRecoveryService = () => {

    if (recoveryTimer) {
        clearInterval(recoveryTimer);
        recoveryTimer = null;
    }
};