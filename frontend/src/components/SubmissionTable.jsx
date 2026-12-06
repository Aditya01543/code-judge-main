import { Link } from "react-router-dom";

const verdictColors = {
    ACCEPTED: "text-success",
    WRONG_ANSWER: "text-error",
    COMPILATION_ERROR: "text-error",
    RUNTIME_ERROR: "text-error",
    TIME_LIMIT_EXCEEDED: "text-warning",
    MEMORY_LIMIT_EXCEEDED: "text-warning",
    OUTPUT_LIMIT_EXCEEDED: "text-warning",
    INTERNAL_ERROR: "text-error",
    PENDING: "text-base-content/60",
    RUNNING: "text-info"
};

export const formatVerdict = verdict =>
    verdict
        ?.toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, c => c.toUpperCase());

const SubmissionTable = ({ submissions }) => {

    return (

        <div className="overflow-x-auto border
                        border-base-300 rounded-md">

            <table className="table table-zebra">

                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Problem</th>
                        <th>Verdict</th>
                        <th>Language</th>
                        <th>Submitted at</th>
                    </tr>
                </thead>

                <tbody>

                    {submissions.map(submission => (

                        <tr key={submission.id}>

                            <td>

                                <Link
                                    to={`/submissions/${submission.id}`}
                                    className="hover:underline"
                                >
                                    #{submission.id}
                                </Link>

                            </td>

                            <td>

                                <Link
                                    to={`/problems/${submission.slug}`}
                                    className="hover:underline"
                                >
                                    {submission.title}
                                </Link>

                            </td>

                            <td className={
                                verdictColors[submission.verdict]
                            }>

                                <Link
                                    to={`/submissions/${submission.id}`}
                                    className="hover:underline"
                                >
                                    {formatVerdict(submission.verdict)}
                                </Link>

                            </td>

                            <td>
                                {submission.language === "cpp"
                                    ? "C++"
                                    : submission.language}
                            </td>

                            <td className="text-xs
                                           text-base-content/60">

                                {new Date(
                                    submission.created_at
                                ).toLocaleString()}

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

            {submissions.length === 0 && (

                <p className="text-center py-12
                              text-sm text-base-content/60">

                    No submissions found.

                </p>
            )}

        </div>
    );
};

export default SubmissionTable;