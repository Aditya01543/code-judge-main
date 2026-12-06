import { Cpu } from "lucide-react";

const WorkerCard = ({ worker, job }) => {

    const offline =
        worker.status === "OFFLINE" ||
        Number(worker.heartbeat_age_seconds) >= 30;

    const status = offline
        ? "OFFLINE"
        : job
            ? "BUSY"
            : worker.status;

    const statusColor = {

        IDLE: "text-success",
        BUSY: "text-warning",
        OFFLINE: "text-base-content/40"

    }[status];

    return (

        <div className="border border-base-300
                        rounded-md p-4 min-w-0">

            <div className="flex items-center gap-2 mb-3">

                <Cpu size={18} />

                <span className="font-medium text-sm">
                    Worker #{worker.id}
                </span>

                <span className={`ml-auto text-xs ${statusColor}`}>

                    {status}

                </span>

            </div>

            <p
                className="text-xs text-base-content/50 truncate"
                title={worker.name}
            >

                {worker.name}

            </p>

            <div className="mt-4 min-h-24 bg-base-200
                            rounded-md p-3">

                {job && !offline ? (

                    <div className="space-y-2">

                        <p className="text-sm font-medium">
                            Job #{job.id}
                        </p>

                        <p className="text-xs text-base-content/60">

                            {job.job_type} · {job.testcase_count} tests

                        </p>

                        <div className="flex items-center gap-2
                                        text-xs">

                            <span className="loading loading-spinner
                                             loading-xs" />

                            Executing for{" "}

                            {(Number(job.elapsed_time_ms)
                                / 1000).toFixed(1)}s

                        </div>

                    </div>

                ) : (

                    <p className="text-sm text-base-content/50
                                  py-5 text-center">

                        {offline
                            ? "Worker unavailable"
                            : status === "BUSY"
                                ? "Busy"
                                : "Waiting for job"}

                    </p>

                )}

            </div>

        </div>
    );
};

export default WorkerCard;