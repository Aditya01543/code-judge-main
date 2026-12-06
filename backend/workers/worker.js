import "dotenv/config";

import os from "node:os";
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { setTimeout as sleep } from "node:timers/promises";

import pool, { connectDB } from "../lib/db.js";

import Worker from "../models/worker.model.js";

import {
    claimJob,
    completeJob,
    failJob
} from "../services/queue.service.js";

import {
    runCode,
    judgeCode
} from "../services/judge.service.js";


const WORKER_NAME =
    process.env.WORKER_NAME ||
    `${os.hostname()}-${process.pid}`;

const REGISTRATION_NAME =
    `${WORKER_NAME.slice(0, 60)}-${randomUUID()}`;

const POLL_INTERVAL = 1000;
const HEARTBEAT_INTERVAL = 5000;

let workerId = null;
let running = true;
let heartbeatRunning = false;

const processJob = async (job) => {

    const startedAt = performance.now();

    console.log(
        `[${WORKER_NAME}] ` +
        `Job #${job.id} | ` +
        `${job.scheduler_mode} | ` +
        `${job.job_type} | ` +
        `Tests: ${job.testcase_count} | ` +
        `Attempt: ${job.attempts}`
    );

    let result;

    try {

        result = await executeJob(job);

    } catch (error) {

        console.error(
            `Job #${job.id} execution error:`,
            error.message
        );

        result = {
            verdict: "INTERNAL_ERROR"
        };
    }

    const actualTimeMs =
        performance.now() - startedAt;

    let saved;

    if (result.verdict === "INTERNAL_ERROR") {

        saved = await failJob(
            job,
            actualTimeMs
        );

    } else {

        saved = await completeJob(
            job,
            result,
            actualTimeMs
        );
    }

    if (!saved) {

        console.warn(
            `Job #${job.id}: ownership lost. ` +
            `Discarding stale result.`
        );

        running = false;
        return;
    }

    console.log(
        `Job #${job.id}: ${result.verdict} | ` +
        `${actualTimeMs.toFixed(2)} ms`
    );
};

const startWorker = async () => {

    let heartbeatTimer;

    try {

        await connectDB();

        const worker = await Worker.register(
            REGISTRATION_NAME
        );

        workerId = worker.id;

        console.log(`Worker: ${WORKER_NAME}`);
        console.log(`Worker ID: ${workerId}`);

        heartbeatTimer = setInterval(
            sendHeartbeat,
            HEARTBEAT_INTERVAL
        );

        while (running) {

            const job = await claimJob(workerId);

            if (!job) {

                await sleep(POLL_INTERVAL);
                continue;
            }

            await processJob(job);
        }

    } finally {

        clearInterval(heartbeatTimer);

        try {

            if (workerId !== null) {

                await Worker.updateStatus(
                    workerId,
                    "OFFLINE"
                );
            }

        } finally {

            await pool.end();
        }
    }
};

const shutdown = () => {

    if (!running) return;

    console.log(
        "Shutdown requested. Finishing current job."
    );

    running = false;
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startWorker().catch(error => {

    console.error(
        "Worker stopped:",
        error.message
    );

    process.exitCode = 1;
});

const executeJob = async (job) => {

    if (job.benchmark_id != null) {

        return judgeCode({
        
            sourceCode: job.source_code,
        
            language: job.language,
        
            testCases: job.payload.testCases,
        
            timeLimitMs: job.payload.timeLimitMs,
        
            memoryLimitMb: job.payload.memoryLimitMb
        });
    }

    if (job.job_type === "RUN") {

        return runCode({
            sourceCode: job.source_code,
            language: job.language,
            input: job.custom_input ?? "",
            timeLimitMs: job.payload.timeLimitMs,
            memoryLimitMb: job.payload.memoryLimitMb
        });
    }

    if (job.job_type === "SUBMIT") {

        const { rows } = await pool.query(
            `SELECT source_code, language
             FROM submissions
             WHERE id = $1`,
            [job.submission_id]
        );

        const submission = rows[0];

        if (!submission) {
            throw new Error("Submission not found");
        }

        return judgeCode({
            sourceCode: submission.source_code,
            language: submission.language,
            testCases: job.payload.testCases,
            timeLimitMs: job.payload.timeLimitMs,
            memoryLimitMb: job.payload.memoryLimitMb
        });
    }

    throw new Error("Invalid job type");
};

const sendHeartbeat = async () => {

    if (heartbeatRunning) return;

    heartbeatRunning = true;

    try {

        const active = await Worker.heartbeat(workerId);

        if (!active) {

            console.warn(
                "Worker registration expired. Shutting down."
            );

            running = false;
        }

    } catch (error) {

        console.error(
            "Heartbeat error:",
            error.message
        );

    } finally {

        heartbeatRunning = false;
    }
};