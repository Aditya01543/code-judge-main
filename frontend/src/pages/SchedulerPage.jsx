import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { useSchedulerStore }
    from "../managers/schedulerManager";

import JobQueue from "../components/JobQueue";
import WorkerCard from "../components/WorkerCard";

import { ALGORITHMS } from "../lib/schedulerConfig";

const SchedulerPage = () => {

    const {
        config,
        pending,
        running,
        completed,
        workers,
        timestamp,
        isLoading,
        isSaving,
        error,
        getState,
        updateConfig
    } = useSchedulerStore();

    const [mode, setMode] = useState("FIFO");
    const [aging, setAging] = useState(30);

    useEffect(() => {

        getState();

        const timer = setInterval(getState, 1000);

        return () => clearInterval(timer);

    }, [getState]);

    useEffect(() => {

        if (!config) return;

        setMode(config.mode);
        setAging(config.aging_threshold_seconds);

    }, [config?.mode, config?.aging_threshold_seconds]);

    const activeWorkers = workers.filter(worker =>

        worker.status !== "OFFLINE" &&
        Number(worker.heartbeat_age_seconds) < 30
    );

    const handleSave = async e => {

        e.preventDefault();

        await updateConfig(mode, Number(aging));
    };

    return (

        <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">

            <Link
                to="/admin"
                className="flex items-center gap-2 text-sm
                           text-base-content/60"
            >
                <ArrowLeft size={16} />
                Administration
            </Link>

            <div className="flex flex-wrap items-center
                            justify-between gap-3">

                <h1 className="text-2xl font-semibold">
                    Scheduler
                </h1>

                <Link
                    to="/admin/scheduler/lab"
                    className="btn btn-sm rounded-md"
                >
                    Simulation lab
                </Link>

            </div>

            {error && (
                <p className="text-sm text-error">{error}</p>
            )}

            {isLoading ? (

                <div className="text-center py-16">
                    <span className="loading loading-spinner" />
                </div>

            ) : (

                <>

                    <form
                        onSubmit={handleSave}
                        className="border border-base-300 rounded-md
                                   p-4 flex flex-wrap items-end gap-4"
                    >

                        <div>

                            <label className="block text-xs mb-1">
                                Scheduling algorithm
                            </label>

                            <select
                                value={mode}
                                onChange={e => setMode(e.target.value)}
                                className="select select-sm w-52 rounded-md"
                            >
                                {ALGORITHMS.map(algorithm => (

                                    <option
                                        key={algorithm.id}
                                        value={algorithm.id}
                                    >
                                        {algorithm.name}
                                    </option>

                                ))}
                            </select>

                        </div>

                        <div>

                            <label className="block text-xs mb-1">
                                Aging threshold (seconds)
                            </label>

                            <input
                                type="number"
                                min={1}
                                max={3600}
                                required
                                disabled = {mode !== "TCAS"}
                                value={aging}
                                onChange={e => setAging(e.target.value)}
                                className="input input-sm w-36 rounded-md"
                            />

                        </div>

                        <button
                            type="submit"
                            disabled={isSaving}
                            className="btn btn-neutral btn-sm rounded-md"
                        >
                            {isSaving ? "Saving..." : "Apply"}
                        </button>

                    </form>

                    <div className="grid grid-cols-3 gap-4">

                        {[
                            ["Pending (displayed)", pending.length],
                            ["Running", running.length],
                            ["Online workers", activeWorkers.length]

                        ].map(([label, value]) => (

                            <div
                                key={label}
                                className="border border-base-300
                                           rounded-md p-4"
                            >

                                <p className="text-xs text-base-content/60">
                                    {label}
                                </p>

                                <p className="text-2xl font-semibold mt-1">
                                    {value}
                                </p>

                            </div>

                        ))}

                    </div>

                    <JobQueue
                        jobs={pending}
                        mode={config?.mode}
                    />

                    <section>

                        <h2 className="font-medium mb-3">
                            Workers
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2
                                        lg:grid-cols-3 gap-3">

                            {activeWorkers.map(worker => (

                                <WorkerCard
                                    key={worker.id}
                                    worker={worker}
                                    job={running.find(job =>
                                        job.worker_id === worker.id
                                    )}
                                />

                            ))}

                        </div>

                        {activeWorkers.length === 0 && (

                            <p className="text-sm text-base-content/60
                                          py-6">

                                No active workers. Start a worker using
                                npm run worker.

                            </p>

                        )}

                    </section>

                    <section>

                        <h2 className="font-medium mb-3">
                            Recent jobs
                        </h2>

                        <div className="overflow-x-auto border
                                        border-base-300 rounded-md">

                            <table className="table table-zebra">

                                <thead>
                                    <tr>
                                        <th>Job</th>
                                        <th>Type</th>
                                        <th>Tests</th>
                                        <th>Worker</th>
                                        <th>Algorithm</th>
                                        <th>Processing</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {completed.map(job => (

                                        <tr key={job.id}>

                                            <td>#{job.id}</td>
                                            <td>{job.job_type}</td>
                                            <td>{job.testcase_count}</td>
                                            <td>{job.worker_id ?? "—"}</td>
                                            <td>{job.scheduler_mode}</td>

                                            <td>
                                                {job.actual_time_ms == null
                                                    ? "—"
                                                    : `${Number(
                                                        job.actual_time_ms
                                                    ).toFixed(0)} ms`}
                                            </td>

                                            <td className={
                                                job.status === "COMPLETED"
                                                    ? "text-success"
                                                    : "text-error"
                                            }>
                                                {job.status}
                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>

                    </section>

                    <p className="text-xs text-base-content/50">

                        Last updated:{" "}

                        {timestamp
                            ? new Date(timestamp).toLocaleTimeString()
                            : "—"}

                    </p>

                </>
            )}

        </main>
    );
};

export default SchedulerPage;