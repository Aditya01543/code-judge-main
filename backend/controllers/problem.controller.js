import Problem from "../models/problem.model.js";
import TestCase from "../models/testcase.model.js";

import { withTransaction } from "../lib/db.js";
import { generateSlug, isValidId } from "../lib/utils.js";

const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"];

const validateProblem = (problem) => {
    if (
        typeof problem.title !== "string" ||
        !problem.title.trim() ||
        problem.title.length > 200
    ) {
        return "Invalid problem title";
    }

    if (
        typeof problem.description !== "string" ||
        !problem.description.trim()
    ) {
        return "Description is required";
    }

    if (!DIFFICULTIES.includes(problem.difficulty)) {
        return "Invalid difficulty";
    }

    if (
        !Number.isInteger(problem.time_limit_ms) ||
        problem.time_limit_ms < 100 ||
        problem.time_limit_ms > 10000
    ) {
        return "Time limit must be between 100 and 10000 ms";
    }

    if (
        !Number.isInteger(problem.memory_limit_mb) ||
        problem.memory_limit_mb < 16 ||
        problem.memory_limit_mb > 512
    ) {
        return "Memory limit must be between 16 and 512 MB";
    }

    if (
        !Array.isArray(problem.tags) ||
        !problem.tags.every(tag => typeof tag === "string")
    ) {
        return "Tags must be an array of strings";
    }

    for (const field of [
        "constraints", "input_format", "output_format"
    ]) {
        if (
            problem[field] !== null &&
            typeof problem[field] !== "string"
        ) {
            return `Invalid ${field}`;
        }
    }

    return null;
};

export const createProblem = async (req, res) => {
    try {
        const {
            title,
            description,
            constraints = null,
            inputFormat = null,
            outputFormat = null,
            difficulty,
            timeLimitMs = 2000,
            memoryLimitMb = 256,
            tags = []
        } = req.body;

        const validationError = validateProblem({
            title,
            description,
            constraints,
            input_format: inputFormat,
            output_format: outputFormat,
            difficulty,
            time_limit_ms: timeLimitMs,
            memory_limit_mb: memoryLimitMb,
            tags
        });

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const slug = generateSlug(title);

        if (!slug) {
            return res.status(400).json({
                message: "Unable to generate problem slug"
            });
        }

        const problem = await Problem.create({
            title: title.trim(),
            slug,
            description,
            constraints,
            inputFormat,
            outputFormat,
            difficulty,
            timeLimitMs,
            memoryLimitMb,
            tags,
            createdBy: req.user.id
        });

        return res.status(201).json(problem);

    } catch (error) {
        console.error("Create problem:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "A problem with this slug already exists"
            });
        }

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getProblems = async (req, res) => {
    try {
        const {
            difficulty,
            search,
            tag
        } = req.query;

        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 20);

        if (
            !Number.isInteger(page) || page < 1 ||
            !Number.isInteger(limit) ||
            limit < 1 || limit > 100 ||
            (page - 1) * limit > 2147483647
        ) {
            return res.status(400).json({
                message: "Invalid pagination parameters"
            });
        }

        if (
            difficulty !== undefined &&
            !DIFFICULTIES.includes(difficulty)
        ) {
            return res.status(400).json({
                message: "Invalid difficulty"
            });
        }

        if (
            (search !== undefined && typeof search !== "string") ||
            (tag !== undefined && typeof tag !== "string")
        ) {
            return res.status(400).json({
                message: "Invalid search or tag"
            });
        }

        const filters = {
            difficulty: difficulty ?? null,
            search: search ?? null,
            tag: tag ?? null
        };

        const [problems, total] = await Promise.all([
            Problem.findAll({
                ...filters,
                limit,
                offset: (page - 1) * limit
            }),
            Problem.count(filters)
        ]);

        return res.status(200).json({
            problems,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error("Get problems:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getProblem = async (req, res) => {
    try {
        const { slug } = req.params;

        const problem = await Problem.findBySlug(slug);

        if (!problem || !problem.is_published) {
            return res.status(404).json({
                message: "Problem not found"
            });
        }

        const samples = await TestCase.findSamples(problem.id);

        return res.status(200).json({
            ...problem,
            samples
        });

    } catch (error) {
        console.error("Get problem:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getAdminProblems = async (req, res) => {
    try {
        const problems = await Problem.findAllAdmin();

        return res.status(200).json(problems);

    } catch (error) {
        console.error("Get admin problems:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getAdminProblem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid problem ID"
            });
        }

        const problem = await Problem.findById(id);

        if (!problem) {
            return res.status(404).json({
                message: "Problem not found"
            });
        }

        const testcases = await TestCase.findByProblemId(id);

        return res.status(200).json({
            ...problem,
            testcases
        });

    } catch (error) {
        console.error("Get admin problem:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const updateProblem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid problem ID"
            });
        }

        const problem = await Problem.findById(id);

        if (!problem) {
            return res.status(404).json({
                message: "Problem not found"
            });
        }

        if (problem.is_published) {
            return res.status(409).json({
                message: "Unpublish the problem before editing"
            });
        }

        const fieldMap = {
            title: "title",
            description: "description",
            constraints: "constraints",
            inputFormat: "input_format",
            outputFormat: "output_format",
            difficulty: "difficulty",
            timeLimitMs: "time_limit_ms",
            memoryLimitMb: "memory_limit_mb",
            tags: "tags"
        };

        const updatedData = { ...problem };

        for (const [key, column] of Object.entries(fieldMap)) {
            if (Object.hasOwn(req.body, key)) {
                updatedData[column] = req.body[key];
            }
        }

        const validationError = validateProblem(updatedData);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        updatedData.title = updatedData.title.trim();

        const updatedProblem = await Problem.update(
            id,
            updatedData
        );

        if (!updatedProblem) {
            return res.status(409).json({
                message: "Problem state changed. Please retry."
            });
        }

        return res.status(200).json(updatedProblem);

    } catch (error) {
        console.error("Update problem:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const publishProblem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid problem ID"
            });
        }

        const result = await withTransaction(async (client) => {
            const { rows } = await client.query(
                `SELECT * FROM problems
                 WHERE id = $1 FOR UPDATE`,
                [id]
            );

            if (!rows[0]) {
                return {
                    status: 404,
                    message: "Problem not found"
                };
            }

            const counts = await TestCase.getCounts(id, client);

            if (counts.samples < 1 || counts.hidden < 1) {
                return {
                    status: 400,
                    message: "At least one sample and one hidden test case are required"
                };
            }

            const problem = await Problem.setPublished(
                id, true, client
            );

            return { status: 200, problem };
        });

        if (result.status !== 200) {
            return res.status(result.status).json({
                message: result.message
            });
        }

        return res.status(200).json(result.problem);

    } catch (error) {
        console.error("Publish problem:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const unpublishProblem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid problem ID"
            });
        }

        const problem = await Problem.setPublished(id, false);

        if (!problem) {
            return res.status(404).json({
                message: "Problem not found"
            });
        }

        return res.status(200).json(problem);

    } catch (error) {
        console.error("Unpublish problem:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const deleteProblem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid problem ID"
            });
        }

        const problem = await Problem.findById(id);

        if (!problem) {
            return res.status(404).json({
                message: "Problem not found"
            });
        }

        if (problem.is_published) {
            return res.status(409).json({
                message: "Unpublish the problem before deleting"
            });
        }

        const deleted = await Problem.delete(id);

        if (!deleted) {
            return res.status(409).json({
                message: "Problem state changed. Please retry."
            });
        }

        return res.status(200).json({
            message: "Problem deleted successfully"
        });

    } catch (error) {
        console.error("Delete problem:", error.message);

        if (error.code === "23503") {
            return res.status(409).json({
                message: "Cannot delete a problem with existing submissions"
            });
        }

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};