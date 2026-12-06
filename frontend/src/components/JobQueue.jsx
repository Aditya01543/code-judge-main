const JobQueue = ({ jobs, mode }) => {

    return (

        <section className="border border-base-300 rounded-md">

            <div className="px-4 py-3 border-b border-base-300
                            flex items-center justify-between">

                <h2 className="font-medium">
                    Pending queue
                </h2>

                <span className="text-xs text-base-content/60">
                    {mode} · {jobs.length} displayed
                </span>

            </div>

            <div className="p-4">

                {jobs.length === 0 ? (

                    <p className="text-sm text-base-content/50
                                  text-center py-8">

                        Queue is empty.

                    </p>

                ) : (

                    <div className="flex gap-2 overflow-x-auto pb-2">

                        {jobs.map((job, index) => (

                            <div
                                key={job.id}
                                className={`shrink-0 w-28
                                    border rounded-md p-3 ${
                                        mode === "TCAS" && job.is_aged
                                            ? "border-warning"
                                            : index === 0
                                                ? "border-base-content"
                                                : "border-base-300"
                                    }`}
                            >

                                <div className="flex items-center
                                                justify-between">

                                    <span className="text-xs font-medium">
                                        #{job.id}
                                    </span>

                                    <span className="text-xs
                                                     text-base-content/50">
                                        {index + 1}
                                    </span>

                                </div>

                                <p className="text-2xl font-semibold
                                              mt-2">

                                    {job.testcase_count}

                                </p>

                                <p className="text-xs
                                              text-base-content/60">
                                    Test cases
                                </p>

                                <div className="border-t border-base-300
                                                mt-3 pt-2 text-xs
                                                text-base-content/60">

                                    <p>{job.job_type}</p>

                                    <p>
                                        {(Number(
                                            job.waiting_time_ms
                                        ) / 1000).toFixed(1)}s waiting
                                    </p>

                                    {mode === "TCAS" &&
                                        job.is_aged && (

                                        <p className="text-warning mt-1">
                                            Aged
                                        </p>

                                    )}

                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </div>

        </section>
    );
};

export default JobQueue;