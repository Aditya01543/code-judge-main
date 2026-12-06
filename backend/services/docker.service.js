import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";

const IMAGE = "judge-cpp:1.0";

const OUTPUT_LIMIT = 64 * 1024;
const COMPILE_TIMEOUT = 20000;
const DOCKER_TIMEOUT = 15000;

const runDocker = (
    args,
    {
        input = "",
        timeoutMs = DOCKER_TIMEOUT,
        outputLimit = OUTPUT_LIMIT
    } = {}
) => {
    return new Promise((resolve, reject) => {
        const startedAt = performance.now();

        const child = spawn("docker", args, {
            shell: false,
            windowsHide: true,
            stdio: ["pipe", "pipe", "pipe"]
        });

        const stdoutChunks = [];
        const stderrChunks = [];

        let outputBytes = 0;
        let timedOut = false;
        let outputExceeded = false;

        const timer = setTimeout(() => {
            timedOut = true;
            child.kill();
        }, timeoutMs);

        const collectOutput = (chunks, data) => {
            if (outputExceeded) return;

            outputBytes += data.length;

            if (outputBytes > outputLimit) {
                outputExceeded = true;
                child.kill();
                return;
            }

            chunks.push(data);
        };

        child.stdout.on("data", data => {
            collectOutput(stdoutChunks, data);
        });

        child.stderr.on("data", data => {
            collectOutput(stderrChunks, data);
        });

        child.on("error", error => {
            clearTimeout(timer);
            reject(error);
        });

        child.on("close", (exitCode, signal) => {
            clearTimeout(timer);

            resolve({
                exitCode,
                signal,
                stdout: Buffer.concat(stdoutChunks).toString("utf8"),
                stderr: Buffer.concat(stderrChunks).toString("utf8"),
                timedOut,
                outputExceeded,
                durationMs: performance.now() - startedAt
            });
        });

        child.stdin.on("error", () => {
            // Program may terminate before reading all input.
        });

        child.stdin.end(input);
    });
};

const removeContainer = async (containerName) => {
    const result = await runDocker(
        ["rm", "-f", containerName],
        { timeoutMs: 5000 }
    );

    if (
        result.exitCode !== 0 &&
        !result.stderr.includes("No such container")
    ) {
        throw new Error(
            `Container cleanup failed: ${result.stderr}`
        );
    }
};

const inspectContainer = async (containerName) => {
    const result = await runDocker([
        "inspect",
        "--format",
        "{{json .State}}",
        containerName
    ]);

    if (result.exitCode !== 0) {
        throw new Error("Unable to inspect container");
    }

    return JSON.parse(result.stdout.trim());
};

const getContainerArgs = ({
    name,
    memoryMb,
    workspace,
    readOnlyWorkspace
}) => {
    return [
        "run",
        "--name", name,

        "--network", "none",
        "--memory", `${memoryMb}m`,
        "--memory-swap", `${memoryMb}m`,
        "--cpus", "1",
        "--pids-limit", "64",

        "--cap-drop", "ALL",
        "--security-opt", "no-new-privileges",
        "--read-only",

        "--log-driver", "none",

        "--tmpfs", "/tmp:rw,noexec,nosuid,size=64m",

        "--mount",
        `type=bind,source=${workspace},target=/workspace${readOnlyWorkspace ? ",readonly" : ""}`,

        "--workdir", "/workspace",

        "-i",
        IMAGE
    ];
};

export const compileCpp = async (workspace) => {
    const containerName = `judge-compile-${randomUUID()}`;

    try {
        const args = getContainerArgs({
            name: containerName,
            memoryMb: 512,
            workspace,
            readOnlyWorkspace: false
        });

        args.push(
            "timeout",
            "--signal=KILL",
            "15s",
            "g++",
            "-std=c++17",
            "-O2",
            "main.cpp",
            "-o",
            "main"
        );

        const result = await runDocker(args, {
            timeoutMs: COMPILE_TIMEOUT
        });

        if (result.timedOut) {
            return {
                success: false,
                verdict: "INTERNAL_ERROR",
                error: "Compilation container timed out"
            };
        }

        if (result.outputExceeded) {
            return {
                success: false,
                verdict: "COMPILATION_ERROR",
                error: "Compiler output limit exceeded"
            };
        }

        const state = await inspectContainer(containerName);

        if (result.exitCode !== 0) {
            if (state.Error) {
                return {
                    success: false,
                    verdict: "INTERNAL_ERROR",
                    error: "Unable to start compiler"
                };
            }

            return {
                success: false,
                verdict: "COMPILATION_ERROR",
                error: result.stderr ||
                    "Compilation failed or exceeded resource limits"
            };
        }

        return {
            success: true,
            compilationTimeMs: result.durationMs
        };

    } finally {
        await removeContainer(containerName);
    }
};

export const executeCpp = async (
    workspace,
    input,
    {
        timeLimitMs = 2000,
        memoryLimitMb = 256
    } = {}
) => {
    const containerName = `judge-run-${randomUUID()}`;

    try {
        const args = getContainerArgs({
            name: containerName,
            memoryMb: memoryLimitMb,
            workspace,
            readOnlyWorkspace: true
        });

        args.push(
            "timeout",
            "--signal=TERM",
            "--kill-after=0.2s",
            `${timeLimitMs / 1000}s`,
            "./main"
        );

        const result = await runDocker(args, {
            input,
            timeoutMs: timeLimitMs + 10000
        });

        if (result.outputExceeded) {
            return {
                verdict: "OUTPUT_LIMIT_EXCEEDED",
                executionTimeMs: result.durationMs
            };
        }

        if (result.timedOut) {
            return {
                verdict: "INTERNAL_ERROR",
                error: "Docker execution watchdog timed out",
                executionTimeMs: result.durationMs
            };
        }

        const state = await inspectContainer(containerName);

        const baseResult = {
            stdout: result.stdout,
            stderr: result.stderr,
            exitCode: result.exitCode,
            executionTimeMs: result.durationMs
        };

        if (state.OOMKilled) {
            return {
                ...baseResult,
                verdict: "MEMORY_LIMIT_EXCEEDED"
            };
        }

        if (state.Error) {
            return {
                ...baseResult,
                verdict: "INTERNAL_ERROR"
            };
        }

        if (
            result.exitCode === 124 ||
            result.exitCode === 137
        ) {
            return {
                ...baseResult,
                verdict: "TIME_LIMIT_EXCEEDED"
            };
        }

        if (result.exitCode !== 0) {
            return {
                ...baseResult,
                verdict: "RUNTIME_ERROR"
            };
        }

        return {
            ...baseResult,
            verdict: "SUCCESS"
        };

    } finally {
        await removeContainer(containerName);
    }
};