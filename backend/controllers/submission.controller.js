import Submission from "../models/submission.model.js";
import Job from "../models/job.model.js";

import {
    enqueueSubmission
} from "../services/queue.service.js";

import { isValidId } from "../lib/utils.js";

export const submit = async (req, res) => {
    try {
        const {
            problemId,
            sourceCode,
            language = "cpp"
        } = req.body;

        if (!isValidId(problemId)) {
            return res.status(400).json({
                message: "Invalid problem ID"
            });
        }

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

        const result = await enqueueSubmission({
            userId: req.user.id,
            problemId,
            sourceCode,
            language
        });

        if (!result) {
            return res.status(404).json({
                message: "Problem not found"
            });
        }

        return res.status(202).json(result);

    } catch (error) {
        console.error("Submit solution:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getSubmissions = async (req, res) => {
    try {
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 20);

        if (
            !Number.isInteger(page) ||
            page < 1 ||
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 100 ||
            (page - 1) * limit > 2147483647
        ) {
            return res.status(400).json({
                message: "Invalid pagination"
            });
        }

        const submissions = await Submission.findByUserId(
            req.user.id,
            limit,
            (page - 1) * limit
        );

        return res.status(200).json(submissions);

    } catch (error) {
        console.error("Get submissions:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getSubmission = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid submission ID"
            });
        }

        const submission = await Submission.findById(
            id,
            req.user.id
        );

        if (!submission) {
            return res.status(404).json({
                message: "Submission not found"
            });
        }

        const job = await Job.findBySubmissionId(
            id,
            req.user.id
        );

        return res.status(200).json({
            ...submission,
            job
        });

    } catch (error) {
        console.error("Get submission:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};