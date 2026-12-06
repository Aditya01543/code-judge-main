import { useEffect, useState } from "react";

import {
    Link,
    useParams,
    useNavigate,
    useLocation
} from "react-router-dom";

import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";

import { useProblemStore } from "../managers/problemManager";
import { useAuthStore } from "../managers/authManager";
import { useExecutionStore } from "../managers/executionManager";

import CodeEditor from "../components/CodeEditor";
import TestCasePanel from "../components/TestCasePanel";
import ExecutionResult from "../components/ExecutionResult";

const DEFAULT_CODE = `#include <iostream>
using namespace std;

int main() {

    // Write your code here

    return 0;
}
`;

const difficultyColors = {
    EASY: "text-success",
    MEDIUM: "text-warning",
    HARD: "text-error"
};

const ProblemPage = () => {

    const { slug } = useParams();

    const navigate = useNavigate();
    const location = useLocation();

    const { authUser } = useAuthStore();

    const {
        selectedProblem: problem,
        isLoadingProblem,
        problemError,
        getProblem,
        clearProblem
    } = useProblemStore();

    const {
        runCode,
        submitCode,
        resetExecution,
        isExecuting,
        executionType
    } = useExecutionStore();

    const [code, setCode] = useState(DEFAULT_CODE);

    const [input, setInput] = useState("");
    const [selectedSample, setSelectedSample] = useState(0);

        useEffect(() => {

        getProblem(slug);

        resetExecution();

        setCode(
            localStorage.getItem(`code-${slug}`) ??
            DEFAULT_CODE
        );

        setInput("");
        setSelectedSample(0);

        return () => {

            clearProblem();
            resetExecution();
        };

    }, [slug, getProblem, clearProblem, resetExecution]);

    useEffect(() => {

        if (problem?.slug !== slug) return;

        if (problem.samples?.length > 0) {

            setInput(problem.samples[0].input);
            setSelectedSample(0);

        } else {

            setInput("");
            setSelectedSample(-1);
        }

    }, [problem, slug]);

        const handleCodeChange = value => {

        setCode(value);

        localStorage.setItem(
            `code-${slug}`,
            value
        );
    };

    const selectSample = index => {

        setSelectedSample(index);

        if (index === -1) {
            return;
        }

        setInput(
            problem.samples[index]?.input ?? ""
        );
    };

    const handleInputChange = value => {

        setInput(value);

        // Manually editing a sample turns it into custom input.
        setSelectedSample(-1);
    };

    const validateExecution = () => {

        if (!authUser) {

            toast.error("Log in to execute code");

            navigate("/login", {
                state: {
                    from: location.pathname
                }
            });

            return false;
        }

        if (!code.trim()) {

            toast.error("Source code cannot be empty");
            return false;
        }

        return true;
    };

    const handleRun = async () => {

        if (!validateExecution()) return;

        await runCode({
            sourceCode: code,
            language: "cpp",
            input
        });
    };

    const handleSubmit = async () => {

        if (!validateExecution()) return;

        await submitCode({
            problemId: problem.id,
            sourceCode: code,
            language: "cpp"
        });
    };

        if (isLoadingProblem) {

        return (

            <div className="flex justify-center py-24">

                <span className="loading loading-spinner" />

            </div>
        );
    }

    if (problemError) {

        return (

            <main className="text-center py-24">

                <p className="text-error mb-4">
                    {problemError}
                </p>

                <Link
                    to="/problems"
                    className="btn btn-sm"
                >
                    Back to problems
                </Link>

            </main>
        );
    }

    if (!problem || problem.slug !== slug) {
        return null;
    }

        return (

        <main className="max-w-[1600px] mx-auto
                         px-4 py-4">

            <div className="grid grid-cols-1
                            lg:grid-cols-2 gap-4 items-start">

                {/* LEFT PANEL */}

                <section className="border border-base-300
                                    rounded-md lg:sticky lg:top-4
                                    lg:max-h-[calc(100vh-90px)]
                                    overflow-y-auto">

                    <div className="p-5">

                        <Link
                            to="/problems"
                            className="flex items-center gap-2
                                       text-xs text-base-content/60
                                       hover:text-base-content mb-5"
                        >

                            <ArrowLeft size={15} />
                            All problems

                        </Link>

                        <h1 className="text-xl font-semibold">

                            {problem.id}. {problem.title}

                        </h1>

                        <div className="flex flex-wrap
                                        items-center gap-3 mt-2 mb-6">

                            <span className={`text-sm ${
                                difficultyColors[problem.difficulty]
                            }`}>

                                {problem.difficulty}

                            </span>

                            <span className="text-xs
                                             text-base-content/50">

                                {problem.tags?.join(", ")}

                            </span>

                        </div>

                        {/* Description */}

                        <p className="text-sm leading-relaxed
                                      whitespace-pre-wrap wrap-break-word">

                            {problem.description}

                        </p>

                        {/* Input format */}

                        {problem.input_format && (

                            <div className="mt-6">

                                <h2 className="font-semibold
                                               text-sm mb-2">

                                    Input format

                                </h2>

                                <p className="text-sm
                                              whitespace-pre-wrap">

                                    {problem.input_format}

                                </p>

                            </div>
                        )}

                        {/* Output format */}

                        {problem.output_format && (

                            <div className="mt-6">

                                <h2 className="font-semibold
                                               text-sm mb-2">

                                    Output format

                                </h2>

                                <p className="text-sm
                                              whitespace-pre-wrap">

                                    {problem.output_format}

                                </p>

                            </div>
                        )}

                        {/* Examples */}

                        {problem.samples?.map((sample, index) => (

                            <div key={sample.id} className="mt-6">

                                <h2 className="font-semibold
                                               text-sm mb-2">

                                    Example {index + 1}

                                </h2>

                                <div className="bg-base-200
                                                rounded-md p-3
                                                text-sm space-y-3">

                                    <div>

                                        <span className="font-medium">
                                            Input:
                                        </span>

                                        <pre className="mt-1
                                                        whitespace-pre-wrap
                                                        break-all">

                                            {sample.input}

                                        </pre>

                                    </div>

                                    <div>

                                        <span className="font-medium">
                                            Output:
                                        </span>

                                        <pre className="mt-1
                                                        whitespace-pre-wrap
                                                        break-all">

                                            {sample.expected_output}

                                        </pre>

                                    </div>

                                </div>

                                {sample.explanation && (

                                    <p className="text-sm
                                                  text-base-content/70 mt-2
                                                  whitespace-pre-wrap">

                                        {sample.explanation}

                                    </p>
                                )}

                            </div>
                        ))}

                        {/* Constraints */}

                        {problem.constraints && (

                            <div className="mt-6">

                                <h2 className="font-semibold
                                               text-sm mb-2">

                                    Constraints

                                </h2>

                                <pre className="text-sm
                                                whitespace-pre-wrap
                                                wrap-break-word">

                                    {problem.constraints}

                                </pre>

                            </div>
                        )}

                        {/* Execution limits */}

                        <div className="border-t border-base-300
                                        mt-6 pt-4 text-xs
                                        text-base-content/60
                                        space-y-2">

                            <p>
                                Time limit: {problem.time_limit_ms} ms
                            </p>

                            <p>
                                Memory limit: {problem.memory_limit_mb} MB
                            </p>

                        </div>

                    </div>

                </section>

                {/* RIGHT PANEL */}

                <section className="min-w-0 space-y-3">

                    <CodeEditor
                        code={code}
                        setCode={handleCodeChange}
                    />

                    <div className="flex items-center
                                    justify-between">

                        <button
                            onClick={() => {

                                if (window.confirm("Reset your code?")) {
                                    handleCodeChange(DEFAULT_CODE);
                                }
                            }}
                            disabled={isExecuting}
                            className="btn btn-ghost btn-sm
                                       text-base-content/60"
                        >

                            Reset code

                        </button>

                        <div className="flex items-center gap-2">

                            <button
                                onClick={handleRun}
                                disabled={isExecuting}
                                className="btn btn-sm rounded-md"
                            >

                                {isExecuting &&
                                    executionType === "RUN"
                                    ? "Running..."
                                    : "Run"}

                            </button>

                            <button
                                onClick={handleSubmit}
                                disabled={isExecuting}
                                className="btn btn-success btn-sm
                                           rounded-md"
                            >

                                {isExecuting &&
                                    executionType === "SUBMIT"
                                    ? "Submitting..."
                                    : "Submit"}

                            </button>

                        </div>

                    </div>

                    <TestCasePanel
                        samples={problem.samples ?? []}
                        selectedSample={selectedSample}
                        input={input}
                        setInput={handleInputChange}
                        selectSample={selectSample}
                    />

                    <ExecutionResult />

                </section>

            </div>

        </main>
    );
};

export default ProblemPage;