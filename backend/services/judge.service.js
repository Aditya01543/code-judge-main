import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
    compileCpp,
    executeCpp
} from "./docker.service.js";

const withWorkspace = async (sourceCode, callback) => {
    const workspace = await fs.mkdtemp(
        path.join(os.tmpdir(), "code-judge-")
    );

    try {
        await fs.writeFile(
            path.join(workspace, "main.cpp"),
            sourceCode,
            "utf8"
        );

        return await callback(workspace);

    } finally {
        await fs.rm(workspace, {
            recursive: true,
            force: true
        });
    }
};

const normalizeOutput = (output) => {
    return output.trim().replace(/\s+/g, " ");
};

const compareOutput = (actual, expected) => {
    return normalizeOutput(actual) ===
        normalizeOutput(expected);
};

export const runCode = async ({
    sourceCode,
    language = "cpp",
    input = "",
    timeLimitMs = 2000,
    memoryLimitMb = 256
}) => {
    if (language !== "cpp") {
        throw new Error("Unsupported language");
    }

    return withWorkspace(sourceCode, async (workspace) => {
        const compilation = await compileCpp(workspace);

        if (!compilation.success) {
            return {
                verdict: compilation.verdict,
                error: compilation.error
            };
        }

        const execution = await executeCpp(
            workspace,
            input,
            {
                timeLimitMs,
                memoryLimitMb
            }
        );

        return {
            ...execution,
            compilationTimeMs:
                compilation.compilationTimeMs
        };
    });
};

export const judgeCode = async ({
    sourceCode,
    language = "cpp",
    testCases,
    timeLimitMs = 2000,
    memoryLimitMb = 256
}) => {
    if (language !== "cpp") {
        throw new Error("Unsupported language");
    }

    if (!Array.isArray(testCases) || testCases.length === 0) {
        throw new Error("No test cases provided");
    }

    return withWorkspace(sourceCode, async (workspace) => {
        const compilation = await compileCpp(workspace);

        if (!compilation.success) {
            return {
                verdict: compilation.verdict,
                errorMessage: compilation.error,
                testsPassed: 0,
                totalTests: testCases.length
            };
        }

        let testsPassed = 0;
        let totalExecutionTimeMs = 0;
        let maxExecutionTimeMs = 0;

        const buildResult = (verdict, extra = {}) => ({
            verdict,
            testsPassed,
            totalTests: testCases.length,
            totalExecutionTimeMs,
            executionTimeMs: maxExecutionTimeMs,
            compilationTimeMs:
                compilation.compilationTimeMs,
            ...extra
        });

        for (let i = 0; i < testCases.length; i++) {
            const testCase = testCases[i];

            const result = await executeCpp(
                workspace,
                testCase.input,
                {
                    timeLimitMs,
                    memoryLimitMb
                }
            );

            const duration = result.executionTimeMs ?? 0;

            totalExecutionTimeMs += duration;

            maxExecutionTimeMs = Math.max(
                maxExecutionTimeMs,
                duration
            );

            if (result.verdict !== "SUCCESS") {
                return buildResult(result.verdict, {
                    failedTest: i + 1
                });
            }

            const isCorrect = compareOutput(
                result.stdout,
                testCase.expected_output
            );

            if (!isCorrect) {
                return buildResult("WRONG_ANSWER", {
                    failedTest: i + 1
                });
            }

            testsPassed++;
        }

        return buildResult("ACCEPTED");
    });
};