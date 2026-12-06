import Scheduler from "../models/scheduler.model.js";
import { withTransaction } from "../lib/db.js";

export const getConfig = async (req, res) => {

    try {

        const config = await Scheduler.getConfig();

        return res.status(200).json(config);

    } catch (error) {

        console.error(
            "Get scheduler config:",
            error.message
        );

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};


export const updateConfig = async (req, res) => {

    try {

        const {
            mode,
            agingThresholdSeconds = 30
        } = req.body;

        if (!["FIFO", "SJF", "LJF", "TCAS"].includes(mode)) {

            return res.status(400).json({
                message: "Invalid scheduler mode"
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

        const config = await Scheduler.updateConfig(
            mode,
            agingThresholdSeconds
        );

        return res.status(200).json(config);

    } catch (error) {

        console.error(
            "Update scheduler config:",
            error.message
        );

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getSchedulerState = async (req, res) => {

    try {

        const state = await withTransaction(
            async (client) => {

                await client.query(
                    `SET TRANSACTION ISOLATION LEVEL
                     REPEATABLE READ READ ONLY`
                );

                const config =
                    await Scheduler.getConfig(client);

                const { rows: pending } =
                    await client.query(
                        `SELECT
                            id,
                            job_type,
                            testcase_count,
                            status,
                            attempts,
                            created_at,

                            EXTRACT(EPOCH FROM
                                (NOW() - created_at)
                            ) * 1000 AS waiting_time_ms,

                            created_at <= NOW() -
                                ($2::integer *
                                INTERVAL '1 second')
                                AS is_aged

                         FROM jobs
                         WHERE status = 'PENDING'

                         ORDER BY

                            CASE
                                WHEN $1 = 'TCAS'
                                AND created_at <= NOW() -
                                    ($2::integer * INTERVAL '1 second')
                                THEN 0
                                ELSE 1
                            END,
                                            
                            CASE
                                WHEN $1 = 'TCAS'
                                AND created_at <= NOW() -
                                    ($2::integer * INTERVAL '1 second')
                                THEN created_at
                            END,
                                            
                            CASE
                                WHEN $1 IN ('SJF', 'TCAS')
                                THEN testcase_count
                            END ASC,
                                            
                            CASE
                                WHEN $1 = 'LJF'
                                THEN testcase_count
                            END DESC,
                                            
                            created_at ASC,
                            id ASC
                                            
                        LIMIT 100`,
                        [
                            config.mode,
                            config.aging_threshold_seconds
                        ]
                    );

                const { rows: running } =
                    await client.query(
                        `SELECT
                            id,
                            job_type,
                            worker_id,
                            testcase_count,
                            scheduler_mode,
                            attempts,
                            created_at,
                            started_at,

                            EXTRACT(EPOCH FROM
                                (NOW() - started_at)
                            ) * 1000 AS elapsed_time_ms

                         FROM jobs
                         WHERE status = 'RUNNING'
                         ORDER BY started_at, id`
                    );

                const { rows: completed } =
                    await client.query(
                        `SELECT
                            id,
                            job_type,
                            worker_id,
                            testcase_count,
                            scheduler_mode,
                            status,
                            attempts,
                            actual_time_ms,
                            created_at,
                            started_at,
                            completed_at

                         FROM jobs
                         WHERE status IN (
                             'COMPLETED', 'FAILED'
                         )
                         ORDER BY completed_at DESC, id DESC
                         LIMIT 30`
                    );

                const { rows: workers } =
                    await client.query(
                        `SELECT
                            id,
                            name,
                            status,
                            last_heartbeat,

                            EXTRACT(EPOCH FROM
                                (NOW() - last_heartbeat)
                            ) AS heartbeat_age_seconds

                         FROM workers
                         ORDER BY id`
                    );

                const { rows: timestamps } =
                    await client.query(
                        "SELECT NOW() AS timestamp"
                    );

                return {
                    config,
                    pending,
                    running,
                    completed,
                    workers,
                    timestamp: timestamps[0].timestamp
                };
            }
        );

        return res.status(200).json(state);

    } catch (error) {

        console.error(
            "Scheduler state:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to retrieve scheduler state"
        });
    }
};