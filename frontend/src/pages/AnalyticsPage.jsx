import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, RefreshCw } from "lucide-react";

import { ALGORITHMS } from "../lib/schedulerConfig";

import {

    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer

} from "recharts";

import { useAnalyticsStore }
    from "../managers/analyticsManager";

import { useThemeStore }
    from "../managers/themeManager";

import { formatVerdict }
    from "../components/SubmissionTable";

const METRICS = [

    ["Average waiting", "avg_waiting_time_ms"],

    ["Average turnaround", "avg_turnaround_time_ms"],

    ["Average processing", "avg_processing_time_ms"],

    ["P95 waiting", "p95_waiting_time_ms"],

    ["Maximum waiting", "max_waiting_time_ms"]
];

const AnalyticsPage = () => {

    const {

        overview,
        schedulerMetrics,
        verdicts,
        workers,
        isLoading,
        error,
        getAnalytics

    } = useAnalyticsStore();

    const { theme } = useThemeStore();

    useEffect(() => {

        getAnalytics();

    }, [getAnalytics]);

    const fifo = schedulerMetrics.find(
        metric => metric.scheduler_mode === "FIFO"
    );

    const tcas = schedulerMetrics.find(
        metric => metric.scheduler_mode === "TCAS"
    );

    const seconds = value =>

        value == null
            ? null
            : Number(value) / 1000;

    const chartData = METRICS.map(([label, key]) => {

        const row = {
            metric: label
        };

        for (const algorithm of ALGORITHMS) {

            const metrics = schedulerMetrics.find(
                metric =>
                    metric.scheduler_mode === algorithm.id
            );

            row[algorithm.id] = seconds(metrics?.[key]);
        }

        return row;
    });

    const formatMs = value =>

        value == null
            ? "—"
            : `${Number(value).toFixed(0)} ms`;

    const improvement =

        fifo && tcas &&
        Number(fifo.avg_waiting_time_ms) > 0

            ? (
                Number(fifo.avg_waiting_time_ms) -
                Number(tcas.avg_waiting_time_ms)
            ) / Number(fifo.avg_waiting_time_ms) * 100

            : null;

    const axisColor =
        theme === "dark" ? "#aaaaaa" : "#666666";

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

            <div className="flex items-center justify-between">

                <h1 className="text-2xl font-semibold">
                    Analytics
                </h1>

                <button
                    onClick={getAnalytics}
                    disabled={isLoading}
                    className="btn btn-ghost btn-sm"
                >

                    <RefreshCw size={16} />
                    Refresh

                </button>

            </div>

            {error && (

                <p className="text-sm text-error">{error}</p>

            )}

            {isLoading && !overview ? (

                <div className="text-center py-16">
                    <span className="loading loading-spinner" />
                </div>

            ) : (

                <>

                    <div className="grid grid-cols-2
                                    md:grid-cols-4 gap-3">

                        {[
                            ["Users", overview?.users?.total],
                            ["Problems", overview?.problems?.total],
                            ["Submissions", overview?.submissions?.total],
                            ["Completed jobs", overview?.jobs?.completed]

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
                                    {value ?? "—"}
                                </p>

                            </div>

                        ))}

                    </div>

                    <section className="border border-base-300
                                        rounded-md p-4">

                        <h2 className="font-semibold mb-2">
                            Scheduling performance
                        </h2>

                        <p className="text-xs text-base-content/60 mb-4">

                            FIFO: {fifo?.total_jobs ?? 0} completed jobs
                            {" · "}
                            TCAS: {tcas?.total_jobs ?? 0} completed jobs

                        </p>

                        {schedulerMetrics.length === 0 ? (

                            <p className="text-sm text-base-content/60
                                          py-12 text-center">

                                No execution data available.

                            </p>

                        ) : (

                            <ResponsiveContainer
                                width="100%"
                                height={320}
                            >

                                <BarChart data={chartData}>

                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        strokeOpacity={0.15}
                                        vertical={false}
                                    />

                                    <XAxis
                                        dataKey="metric"
                                        tick={{
                                            fontSize: 11,
                                            fill: axisColor
                                        }}
                                    />

                                    <YAxis
                                        unit="s"
                                        tick={{
                                            fontSize: 11,
                                            fill: axisColor
                                        }}
                                    />

                                    <Tooltip
                                        formatter={value =>
                                            `${Number(value).toFixed(2)}s`
                                        }
                                        contentStyle={{
                                            backgroundColor: theme === "dark"
                                                ? "#262626"
                                                : "#ffffff",
                                            color: theme === "dark"
                                                ? "#ffffff"
                                                : "#171717"
                                        }}
                                    />

                                    <Legend />

                                    {ALGORITHMS.map(algorithm => (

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

                        )}

                        <div className="overflow-x-auto mt-4">

                            <table className="table table-sm">

                                <thead>
                                                
                                    <tr>
                                                
                                        <th>Metric</th>
                                                
                                        {ALGORITHMS.map(algorithm => (
                                        
                                            <th key={algorithm.id}>
                                                {algorithm.label}
                                            </th>
                            
                                        ))}
                            
                                    </tr>
                                    
                                </thead>
                                    
                                <tbody>
                                    
                                    {METRICS.map(([label, key]) => (
                                    
                                        <tr key={key}>
                                        
                                            <td>{label}</td>
                                    
                                            {ALGORITHMS.map(algorithm => {
                                            
                                                const metrics = schedulerMetrics.find(
                                                    metric =>
                                                        metric.scheduler_mode === algorithm.id
                                                );
                                            
                                                return (
                                                
                                                    <td key={algorithm.id}>
                                                    
                                                        {formatMs(metrics?.[key])}
                                                
                                                    </td>
                            
                                                );
                                            })}
                            
                                        </tr>
                            
                                    ))}
                            
                                </tbody>
                                
                            </table>

                        </div>

                        {improvement !== null && (

                            <div className="border-t border-base-300
                                            mt-4 pt-4">

                                <p className="text-sm text-base-content/60">

                                    Observed waiting time reduction

                                </p>

                                <p className={`text-2xl font-semibold ${
                                    improvement >= 0
                                        ? "text-success"
                                        : "text-error"
                                }`}>

                                    {improvement.toFixed(2)}%

                                </p>

                            </div>

                        )}

                        <p className="text-xs text-base-content/50 mt-4">

                            Aggregated historical execution data.
                            Workloads may differ between algorithms.

                        </p>

                    </section>

                                        <section>

                        <h2 className="font-semibold mb-3">
                            Submission verdicts
                        </h2>

                        <div className="border border-base-300
                                        rounded-md p-4 space-y-3">

                            {verdicts.map(verdict => {

                                const total = verdicts.reduce(
                                    (sum, item) =>
                                        sum + Number(item.count),
                                    0
                                );

                                const percentage = total
                                    ? Number(verdict.count) / total * 100
                                    : 0;

                                return (

                                    <div key={verdict.verdict}>

                                        <div className="flex justify-between
                                                        text-sm mb-1">

                                            <span>

                                                {formatVerdict(
                                                    verdict.verdict
                                                )}

                                            </span>

                                            <span>

                                                {verdict.count}
                                                {" ("}
                                                {percentage.toFixed(1)}%)

                                            </span>

                                        </div>

                                        <progress
                                            className={`progress w-full h-2 ${
                                                verdict.verdict === "ACCEPTED"
                                                    ? "progress-success"
                                                    : "progress-neutral"
                                            }`}
                                            value={percentage}
                                            max={100}
                                        />

                                    </div>
                                );
                            })}

                            {!verdicts.length && (

                                <p className="text-sm text-base-content/50">
                                    No completed submissions.
                                </p>

                            )}

                        </div>

                    </section>

                    <section>

                        <h2 className="font-semibold mb-3">
                            Worker performance
                        </h2>

                        <div className="overflow-x-auto border
                                        border-base-300 rounded-md">

                            <table className="table table-zebra">

                                <thead>
                                    <tr>
                                        <th>Worker</th>
                                        <th>Status</th>
                                        <th>Completed</th>
                                        <th>Failed</th>
                                        <th>Average processing</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {workers.map(worker => (

                                        <tr key={worker.id}>

                                            <td title={worker.name}>
                                                #{worker.id}
                                            </td>

                                            <td>{worker.status}</td>

                                            <td>{worker.completed_jobs}</td>

                                            <td>{worker.failed_jobs}</td>

                                            <td>
                                                {formatMs(
                                                    worker.avg_processing_time_ms
                                                )}
                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>

                    </section>

                </>

            )}

        </main>
    );
};

export default AnalyticsPage;