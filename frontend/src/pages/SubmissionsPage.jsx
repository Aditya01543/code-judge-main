import { useEffect, useState } from "react";

import {
    RefreshCw,
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import { useSubmissionStore }
    from "../managers/submissionManager";

import SubmissionTable
    from "../components/SubmissionTable";

const SubmissionsPage = () => {

    const [page, setPage] = useState(1);

    const limit = 20;

    const {
        submissions,
        isLoadingSubmissions,
        error,
        getSubmissions
    } = useSubmissionStore();

    useEffect(() => {

        getSubmissions(page, limit);

    }, [page, getSubmissions]);

    return (

        <main className="max-w-6xl mx-auto px-4 py-8">

            <div className="flex items-center
                            justify-between mb-6">

                <h1 className="text-2xl font-semibold">
                    Submissions
                </h1>

                <button
                    onClick={() => getSubmissions(page, limit)}
                    disabled={isLoadingSubmissions}
                    className="btn btn-ghost btn-sm"
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>

            </div>

            {isLoadingSubmissions ? (

                <div className="text-center py-16">
                    <span className="loading loading-spinner" />
                </div>

            ) : error ? (

                <p className="text-error text-sm">
                    {error}
                </p>

            ) : (

                <SubmissionTable submissions={submissions} />

            )}

            <div className="flex justify-end
                            items-center gap-3 mt-4">

                <button
                    className="btn btn-ghost btn-sm btn-square"
                    disabled={page === 1 || isLoadingSubmissions}
                    onClick={() => setPage(p => p - 1)}
                >
                    <ChevronLeft size={17} />
                </button>

                <span className="text-sm">
                    Page {page}
                </span>

                <button
                    className="btn btn-ghost btn-sm btn-square"
                    disabled={
                        submissions.length < limit ||
                        isLoadingSubmissions
                    }
                    onClick={() => setPage(p => p + 1)}
                >
                    <ChevronRight size={17} />
                </button>

            </div>

        </main>
    );
};

export default SubmissionsPage;