import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    CartesianGrid,
    ResponsiveContainer
} from "recharts";

import { useBenchmarkStore }
    from "../managers/benchmarkManager";

import { useThemeStore }
    from "../managers/themeManager";

import { ALGORITHMS } from "../lib/schedulerConfig";


const METRICS = [
    ["Average waiting", "avg_waiting_time_ms"],
    ["Average turnaround", "avg_turnaround_time_ms"],
    ["Average processing", "avg_processing_time_ms"],
    ["Maximum waiting", "max_waiting_time_ms"],
    ["P95 waiting", "p95_waiting_time_ms"],
    ["Makespan", "makespan_ms"]
];

const formatSeconds = value =>
    value == null
        ? "—"
        : `${(Number(value) / 1000).toFixed(2)} s`;


const BenchmarkPage = () => {

    const [jobCount, setJobCount] = useState(12);
    const [aging, setAging] = useState(30);
    const [selectedId, setSelectedId] = useState(null);

    const { theme } = useThemeStore();

    const {
        benchmarks,
        benchmark,
        isStarting,
        error,
        startBenchmark,
        getBenchmark,
        getBenchmarks,
        clearBenchmark
    } = useBenchmarkStore();

    const activeBenchmark = benchmarks.find(
        b => b.status === "RUNNING"
    );

    const isRunning =
        benchmark?.status === "RUNNING";

    const results = benchmark?.results;

    const fifo = results?.fifo;
    const tcas = results?.tcas;

    const availableAlgorithms = ALGORITHMS.filter(
        algorithm =>
            results?.[algorithm.id.toLowerCase()]
    );

    const validResults =
        availableAlgorithms.length === ALGORITHMS.length &&

        availableAlgorithms.every(algorithm => {

            const result =
                results[algorithm.id.toLowerCase()];

            return result.failed_jobs === 0 &&
                result.retried_jobs === 0 &&
                result.workers_used === benchmark.worker_count &&
                result.successful_jobs === benchmark.job_count;
        });

    const chartData = METRICS
        .slice(0, 3)
        .map(([label, key]) => {

            const row = {
                metric: label
            };

            for (const algorithm of availableAlgorithms) {

                const value =
                    results[algorithm.id.toLowerCase()][key];

                row[algorithm.id] = value == null
                    ? null
                    : Number(value) / 1000;
            }

            return row;
        });

            useEffect(() => {

        getBenchmarks();

        return () => clearBenchmark();

    }, [getBenchmarks, clearBenchmark]);

    useEffect(() => {

        if (!selectedId && benchmarks.length) {

            setSelectedId(
                activeBenchmark?.id ??
                benchmarks[0].id
            );
        }

    }, [
        selectedId,
        benchmarks,
        activeBenchmark?.id
    ]);

    useEffect(() => {

        if (!selectedId) return;

        getBenchmark(selectedId);

    }, [selectedId, getBenchmark]);

    useEffect(() => {

        if (!isRunning || !selectedId) return;

        const timer = setInterval(() => {

            getBenchmark(selectedId);

        }, 1000);

        return () => clearInterval(timer);

    }, [
        selectedId,
        isRunning,
        getBenchmark
    ]);

    useEffect(() => {

        if (benchmark?.status === "COMPLETED") {

            getBenchmarks();
        }

    }, [benchmark?.status, getBenchmarks]);

    const handleStart = async e => {

        e.preventDefault();

        const created = await startBenchmark({

            jobCount: Number(jobCount),

            agingThresholdSeconds: Number(aging)
        });

        if (created) {
            setSelectedId(created.id);
        }
    };

    const selectBenchmark = id => {

        clearBenchmark();

        setSelectedId(id);

        getBenchmark(id);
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

            <div>

                <h1 className="text-2xl font-semibold">
                    Benchmarks
                </h1>

                <p className="text-sm text-base-content/60 mt-1">

                    Compare FIFO and TCAS using actual
                    Docker workloads.

                </p>

            </div>

            <form
                onSubmit={handleStart}
                className="border border-base-300 rounded-md
                           p-4 flex flex-wrap items-end gap-4"
            >

                <div>

                    <label className="block text-xs mb-1">
                        Number of jobs
                    </label>

                    <input
                        type="number"
                        min={2}
                        max={30}
                        required
                        value={jobCount}
                        onChange={e =>
                            setJobCount(e.target.value)}
                        className="input input-sm w-36 rounded-md"
                    />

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
                        value={aging}
                        onChange={e =>
                            setAging(e.target.value)}
                        className="input input-sm w-36 rounded-md"
                    />

                </div>

                <button
                    type="submit"
                    disabled={
                        isStarting ||
                        isRunning ||
                        Boolean(activeBenchmark)
                    }
                    className="btn btn-neutral btn-sm rounded-md"
                >

                    {isStarting
                        ? "Starting..."
                        : "Start benchmark"}

                </button>

                <p className="w-full text-xs text-base-content/60">

                    Each algorithm processes the same workload.
                    The existing worker pool is used automatically.

                </p>

            </form>

            {error && (

                <p className="text-sm text-error">
                    {error}
                </p>

            )}

            {benchmark && (

                <section className="border border-base-300
                                    rounded-md p-4 space-y-4">

                    <div className="flex items-center justify-between">

                        <h2 className="font-semibold">
                            Experiment #{benchmark.id}
                        </h2>

                        <span className={`text-sm ${
                            isRunning
                                ? "text-warning"
                                : "text-success"
                        }`}>

                            {benchmark.status}

                        </span>

                    </div>

                    <p className="text-xs text-base-content/60">

                        {benchmark.job_count} jobs per algorithm
                        {" · "}
                        {benchmark.worker_count} initial workers
                        {" · "}
                        Aging: {benchmark.aging_threshold_seconds}s

                    </p>

                    {ALGORITHMS.map(algorithm => {

                        const mode = algorithm.id;

                        const progress = benchmark.progress?.find(
                            p => p.mode === mode
                        );

                        const finished =
                            (progress?.completed ?? 0) +
                            (progress?.failed ?? 0);

                        const total = benchmark.job_count;

                        return (

                            <div key={mode}>

                                <div className="flex justify-between
                                                text-sm mb-2">

                                    <span>{algorithm.label}</span>

                                    <span>
                                        {finished} / {total}
                                    </span>

                                </div>

                                <progress
                                    className={`progress w-full h-2 ${
                                        mode === "FIFO"
                                            ? "progress-neutral"
                                            : "progress-success"
                                    }`}
                                    value={finished}
                                    max={total}
                                />

                                <p className="text-xs
                                              text-base-content/60 mt-1">

                                    {progress?.pending ?? 0} pending
                                    {" · "}
                                    {progress?.running ?? 0} running
                                    {" · "}
                                    {progress?.failed ?? 0} failed

                                </p>

                            </div>

                        );
                    })}

                    {isRunning && (

                        <div className="flex items-center gap-2
                                        text-sm text-base-content/60">

                            <span className="loading loading-spinner
                                             loading-xs" />

                            Executing {benchmark.phase} workload...

                        </div>
                    )}

                </section>

            )}

                        {availableAlgorithms.length > 0 && (

                <section className="border border-base-300
                                    rounded-md p-4 space-y-4">

                    <h2 className="font-semibold">
                        Performance comparison
                    </h2>

                    {!validResults && (

                        <p className="text-sm text-warning">
                        
                            This experiment has incomplete algorithm results,
                            failed jobs, retries or differing worker usage.
                            Interpret the comparison cautiously.

                        </p>

                    )}

                    <ResponsiveContainer
                        width="100%"
                        height={300}
                    >

                        <BarChart data={chartData}>

                            <CartesianGrid
                                strokeDasharray="3 3"
                                strokeOpacity={0.15}
                                vertical={false}
                            />

                            <XAxis
                                dataKey="metric"
                                tick={{ fontSize: 12 }}
                            />

                            <YAxis
                                unit="s"
                                tick={{ fontSize: 12 }}
                            />

                            <Tooltip
                                formatter={value =>
                                    `${Number(value).toFixed(2)}s`}
                                contentStyle={{
                                    backgroundColor:
                                        theme === "dark"
                                            ? "#262626"
                                            : "#ffffff"
                                }}
                            />

                            <Legend />

                            {availableAlgorithms.map(algorithm => (

                                <Bar
                                    key={algorithm.id}
                                    dataKey={algorithm.id}
                                    name={algorithm.label}
                                    fill={algorithm.color}
                                    maxBarSize={40}
                                />

                            ))}

                        </BarChart>

                    </ResponsiveContainer>

                    <div className="overflow-x-auto">

                        <table className="table table-sm">

                            <thead>

                                <tr>

                                    <th>Metric</th>

                                    {availableAlgorithms.map(algorithm => (
                                    
                                        <th key={algorithm.id}>
                                            {algorithm.label}
                                        </th>

                                    ))}

                                </tr>
                                
                            </thead>
                                
                            <tbody>
                                
                                {[
                                    ...METRICS,
                                    ["Throughput", "throughput"],
                                    ["Successful jobs", "successful_jobs"],
                                    ["Failed jobs", "failed_jobs"],
                                    ["Retried jobs", "retried_jobs"],
                                    ["Workers used", "workers_used"]
                                
                                ].map(([label, key]) => (
                                
                                    <tr key={key}>
                                    
                                        <td>{label}</td>
                                
                                        {availableAlgorithms.map(algorithm => {
                                        
                                            const result =
                                                results[algorithm.id.toLowerCase()];
                                        
                                            const value = result[key];
                                        
                                            return (
                                            
                                                <td key={algorithm.id}>
                                                
                                                    {value == null

                                                        ? "—"
                                                    
                                                        : key.endsWith("_ms")
                                                    
                                                            ? formatSeconds(value)
                                                    
                                                            : key === "throughput"
                                                    
                                                                ? `${Number(value)
                                                                    .toFixed(2)} jobs/s`
                                                                
                                                                : value}

                                                </td>

                                            );
                                        })}

                                    </tr>

                                ))}

                            </tbody>
                            
                        </table>
                            
                    </div>

                    {improvement !== null && (

                        <div className="border-t border-base-300 pt-4">

                            <p className="text-sm text-base-content/60">
                                TCAS waiting time reduction compared to FCFS
                            </p>

                            <p className={`text-3xl font-semibold mt-1 ${
                                improvement >= 0
                                    ? "text-success"
                                    : "text-error"
                            }`}>

                                {improvement.toFixed(2)}%

                            </p>

                        </div>

                    )}

                </section>

            )}

                        <section>

                <h2 className="font-semibold mb-3">
                    Benchmark history
                </h2>

                <div className="overflow-x-auto border
                                border-base-300 rounded-md">

                    <table className="table table-zebra">

                        <thead>

                            <tr>
                                <th>ID</th>
                                <th>Jobs</th>
                                <th>Workers</th>
                                <th>Status</th>
                                <th>Created at</th>
                                <th></th>
                            </tr>

                        </thead>

                        <tbody>

                            {benchmarks.map(item => (

                                <tr key={item.id}>

                                    <td>#{item.id}</td>

                                    <td>{item.job_count}</td>

                                    <td>{item.worker_count}</td>

                                    <td className={
                                        item.status === "COMPLETED"
                                            ? "text-success"
                                            : "text-warning"
                                    }>

                                        {item.status}

                                    </td>

                                    <td className="text-xs">

                                        {new Date(
                                            item.created_at
                                        ).toLocaleString()}

                                    </td>

                                    <td>

                                        <button
                                            className="btn btn-ghost btn-xs"
                                            onClick={() =>
                                                selectBenchmark(item.id)}
                                        >

                                            View

                                        </button>

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                    {!benchmarks.length && (

                        <p className="text-center py-8 text-sm
                                      text-base-content/50">

                            No benchmarks executed yet.

                        </p>

                    )}

                </div>

            </section>

        </main>
    );
};

export default BenchmarkPage;