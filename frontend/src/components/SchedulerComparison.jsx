import GanttChart from "./GanttChart";
import { compareJobs } from "../lib/schedulerSimulation";
import { ALGORITHMS } from "../lib/schedulerConfig";

const SchedulerComparison = ({
    simulation,
    workerCount,
    duration,
    currentTime,
    agingThreshold
}) => {

    const { mode, timeline, metrics } = simulation;

    const pending = timeline

        .filter(job =>
            job.arrivalTime <= currentTime &&
            job.startTime > currentTime
        )

        .sort((a, b) => compareJobs(
            a,
            b,
            mode,
            currentTime,
            agingThreshold
        ));

    const running = timeline.filter(job =>

        job.startTime <= currentTime &&
        job.endTime > currentTime
    );

    const completed = timeline.filter(job =>

        job.endTime <= currentTime
    );

    const incoming = timeline.filter(job =>

        job.arrivalTime > currentTime
    );

    return (

        <section className="border border-base-300
                            rounded-md p-4 space-y-4">

            <h2 className="font-semibold">

                {ALGORITHMS.find(a => a.id === mode)?.name}
                
            </h2>

            <div>

                <p className="text-xs text-base-content/60 mb-2">

                    Pending queue ({pending.length})

                </p>

                <div className="flex flex-wrap gap-2 min-h-14">

                    {pending.map(job => (

                        <div
                            key={job.id}
                            className="border border-base-300
                                       rounded-sm p-2 min-w-16
                                       text-center"
                            style={{
                                borderTop: `3px solid ${job.color}`
                            }}
                        >

                            <p className="text-sm font-medium">
                                J{job.id}
                            </p>

                            <p className="text-xs text-base-content/60">
                                {job.testcaseCount} tests
                            </p>

                            {mode === "TCAS" &&
                                currentTime - job.arrivalTime >=
                                agingThreshold && (

                                <p className="text-xs text-warning">
                                    Aged
                                </p>

                            )}

                        </div>

                    ))}

                    {!pending.length && (

                        <p className="text-sm text-base-content/50">
                            Queue empty
                        </p>

                    )}

                </div>

            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">

                {Array.from(
                    { length: workerCount },
                    (_, i) => i + 1

                ).map(workerId => {

                    const job = running.find(
                        j => j.workerId === workerId
                    );

                    return (

                        <div
                            key={workerId}
                            className="border border-base-300
                                       rounded-sm p-3"
                        >

                            <p className="text-xs text-base-content/60">
                                Worker {workerId}
                            </p>

                            <p className="font-medium text-sm mt-2">

                                {job
                                    ? `Job ${job.id}`
                                    : "Idle"}

                            </p>

                            <progress
                                className="progress w-full h-1 mt-2"
                                value={job
                                    ? currentTime - job.startTime
                                    : 0}
                                max={job?.duration ?? 1}
                            />

                        </div>
                    );
                })}

            </div>

            <GanttChart
                timeline={timeline}
                workerCount={workerCount}
                duration={duration}
                currentTime={currentTime}
            />

            <div className="flex flex-wrap gap-4 text-xs
                            text-base-content/60">

                <span>Incoming: {incoming.length}</span>
                <span>Running: {running.length}</span>
                <span>
                    Completed: {completed.length}/{timeline.length}
                </span>

            </div>

            <div className="grid grid-cols-2 gap-4
                            border-t border-base-300 pt-4">

                <div>

                    <p className="text-xs text-base-content/60">
                        Final average waiting
                    </p>

                    <p className="text-xl font-semibold">
                        {metrics.averageWaitingTime.toFixed(2)}s
                    </p>

                </div>

                <div>

                    <p className="text-xs text-base-content/60">
                        Final average turnaround
                    </p>

                    <p className="text-xl font-semibold">
                        {metrics.averageTurnaroundTime.toFixed(2)}s
                    </p>

                </div>

            </div>

        </section>
    );
};

export default SchedulerComparison;