import {
    useEffect,
    useMemo,
    useState
} from "react";

import { Link } from "react-router-dom";

import {
    ArrowLeft,
    Play,
    Pause,
    RotateCcw,
    Shuffle
} from "lucide-react";

import {

    DEFAULT_WORKLOAD,
    generateWorkload,
    simulateScheduler

} from "../lib/schedulerSimulation";

import SchedulerComparison
    from "../components/SchedulerComparison";

import { ALGORITHMS } from "../lib/schedulerConfig";

import {
    generateStarvationWorkload
} from "../lib/schedulerSimulation";


const SchedulerLabPage = () => {

    const [jobs, setJobs] = useState(DEFAULT_WORKLOAD);

    const [jobCount, setJobCount] = useState(8);
    const [workerCount, setWorkerCount] = useState(2);

    const [compileTime, setCompileTime] = useState(1);
    const [testTime, setTestTime] = useState(0.6);

    const [agingThreshold, setAgingThreshold] =
        useState(30);

    const [currentTime, setCurrentTime] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [speed, setSpeed] = useState(2);

    const simulations = useMemo(() => {

        const options = {
            jobs,
            workerCount,
            compileTime,
            testTime,
            agingThreshold
        };

        return ALGORITHMS.map(algorithm => ({

            ...simulateScheduler({
                ...options,
                mode: algorithm.id
            }),

            label: algorithm.label,
            color: algorithm.color
        }));

    }, [
        jobs,
        workerCount,
        compileTime,
        testTime,
        agingThreshold
    ]);

    const fifo = simulations.find(
        simulation => simulation.mode === "FIFO"
    );

    const tcas = simulations.find(
        simulation => simulation.mode === "TCAS"
    );

    const duration = Math.max(
        ...simulations.map(
            simulation => simulation.metrics.makespan
        )
    );

        const reset = () => {

        setPlaying(false);
        setCurrentTime(0);
    };

    useEffect(() => {

        if (!playing) return;

        const timer = setInterval(() => {

            setCurrentTime(previous =>

                Math.min(
                    previous + 0.05 * speed,
                    duration
                )
            );

        }, 50);

        return () => clearInterval(timer);

    }, [playing, speed, duration]);

    useEffect(() => {

        if (currentTime >= duration) {
            setPlaying(false);
        }

    }, [currentTime, duration]);

    const handlePlay = () => {

        if (currentTime >= duration) {
            setCurrentTime(0);
        }

        setPlaying(previous => !previous);
    };

    const updateJob = (id, key, value) => {

        reset();

        setJobs(previous =>

            previous.map(job =>
                job.id === id
                    ? { ...job, [key]: value }
                    : job
            )
        );
    };

    const randomize = () => {

        reset();

        setJobs(generateWorkload(jobCount));
    };

    const staggerArrivals = () => {

        reset();

        setJobs(previous =>

            previous.map((job, index) => ({

                ...job,

                arrivalTime: index * 0.5
            }))
        );
    };

    const improvement = fifo.metrics.averageWaitingTime > 0

        ? (
            fifo.metrics.averageWaitingTime -
            tcas.metrics.averageWaitingTime
        ) / fifo.metrics.averageWaitingTime * 100

        : 0;

        return (

        <main className="max-w-7xl mx-auto px-4 py-8 space-y-6">

            <Link
                to="/admin/scheduler"
                className="flex items-center gap-2 text-sm
                           text-base-content/60"
            >

                <ArrowLeft size={16} />
                Scheduler

            </Link>

            <div>

                <h1 className="text-2xl font-semibold">
                    Scheduler simulation lab
                </h1>

                <p className="text-sm text-base-content/60 mt-1">
                    Compare FIFO and TCAS using the same workload.
                </p>

            </div>

            <section className="border border-base-300
                                rounded-md p-4 space-y-4">

                <div className="grid grid-cols-2
                                md:grid-cols-5 gap-4">

                    {[
                        [
                            "Jobs",
                            jobCount,
                            setJobCount,
                            1, 50, 1
                        ],
                        [
                            "Workers",
                            workerCount,
                            setWorkerCount,
                            1, 4, 1
                        ],
                        [
                            "Compilation (s)",
                            compileTime,
                            setCompileTime,
                            0.1, 10, 0.1
                        ],
                        [
                            "Time per test (s)",
                            testTime,
                            setTestTime,
                            0.1, 10, 0.1
                        ],
                        [
                            "Aging (s)",
                            agingThreshold,
                            setAgingThreshold,
                            1, 3600, 1
                        ]

                    ].map(([label, value, setter, min, max, step]) => (

                        <div key={label}>

                            <label className="block text-xs mb-1">
                                {label}
                            </label>

                            <input
                                type="number"
                                value={value}
                                min={min}
                                max={max}
                                step={step}
                                className="input input-sm w-full
                                           rounded-md"
                                onChange={e => {

                                    const number = Number(e.target.value);

                                    if (!Number.isFinite(number)) return;

                                    reset();

                                    const clamped = Math.max(
                                        min,
                                        Math.min(max, number)
                                    );

                                    setter(
                                        step === 1
                                            ? Math.round(clamped)
                                            : clamped
                                    );
                                }}
                            />

                        </div>

                    ))}

                </div>

                <div className="flex flex-wrap gap-2">

                    <button
                        onClick={randomize}
                        className="btn btn-sm rounded-md"
                    >

                        <Shuffle size={15} />
                        Generate workload

                    </button>

                    <button
                        className="btn btn-sm rounded-md"
                        onClick={() => {
                        
                            reset();
                        
                            const workload =
                                generateStarvationWorkload();
                        
                            setJobs(workload);
                            setJobCount(workload.length);
                        
                            setWorkerCount(1);
                            setCompileTime(1);
                            setTestTime(0.6);
                            setAgingThreshold(10);
                        }}
                    >
                        Starvation demo
                    </button>

                    <button
                        onClick={staggerArrivals}
                        className="btn btn-sm rounded-md"
                    >
                        Stagger arrivals
                    </button>

                    <button
                        onClick={() => {

                            reset();
                            setJobs(DEFAULT_WORKLOAD);
                            setJobCount(DEFAULT_WORKLOAD.length);

                        }}
                        className="btn btn-ghost btn-sm"
                    >
                        Default workload
                    </button>

                </div>

                <div className="overflow-x-auto">

                    <table className="table table-sm">

                        <thead>
                            <tr>
                                <th>Job</th>
                                <th>Test cases</th>
                                <th>Arrival time (s)</th>
                                <th>Estimated duration</th>
                            </tr>
                        </thead>

                        <tbody>

                            {jobs.map(job => (

                                <tr key={job.id}>

                                    <td>

                                        <div className="flex items-center gap-2">

                                            <span
                                                className="w-3 h-3 rounded-sm"
                                                style={{
                                                    backgroundColor: job.color
                                                }}
                                            />

                                            J{job.id}

                                        </div>

                                    </td>

                                    <td>

                                        <input
                                            type="number"
                                            min={1}
                                            max={50}
                                            value={job.testcaseCount}
                                            className="input input-xs w-20"
                                            onChange={e => updateJob(
                                                job.id,
                                                "testcaseCount",
                                                Math.max(
                                                    1,
                                                    Math.min(
                                                        50,
                                                        Math.floor(
                                                            Number(e.target.value)
                                                        ) || 1
                                                    )
                                                )
                                            )}
                                        />

                                    </td>

                                    <td>

                                        <input
                                            type="number"
                                            min={0}
                                            max={3600}
                                            step={0.5}
                                            value={job.arrivalTime}
                                            className="input input-xs w-24"
                                            onChange={e => updateJob(
                                                job.id,
                                                "arrivalTime",
                                                Math.max(
                                                    0,
                                                    Math.min(
                                                        3600,
                                                        Number(e.target.value) || 0
                                                    )
                                                )
                                            )}
                                        />

                                    </td>

                                    <td>

                                        {(compileTime +
                                            job.testcaseCount * testTime
                                        ).toFixed(2)}s

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            </section>

                        <section className="border border-base-300
                                rounded-md p-4 space-y-3">

                <div className="flex flex-wrap items-center gap-2">

                    <button
                        onClick={handlePlay}
                        className="btn btn-neutral btn-sm"
                    >

                        {playing
                            ? <Pause size={16} />
                            : <Play size={16} />}

                        {playing ? "Pause" : "Play"}

                    </button>

                    <button
                        onClick={reset}
                        className="btn btn-sm"
                    >
                        <RotateCcw size={15} />
                        Reset
                    </button>

                    <button
                        onClick={() => {

                            setPlaying(false);

                            setCurrentTime(
                                t => Math.min(t + 1, duration)
                            );

                        }}
                        className="btn btn-sm"
                    >
                        +1s
                    </button>

                    <select
                        value={speed}
                        onChange={e => setSpeed(Number(e.target.value))}
                        className="select select-sm w-24"
                    >

                        {[0.5, 1, 2, 5, 10].map(value => (

                            <option key={value} value={value}>
                                {value}x
                            </option>

                        ))}

                    </select>

                    <span className="ml-auto font-mono text-sm">

                        {currentTime.toFixed(1)}s
                        {" / "}
                        {duration.toFixed(1)}s

                    </span>

                </div>

                <input
                    type="range"
                    min={0}
                    max={duration}
                    step={0.05}
                    value={currentTime}
                    onChange={e => {

                        setPlaying(false);
                        setCurrentTime(Number(e.target.value));

                    }}
                    className="range range-xs w-full"
                />

            </section>

            <div className="grid grid-cols-1
                xl:grid-cols-2 gap-4">

                {simulations.map(simulation => (
                
                    <SchedulerComparison
                        key={simulation.mode}
                        simulation={simulation}
                        workerCount={workerCount}
                        duration={duration}
                        currentTime={currentTime}
                        agingThreshold={agingThreshold}
                    />
                
                ))}

            </div>

            <section className="border border-base-300
                                rounded-md p-4">

                <h2 className="font-semibold mb-4">
                    Performance comparison
                </h2>

                <div className="overflow-x-auto">

                    <table className="table">

                        <thead>

                            <tr>

                                <th>Metric</th>

                                {simulations.map(simulation => (
                                
                                    <th key={simulation.mode}>
                                        {simulation.label}
                                    </th>

                                ))}

                            </tr>
                            
                        </thead>
                            
                        <tbody>
                            
                            {[
                                ["Average waiting", "averageWaitingTime"],
                                ["Average turnaround", "averageTurnaroundTime"],
                                ["Average processing", "averageProcessingTime"],
                                ["Maximum waiting", "maxWaitingTime"],
                                ["P95 waiting", "p95WaitingTime"],
                                ["Makespan", "makespan"]
                            
                            ].map(([label, key]) => {
                            
                                const minimum = Math.min(
                                    ...simulations.map(
                                        s => s.metrics[key]
                                    )
                                );
                            
                                return (
                                
                                    <tr key={key}>
                                    
                                        <td>{label}</td>
                                
                                        {simulations.map(simulation => (
                                        
                                            <td
                                                key={simulation.mode}
                                                className={
                                                    Math.abs(
                                                        simulation.metrics[key] -
                                                        minimum
                                                    ) < 0.000001
                                                
                                                        ? "text-success font-medium"
                                                        : ""
                                                }
                                            >
                                            
                                                {simulation.metrics[key].toFixed(2)}s
                                            
                                            </td>

                                        ))}

                                    </tr>

                                );
                            })}

                        </tbody>
                        
                    </table>
                        
                </div>

                <div className="border-t border-base-300 mt-4 pt-4">

                    <p className="text-sm text-base-content/60">
                        Average waiting time reduction
                    </p>

                    <p className={`text-3xl font-semibold mt-1 ${
                        improvement >= 0
                            ? "text-success"
                            : "text-error"
                    }`}>

                        {improvement.toFixed(1)}%

                    </p>

                </div>

            </section>

            <p className="text-xs text-base-content/60">

                Simulation only. Job durations are calculated using
                compilation overhead and test case count.
                Actual execution durations may differ.

            </p>

        </main>
    );
};

export default SchedulerLabPage;