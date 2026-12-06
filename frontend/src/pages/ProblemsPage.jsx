import { useEffect, useState } from "react";

import {
    Search,
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import { useProblemStore } from "../managers/problemManager";

import ProblemTable from "../components/ProblemTable";

const ProblemsPage = () => {

    const [search, setSearch] = useState("");
    const [difficulty, setDifficulty] = useState("");
    const [page, setPage] = useState(1);

    const {
        problems,
        pagination,
        isLoadingProblems,
        problemsError,
        getProblems
    } = useProblemStore();

    useEffect(() => {

        const timer = setTimeout(() => {

            getProblems({
                page,
                search,
                difficulty
            });

        }, 300);

        return () => clearTimeout(timer);

    }, [page, search, difficulty, getProblems]);

    return (

        <main className="max-w-6xl mx-auto px-4 py-8">

            <h1 className="text-2xl font-semibold">
                Problems
            </h1>

            <p className="text-sm text-base-content/60 mt-1 mb-6">
                Practice programming and problem solving.
            </p>

            <div className="flex flex-wrap items-center
                            gap-3 mb-4">

                <label className="input input-sm
                                  w-full sm:max-w-xs rounded-md">

                    <Search size={16} />

                    <input
                        type="search"
                        placeholder="Search problems..."
                        value={search}
                        onChange={e => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                    />

                </label>

                <select
                    value={difficulty}
                    onChange={e => {
                        setDifficulty(e.target.value);
                        setPage(1);
                    }}
                    className="select select-sm w-40 rounded-md"
                >

                    <option value="">All difficulties</option>
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>

                </select>

            </div>

            {isLoadingProblems ? (

                <div className="flex justify-center py-16">
                    <span className="loading loading-spinner" />
                </div>

            ) : problemsError ? (

                <div className="py-10 text-center text-sm">

                    <p className="text-error">
                        {problemsError}
                    </p>

                    <button
                        className="btn btn-sm mt-3"
                        onClick={() => getProblems({
                            page,
                            search,
                            difficulty
                        })}
                    >
                        Retry
                    </button>

                </div>

            ) : (

                <ProblemTable problems={problems} />
            )}

            <div className="flex items-center
                            justify-between mt-4">

                <span className="text-sm text-base-content/60">

                    {pagination.total} problems

                </span>

                <div className="flex items-center gap-3">

                    <button
                        className="btn btn-sm btn-ghost btn-square"
                        disabled={page <= 1 || isLoadingProblems}
                        onClick={() => setPage(p => p - 1)}
                        aria-label="Previous page"
                    >

                        <ChevronLeft size={17} />

                    </button>

                    <span className="text-sm">

                        {page} / {Math.max(1, pagination.totalPages)}

                    </span>

                    <button
                        className="btn btn-sm btn-ghost btn-square"
                        disabled={
                            page >= pagination.totalPages ||
                            isLoadingProblems
                        }
                        onClick={() => setPage(p => p + 1)}
                        aria-label="Next page"
                    >

                        <ChevronRight size={17} />

                    </button>

                </div>

            </div>

        </main>
    );
};

export default ProblemsPage;