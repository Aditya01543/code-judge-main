const GanttChart = ({
    timeline,
    workerCount,
    duration,
    currentTime
}) => {

    const total = Math.max(duration, 1);

    const ticks = Array.from(
        { length: 6 },
        (_, i) => total * i / 5
    );

    return (

        <div className="overflow-x-auto">

            <div className="min-w-125">

                {Array.from(
                    { length: workerCount },
                    (_, index) => index + 1

                ).map(workerId => (

                    <div
                        key={workerId}
                        className="flex items-center gap-3 mb-2"
                    >

                        <span className="w-20 shrink-0 text-xs
                                         text-base-content/60">

                            Worker {workerId}

                        </span>

                        <div className="relative h-11 flex-1
                                        bg-base-200 rounded-sm">

                            {timeline
                                .filter(job =>
                                    job.workerId === workerId
                                )
                                .map(job => (

                                    <div
                                        key={job.id}
                                        title={`Job ${job.id} | ${
                                            job.testcaseCount
                                        } tests | ${
                                            job.duration.toFixed(2)
                                        }s`}
                                        className="absolute top-0 h-full
                                                   rounded-sm overflow-hidden
                                                   text-white flex items-center
                                                   justify-center text-xs"
                                        style={{

                                            left:
                                                `${job.startTime / total * 100}%`,

                                            width:
                                                `${job.duration / total * 100}%`,

                                            backgroundColor: job.color,

                                            opacity:
                                                currentTime < job.startTime
                                                    ? 0.15
                                                    : 1
                                        }}
                                    >

                                        <span className="relative z-10">

                                            J{job.id}

                                        </span>

                                        {currentTime >= job.startTime &&
                                            currentTime < job.endTime && (

                                            <div
                                                className="absolute bottom-0
                                                           left-0 h-1 bg-white"
                                                style={{
                                                    width: `${(
                                                        currentTime -
                                                        job.startTime
                                                    ) / job.duration * 100}%`
                                                }}
                                            />

                                        )}

                                    </div>

                                ))}

                            <div
                                className="absolute top-0 bottom-0
                                           w-px bg-base-content z-20"
                                style={{
                                    left: `${Math.min(
                                        currentTime / total,
                                        1
                                    ) * 100}%`
                                }}
                            />

                        </div>

                    </div>

                ))}

                <div className="flex pl-23 justify-between
                                text-xs text-base-content/50">

                    {ticks.map((tick, index) => (

                        <span key={index}>
                            {tick.toFixed(1)}s
                        </span>

                    ))}

                </div>

            </div>

        </div>
    );
};

export default GanttChart;