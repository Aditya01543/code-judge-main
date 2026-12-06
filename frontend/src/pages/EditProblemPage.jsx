import { useEffect, useState } from "react";

import {
    Link,
    useNavigate,
    useParams
} from "react-router-dom";

import {
    ArrowLeft,
    Plus,
    Pencil,
    Trash2
} from "lucide-react";

import { useAdminProblemStore }
    from "../managers/adminProblemManager";

import ProblemForm from "../components/ProblemForm";
import TestCaseForm from "../components/TestCaseForm";

const EditProblemPage = () => {

    const { id } = useParams();
    const navigate = useNavigate();

    const isNew = !id;

    const [tab, setTab] = useState("details");

    const [showTestcaseForm, setShowTestcaseForm] =
        useState(false);

    const [editingTestcase, setEditingTestcase] =
        useState(null);

    const {
        selectedProblem,
        getProblem,
        createProblem,
        updateProblem,
        setPublished,
        createTestCase,
        updateTestCase,
        deleteTestCase,
        isLoading,
        isSaving,
        error
    } = useAdminProblemStore();

    const problem = isNew ? null : selectedProblem;

    const testcases = problem?.testcases ?? [];

    const published = problem?.is_published ?? false;

        useEffect(() => {

        setTab("details");
        setShowTestcaseForm(false);
        setEditingTestcase(null);

        if (!isNew) {
            getProblem(id);
        }

    }, [id, isNew, getProblem]);

        const handleSaveProblem = async data => {

        if (isNew) {

            const created = await createProblem(data);

            if (created) {

                navigate(
                    `/admin/problems/${created.id}`,
                    { replace: true }
                );
            }

        } else {

            await updateProblem(id, data);
        }
    };

    const handlePublish = async () => {

        if (published && !window.confirm(
            "Unpublish this problem?"
        )) {
            return;
        }

        await setPublished(id, !published);
    };

    const handleSaveTestcase = async data => {

        const success = editingTestcase

            ? await updateTestCase(
                id,
                editingTestcase.id,
                data
            )

            : await createTestCase(id, data);

        if (success) {

            setShowTestcaseForm(false);
            setEditingTestcase(null);
        }
    };

    const handleDeleteTestcase = async testcaseId => {

        if (!window.confirm("Delete this test case?")) {
            return;
        }

        await deleteTestCase(id, testcaseId);
    };

    const openNewTestcase = () => {

        setEditingTestcase(null);
        setShowTestcaseForm(true);
    };

    const openEditTestcase = testcase => {

        setEditingTestcase(testcase);
        setShowTestcaseForm(true);
    };

        if (!isNew && isLoading && !problem) {

        return (

            <div className="text-center py-20">
                <span className="loading loading-spinner" />
            </div>
        );
    }

    if (!isNew && error) {

        return (
            <p className="text-error text-center py-20">
                {error}
            </p>
        );
    }

    if (!isNew && (!problem || String(problem.id) !== id)) {
        return null;
    }

        return (

        <main className="max-w-4xl mx-auto px-4 py-8">

            <Link
                to="/admin/problems"
                className="flex items-center gap-2
                           text-sm text-base-content/60 mb-5"
            >
                <ArrowLeft size={16} />
                Manage problems
            </Link>

            <div className="flex flex-wrap items-center
                            justify-between gap-3 mb-6">

                <h1 className="text-2xl font-semibold">

                    {isNew
                        ? "Create problem"
                        : problem.title}

                </h1>

                {!isNew && (

                    <div className="flex items-center gap-3">

                        <span className={`text-sm ${
                            published
                                ? "text-success"
                                : "text-base-content/60"
                        }`}>

                            {published ? "Published" : "Draft"}

                        </span>

                        <button
                            onClick={handlePublish}
                            disabled={isSaving || isLoading}
                            className={`btn btn-sm rounded-md ${
                                published
                                    ? "btn-outline"
                                    : "btn-success"
                            }`}
                        >

                            {published
                                ? "Unpublish"
                                : "Publish"}

                        </button>

                    </div>
                )}

            </div>

            {published && (

                <p className="text-sm text-base-content/60
                              bg-base-200 p-3 rounded-md mb-5">

                    Unpublish this problem before modifying
                    its details or test cases.

                </p>
            )}

            {!isNew && (

                <div className="flex gap-6 border-b
                                border-base-300 mb-6">

                    {[
                        ["details", "Problem details"],
                        ["testcases", `Test cases (${testcases.length})`]

                    ].map(([value, label]) => (

                        <button
                            key={value}
                            onClick={() => setTab(value)}
                            className={`pb-3 text-sm border-b-2 ${
                                tab === value
                                    ? "border-base-content font-medium"
                                    : "border-transparent text-base-content/60"
                            }`}
                        >

                            {label}

                        </button>

                    ))}

                </div>
            )}

            {(isNew || tab === "details") && (

                <ProblemForm
                    key={isNew
                        ? "new"
                        : `${problem.id}-${problem.updated_at}`}
                    problem={problem}
                    onSubmit={handleSaveProblem}
                    isSaving={isSaving}
                    disabled={published}
                />

            )}

            {!isNew && tab === "testcases" && (

                <section className="space-y-4">

                    <div className="flex items-center
                                    justify-between">

                        <h2 className="font-semibold">
                            Test cases
                        </h2>

                        <button
                            onClick={openNewTestcase}
                            disabled={
                                published ||
                                isSaving ||
                                showTestcaseForm
                            }
                            className="btn btn-sm rounded-md"
                        >
                            <Plus size={16} />
                            Add test case
                        </button>

                    </div>

                    <p className="text-xs text-base-content/60">

                        {testcases.filter(t => t.is_sample).length}
                        {" sample · "}
                        {testcases.filter(t => !t.is_sample).length}
                        {" hidden"}

                    </p>

                    {showTestcaseForm && !published && (

                        <TestCaseForm
                            key={editingTestcase?.id ?? "new"}
                            testcase={editingTestcase}
                            onSubmit={handleSaveTestcase}
                            isSaving={isSaving}
                            onCancel={() => {
                                setShowTestcaseForm(false);
                                setEditingTestcase(null);
                            }}
                        />

                    )}

                    {testcases.map((testcase, index) => (

                        <div
                            key={testcase.id}
                            className="border border-base-300
                                       rounded-md p-4"
                        >

                            <div className="flex items-center
                                            justify-between mb-3">

                                <div className="flex items-center gap-3">

                                    <span className="text-sm font-medium">

                                        Test case {index + 1}

                                    </span>

                                    <span className="text-xs
                                                     text-base-content/60">

                                        {testcase.is_sample
                                            ? "Sample"
                                            : "Hidden"}

                                    </span>

                                </div>

                                <div className="flex gap-1">

                                    <button
                                        onClick={() =>
                                            openEditTestcase(testcase)}
                                        disabled={published || isSaving}
                                        className="btn btn-ghost
                                                   btn-sm btn-square"
                                    >
                                        <Pencil size={15} />
                                    </button>

                                    <button
                                        onClick={() =>
                                            handleDeleteTestcase(
                                                testcase.id
                                            )}
                                        disabled={published || isSaving}
                                        className="btn btn-ghost
                                                   btn-sm btn-square text-error"
                                    >
                                        <Trash2 size={15} />
                                    </button>

                                </div>

                            </div>

                            <div className="grid grid-cols-1
                                            sm:grid-cols-2 gap-3">

                                {[
                                    ["Input", testcase.input],
                                    [
                                        "Expected output",
                                        testcase.expected_output
                                    ]

                                ].map(([label, value]) => (

                                    <div key={label}>

                                        <p className="text-xs
                                                      text-base-content/60 mb-1">

                                            {label}

                                        </p>

                                        <pre className="bg-base-200
                                                        p-3 rounded-md
                                                        text-sm max-h-40
                                                        overflow-auto
                                                        whitespace-pre-wrap
                                                        break-all">

                                            {value || "(empty)"}

                                        </pre>

                                    </div>

                                ))}

                            </div>

                            {testcase.explanation && (

                                <p className="text-sm
                                              text-base-content/70 mt-3">

                                    {testcase.explanation}

                                </p>

                            )}

                        </div>

                    ))}

                    {testcases.length === 0 && (

                        <p className="text-center text-sm
                                      text-base-content/60 py-8">

                            No test cases added yet.

                        </p>
                    )}

                </section>
            )}

        </main>
    );
};

export default EditProblemPage;