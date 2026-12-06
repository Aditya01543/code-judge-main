import { Link } from "react-router-dom";

const difficultyColors = {
    EASY: "text-success",
    MEDIUM: "text-warning",
    HARD: "text-error"
};

const ProblemTable = ({ problems }) => {

    return (

        <div className="overflow-x-auto border
                        border-base-300 rounded-md">

            <table className="table table-zebra">

                <thead>

                    <tr className="border-base-300">

                        <th className="w-16">#</th>
                        <th>Title</th>
                        <th className="w-28">Difficulty</th>
                        <th className="hidden md:table-cell">
                            Tags
                        </th>

                    </tr>

                </thead>

                <tbody>

                    {problems.map(problem => (

                        <tr key={problem.id}>

                            <td className="text-base-content/60">
                                {problem.id}
                            </td>

                            <td>

                                <Link
                                    to={`/problems/${problem.slug}`}
                                    className="font-medium hover:underline"
                                >
                                    {problem.title}
                                </Link>

                            </td>

                            <td className={
                                difficultyColors[problem.difficulty]
                            }>
                                {problem.difficulty.charAt(0) +
                                    problem.difficulty.slice(1).toLowerCase()}
                            </td>

                            <td className="hidden md:table-cell
                                           text-base-content/60 text-xs">

                                {problem.tags?.join(", ")}

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

            {problems.length === 0 && (

                <div className="text-center py-12
                                text-sm text-base-content/60">

                    No problems found.

                </div>
            )}

        </div>
    );
};

export default ProblemTable;