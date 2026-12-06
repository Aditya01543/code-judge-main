import { useEffect } from "react";
import { Link } from "react-router-dom";

import {
    Plus,
    Pencil,
    Trash2,
    ArrowLeft
} from "lucide-react";

import { useAdminProblemStore }
    from "../managers/adminProblemManager";

const ManageProblemsPage = () => {

    const {
        problems,
        getProblems,
        deleteProblem,
        isLoading,
        isSaving,
        error
    } = useAdminProblemStore();

    useEffect(() => {

        getProblems();

    }, [getProblems]);

    const handleDelete = async problem => {

        if (!window.confirm(
            `Delete "${problem.title}" and all its test cases?`
        )) {
            return;
        }

        await deleteProblem(problem.id);
    };

    return (

        <main className="max-w-6xl mx-auto px-4 py-8">

            <Link
                to="/admin"
                className="flex items-center gap-2
                           text-sm text-base-content/60 mb-4"
            >
                <ArrowLeft size={16} />
                Administration
            </Link>

            <div className="flex items-center
                            justify-between mb-6">

                <h1 className="text-2xl font-semibold">
                    Manage problems
                </h1>

                <Link
                    to="/admin/problems/new"
                    className="btn btn-neutral btn-sm rounded-md"
                >
                    <Plus size={16} />
                    New problem
                </Link>

            </div>

            {isLoading ? (

                <div className="text-center py-16">
                    <span className="loading loading-spinner" />
                </div>

            ) : error ? (

                <p className="text-error text-sm">
                    {error}
                </p>

            ) : (

                <div className="overflow-x-auto border
                                border-base-300 rounded-md">

                    <table className="table table-zebra">

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Title</th>
                                <th>Difficulty</th>
                                <th>Test cases</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {problems.map(problem => (

                                <tr key={problem.id}>

                                    <td>{problem.id}</td>

                                    <td>{problem.title}</td>

                                    <td>{problem.difficulty}</td>

                                    <td>{problem.testcase_count}</td>

                                    <td className={
                                        problem.is_published
                                            ? "text-success"
                                            : "text-base-content/60"
                                    }>

                                        {problem.is_published
                                            ? "Published"
                                            : "Draft"}

                                    </td>

                                    <td>

                                        <div className="flex gap-2">

                                            <Link
                                                to={`/admin/problems/${problem.id}`}
                                                className="btn btn-ghost
                                                           btn-sm btn-square"
                                                title="Edit problem"
                                            >
                                                <Pencil size={16} />
                                            </Link>

                                            <button
                                                onClick={() =>
                                                    handleDelete(problem)}
                                                disabled={
                                                    isSaving ||
                                                    problem.is_published
                                                }
                                                className="btn btn-ghost
                                                           btn-sm btn-square
                                                           text-error"
                                                title="Delete problem"
                                            >
                                                <Trash2 size={16} />
                                            </button>

                                        </div>

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                    {problems.length === 0 && (

                        <p className="text-center py-12
                                      text-base-content/60 text-sm">

                            No problems created yet.

                        </p>
                    )}

                </div>

            )}

        </main>
    );
};

export default ManageProblemsPage;