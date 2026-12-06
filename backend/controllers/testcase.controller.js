import Problem from "../models/problem.model.js";
import TestCase from "../models/testcase.model.js";

import { withTransaction } from "../lib/db.js";
import { isValidId } from "../lib/utils.js";

const validateTestCase = (testcase) => {
    if (typeof testcase.input !== "string") {
        return "Input must be a string";
    }

    if (typeof testcase.expected_output !== "string") {
        return "Expected output must be a string";
    }

    if (typeof testcase.is_sample !== "boolean") {
        return "isSample must be a boolean";
    }

    if (
        testcase.explanation !== null &&
        typeof testcase.explanation !== "string"
    ) {
        return "Explanation must be a string or null";
    }

    return null;
};

const modifyTestCases = async (problemId, callback) => {
    return withTransaction(async (client) => {
        const { rows } = await client.query(
            `SELECT * FROM problems
             WHERE id = $1 FOR UPDATE`,
            [problemId]
        );

        const problem = rows[0];

        if (!problem) {
            return {
                status: 404,
                body: { message: "Problem not found" }
            };
        }

        if (problem.is_published) {
            return {
                status: 409,
                body: {
                    message: "Unpublish the problem before modifying test cases"
                }
            };
        }

        return callback(client);
    });
};

export const createTestCase = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid problem ID"
            });
        }

        const {
            input,
            expectedOutput,
            explanation = null,
            isSample = false
        } = req.body;

        const validationError = validateTestCase({
            input,
            expected_output: expectedOutput,
            explanation,
            is_sample: isSample
        });

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const result = await modifyTestCases(
            id,
            async (client) => {
                const testcase = await TestCase.create({
                    problemId: id,
                    input,
                    expectedOutput,
                    explanation,
                    isSample
                }, client);

                return {
                    status: 201,
                    body: testcase
                };
            }
        );

        return res.status(result.status).json(result.body);

    } catch (error) {
        console.error("Create testcase:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const getTestCases = async (req, res) => {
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

        return res.status(200).json(testcases);

    } catch (error) {
        console.error("Get testcases:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const updateTestCase = async (req, res) => {
    try {
        const { id, testcaseId } = req.params;

        if (!isValidId(id) || !isValidId(testcaseId)) {
            return res.status(400).json({
                message: "Invalid ID"
            });
        }

        const result = await modifyTestCases(
            id,
            async (client) => {
                const testcase = await TestCase.findById(
                    id, testcaseId, client
                );

                if (!testcase) {
                    return {
                        status: 404,
                        body: { message: "Test case not found" }
                    };
                }

                const fieldMap = {
                    input: "input",
                    expectedOutput: "expected_output",
                    explanation: "explanation",
                    isSample: "is_sample"
                };

                const updatedData = { ...testcase };

                for (const [key, column] of Object.entries(fieldMap)) {
                    if (Object.hasOwn(req.body, key)) {
                        updatedData[column] = req.body[key];
                    }
                }

                const validationError = validateTestCase(updatedData);

                if (validationError) {
                    return {
                        status: 400,
                        body: { message: validationError }
                    };
                }

                const updated = await TestCase.update(
                    id, testcaseId, updatedData, client
                );

                return {
                    status: 200,
                    body: updated
                };
            }
        );

        return res.status(result.status).json(result.body);

    } catch (error) {
        console.error("Update testcase:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const deleteTestCase = async (req, res) => {
    try {
        const { id, testcaseId } = req.params;

        if (!isValidId(id) || !isValidId(testcaseId)) {
            return res.status(400).json({
                message: "Invalid ID"
            });
        }

        const result = await modifyTestCases(
            id,
            async (client) => {
                const deleted = await TestCase.delete(
                    id, testcaseId, client
                );

                if (!deleted) {
                    return {
                        status: 404,
                        body: { message: "Test case not found" }
                    };
                }

                return {
                    status: 200,
                    body: {
                        message: "Test case deleted successfully"
                    }
                };
            }
        );

        return res.status(result.status).json(result.body);

    } catch (error) {
        console.error("Delete testcase:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};