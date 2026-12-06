import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import { ArrowLeft } from "lucide-react";

import { useSubmissionStore }
    from "../managers/submissionManager";

import { useThemeStore }
    from "../managers/themeManager";

import { formatVerdict }
    from "../components/SubmissionTable";

const SubmissionPage = () => {

    const { id } = useParams();
    const { theme } = useThemeStore();

    const {
        selectedSubmission: submission,
        getSubmission,
        isLoadingSubmission,
        error
    } = useSubmissionStore();

    useEffect(() => {

        getSubmission(id);

    }, [id, getSubmission]);

    if (isLoadingSubmission) {

        return (
            <div className="text-center py-20">
                <span className="loading loading-spinner" />
            </div>
        );
    }

    if (error) {

        return (
            <p className="text-error text-center py-20">
                {error}
            </p>
        );
    }

    if (!submission || String(submission.id) !== id) {
        return null;
    }

    const job = submission.job;
    const result = job?.result;

    const formatMs = value =>
        value == null
            ? "—"
            : `${Number(value).toFixed(0)} ms`;

    const waitingTime = job?.started_at && job?.created_at
        ? new Date(job.started_at) - new Date(job.created_at)
        : null;

    const turnaroundTime = job?.completed_at && job?.created_at
        ? new Date(job.completed_at) - new Date(job.created_at)
        : null;

    return (

        <main className="max-w-5xl mx-auto px-4 py-8">

            <Link
                to="/submissions"
                className="flex items-center gap-2
                           text-sm text-base-content/60 mb-5"
            >
                <ArrowLeft size={16} />
                All submissions
            </Link>

            <div className="flex items-center
                            justify-between mb-5">

                <h1 className="text-xl font-semibold">
                    Submission #{submission.id}
                </h1>

                <button
                    className="btn btn-sm"
                    onClick={() => getSubmission(id)}
                >
                    Refresh
                </button>

            </div>

            <div className="border border-base-300
                            rounded-md p-4 mb-4">

                <h2 className={`text-xl font-semibold mb-4 ${
                    submission.verdict === "ACCEPTED"
                        ? "text-success"
                        : ["PENDING", "RUNNING"].includes(
                            submission.verdict
                        )
                            ? "text-info"
                            : "text-error"
                }`}>

                    {formatVerdict(submission.verdict)}

                </h2>

                <div className="grid grid-cols-2
                                md:grid-cols-3 gap-5 text-sm">

                    {[
                        [
                            "Test cases passed",
                            `${result?.testsPassed ??
                                submission.tests_passed ?? 0} / ${
                                result?.totalTests ??
                                submission.total_tests ?? 0}`
                        ],
                        [
                            "Execution time",
                            formatMs(
                                result?.executionTimeMs ??
                                submission.execution_time_ms
                            )
                        ],
                        [
                            "Processing time",
                            formatMs(job?.actual_time_ms)
                        ],
                        [
                            "Waiting time",
                            formatMs(waitingTime)
                        ],
                        [
                            "Turnaround time",
                            formatMs(turnaroundTime)
                        ],
                        [
                            "Language",
                            "C++ 17"
                        ]

                    ].map(([label, value]) => (

                        <div key={label}>

                            <p className="text-xs
                                          text-base-content/60 mb-1">
                                {label}
                            </p>

                            <p className="font-medium">
                                {value}
                            </p>

                        </div>

                    ))}

                </div>

            </div>

            {(result?.errorMessage || submission.error_message ||
                job?.error_message) && (

                <pre className="p-4 bg-base-200 text-error
                                text-sm rounded-md mb-4
                                whitespace-pre-wrap break-all">

                    {result?.errorMessage ||
                        submission.error_message ||
                        job?.error_message}

                </pre>
            )}

            <div className="border border-base-300
                            rounded-md overflow-hidden">

                <div className="bg-base-200 px-3 py-2
                                border-b border-base-300 text-sm">
                    Source code
                </div>

                <Editor
                    height="450px"
                    language="cpp"
                    value={submission.source_code}
                    theme={theme === "dark"
                        ? "vs-dark"
                        : "vs-light"}
                    options={{
                        readOnly: true,
                        minimap: { enabled: false },
                        fontSize: 14,
                        scrollBeyondLastLine: false,
                        automaticLayout: true
                    }}
                />

            </div>

        </main>
    );
};

export default SubmissionPage;