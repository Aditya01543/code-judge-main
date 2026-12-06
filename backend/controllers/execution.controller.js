import Job from "../models/job.model.js";

import {
    enqueueRun
} from "../services/queue.service.js";

import { isValidId } from "../lib/utils.js";

export const run = async (req, res) => {
    try {
        const {
            sourceCode,
            language = "cpp",
            input = ""
        } = req.body;

        if (
            typeof sourceCode !== "string" ||
            !sourceCode.trim() ||
            Buffer.byteLength(sourceCode) > 65536
        ) {
            return res.status(400).json({
                message: "Invalid source code"
            });
        }

        if (language !== "cpp") {
            return res.status(400).json({
                message: "Unsupported language"
            });
        }

        if (
            typeof input !== "string" ||
            Buffer.byteLength(input) > 65536
        ) {
            return res.status(400).json({
                message: "Invalid input"
            });
        }

        const job = await enqueueRun({
            userId: req.user.id,
            sourceCode,
            language,
            input
        });

        return res.status(202).json({
            jobId: job.id,
            status: job.status
        });

    } catch (error) {
        console.error("Run code:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getExecution = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(
            id,
            req.user.id
        );

        if (!job) {
            return res.status(404).json({
                message: "Job not found"
            });
        }

        return res.status(200).json(job);

    } catch (error) {
        console.error("Get execution:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};