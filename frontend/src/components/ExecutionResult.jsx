import { useExecutionStore } from "../managers/executionManager";

const verdictLabels = {
    SUCCESS: "Execution successful",
    ACCEPTED: "Accepted",
    WRONG_ANSWER: "Wrong Answer",
    COMPILATION_ERROR: "Compilation Error",
    RUNTIME_ERROR: "Runtime Error",
    TIME_LIMIT_EXCEEDED: "Time Limit Exceeded",
    MEMORY_LIMIT_EXCEEDED: "Memory Limit Exceeded",
    OUTPUT_LIMIT_EXCEEDED: "Output Limit Exceeded",
    INTERNAL_ERROR: "Internal Error"
};

const ExecutionResult = () => {

    const {
        job,
        jobId,
        jobStatus,
        executionType,
        executionError,
        isExecuting
    } = useExecutionStore();

    const result = job?.result;

    const isSuccess =
        result?.verdict === "SUCCESS" ||
        result?.verdict === "ACCEPTED";

    const formatMs = value => {

        if (value == null) return "—";

        return `${Number(value).toFixed(0)} ms`;
    };

    const renderResult = () => {

        if (executionError) {

            return (
                <p className="text-sm text-error">
                    {executionError}
                </p>
            );
        }

        if (isExecuting) {

            return (

                <div className="flex items-center gap-3 py-4">

                    <span className="loading loading-spinner
                                     loading-sm" />

                    <div>

                        <p className="text-sm font-medium">

                            {jobStatus === "RUNNING"
                                ? "Running..."
                                : "Queued..."}

                        </p>

                        <p className="text-xs text-base-content/60">

                            {jobStatus === "RUNNING"
                                ? "A worker is processing your code."
                                : "Waiting for an available worker."}

                        </p>

                    </div>

                </div>
            );
        }

        if (job?.status === "FAILED") {

            return (
                <p className="text-sm text-error">

                    {job.error_message ||
                        "Execution infrastructure failed."}

                </p>
            );
        }

        if (!result) {

            return (

                <p className="text-sm text-base-content/50 py-4">
                    Run or submit your code to see the result.
                </p>
            );
        }

        return (

            <div className="space-y-4">

                <h3 className={`font-semibold text-lg ${
                    isSuccess ? "text-success" : "text-error"
                }`}>

                    {verdictLabels[result.verdict] ||
                        result.verdict}

                </h3>

                {executionType === "SUBMIT" && (

                    <p className="text-sm">

                        Test cases passed:{" "}

                        <span className="font-medium">

                            {result.testsPassed ?? 0}
                            {" / "}
                            {result.totalTests ?? 0}

                        </span>

                    </p>
                )}

                <div className="flex flex-wrap gap-x-5
                                gap-y-2 text-xs
                                text-base-content/60">

                    <span>
                        Execution: {formatMs(result.executionTimeMs)}
                    </span>

                    <span>
                        Compilation: {formatMs(result.compilationTimeMs)}
                    </span>

                    <span>
                        Processing: {formatMs(job.actual_time_ms)}
                    </span>

                </div>

                {executionType === "RUN" &&
                    result.stdout != null && (

                    <div>

                        <p className="text-xs mb-1
                                      text-base-content/60">
                            Output
                        </p>

                        <pre className="bg-base-200 rounded-md
                                        p-3 text-sm whitespace-pre-wrap
                                        break-all max-h-60 overflow-auto">

                            {result.stdout || "(empty output)"}

                        </pre>

                    </div>
                )}

                {executionType === "RUN" && result.stderr && (

                    <div>

                        <p className="text-xs mb-1 text-error">
                            Standard error
                        </p>

                        <pre className="bg-base-200 rounded-md
                                        p-3 text-sm whitespace-pre-wrap
                                        break-all max-h-60 overflow-auto">

                            {result.stderr}

                        </pre>

                    </div>
                )}

                {(result.error || result.errorMessage) && (

                    <pre className="bg-base-200 rounded-md
                                    p-3 text-sm whitespace-pre-wrap
                                    break-all max-h-60 overflow-auto">

                        {result.error || result.errorMessage}

                    </pre>
                )}

            </div>
        );
    };

    return (

        <div className="border border-base-300 rounded-md">

            <div className="flex items-center justify-between
                            bg-base-200 border-b border-base-300
                            px-3 py-2">

                <span className="text-sm font-medium">
                    Result
                </span>

                {jobId && (

                    <span className="text-xs text-base-content/50">
                        Job #{jobId}
                    </span>

                )}

            </div>

            <div className="p-4">

                {renderResult()}

            </div>

        </div>
    );
};

export default ExecutionResult;