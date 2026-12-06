const COLORS = [
    "#64748b",
    "#2563eb",
    "#0d9488",
    "#ca8a04",
    "#9333ea",
    "#dc2626",
    "#0891b2",
    "#65a30d"
];

export const generateWorkload = (count = 8) => {

    return Array.from({ length: count }, (_, index) => ({

        id: index + 1,

        testcaseCount:
            Math.floor(Math.random() * 20) + 1,

        arrivalTime: 0,

        color: COLORS[index % COLORS.length]
    }));
};


export const DEFAULT_WORKLOAD = [

    { id: 1, testcaseCount: 12, arrivalTime: 0 },
    { id: 2, testcaseCount: 2, arrivalTime: 0 },
    { id: 3, testcaseCount: 8, arrivalTime: 0 },
    { id: 4, testcaseCount: 1, arrivalTime: 0 },
    { id: 5, testcaseCount: 10, arrivalTime: 0 },
    { id: 6, testcaseCount: 3, arrivalTime: 0 },
    { id: 7, testcaseCount: 5, arrivalTime: 0 },
    { id: 8, testcaseCount: 1, arrivalTime: 0 }

].map((job, index) => ({

    ...job,

    color: COLORS[index % COLORS.length]
}));

export const compareJobs = (
    a,
    b,
    mode,
    currentTime,
    agingThreshold
) => {

    const fifoOrder =
        a.arrivalTime - b.arrivalTime ||
        a.id - b.id;

    switch (mode) {

        case "FIFO":

            return fifoOrder;

        case "SJF":

            return a.testcaseCount -
                b.testcaseCount ||
                fifoOrder;

        case "LJF":

            return b.testcaseCount -
                a.testcaseCount ||
                fifoOrder;

        case "TCAS": {

            const aAged =
                currentTime - a.arrivalTime >=
                agingThreshold;

            const bAged =
                currentTime - b.arrivalTime >=
                agingThreshold;

            if (aAged !== bAged) {

                return aAged ? -1 : 1;
            }

            if (aAged && bAged) {

                return fifoOrder;
            }

            return a.testcaseCount -
                b.testcaseCount ||
                fifoOrder;
        }

        default:

            throw new Error(
                "Invalid scheduling algorithm"
            );
    }
};

export const simulateScheduler = ({
    jobs,
    mode,
    workerCount = 2,
    compileTime = 1,
    testTime = 0.6,
    agingThreshold = 30
}) => {

    const pending = jobs.map(job => ({

        ...job,

        duration:
            compileTime +
            job.testcaseCount * testTime
    }));

    const workers = Array.from(
        { length: workerCount },
        (_, index) => ({
            id: index + 1,
            availableAt: 0
        })
    );

    const timeline = [];

    while (pending.length > 0) {

        workers.sort((a, b) =>

            a.availableAt - b.availableAt ||
            a.id - b.id
        );

        const worker = workers[0];

        let currentTime = worker.availableAt;

        let availableJobs = pending.filter(job =>
            job.arrivalTime <= currentTime
        );

        // If no jobs have arrived, advance time.
        if (availableJobs.length === 0) {

            currentTime = Math.min(
                ...pending.map(job => job.arrivalTime)
            );

            availableJobs = pending.filter(job =>
                job.arrivalTime <= currentTime
            );
        }

        availableJobs.sort((a, b) =>

            compareJobs(
                a,
                b,
                mode,
                currentTime,
                agingThreshold
            )
        );

        const job = availableJobs[0];

        const startTime = currentTime;

        const endTime = startTime + job.duration;

        timeline.push({

            ...job,

            workerId: worker.id,

            startTime,
            endTime,

            waitingTime:
                startTime - job.arrivalTime,

            turnaroundTime:
                endTime - job.arrivalTime,

            wasAged:
                mode === "TCAS" &&
                startTime - job.arrivalTime >= agingThreshold
        });

        worker.availableAt = endTime;

        const index = pending.findIndex(
            pendingJob => pendingJob.id === job.id
        );

        pending.splice(index, 1);
    }

    const average = values =>

        values.length === 0
            ? 0
            : values.reduce((sum, value) =>
                sum + value, 0) / values.length;

    const waitingTimes = timeline
        .map(job => job.waitingTime)
        .sort((a, b) => a - b);

    const percentile95 = waitingTimes.length
        ? waitingTimes[
            Math.ceil(waitingTimes.length * 0.95) - 1
        ]
        : 0;

    return {

        mode,

        timeline,

        metrics: {

            averageWaitingTime: average(
                timeline.map(job => job.waitingTime)
            ),

            averageTurnaroundTime: average(
                timeline.map(job => job.turnaroundTime)
            ),

            averageProcessingTime: average(
                timeline.map(job => job.duration)
            ),

            maxWaitingTime: Math.max(
                0,
                ...waitingTimes
            ),

            p95WaitingTime: percentile95,

            makespan: Math.max(
                0,
                ...timeline.map(job => job.endTime)
            )
        }
    };
};

export const generateStarvationWorkload = () => {

    const jobs = [

        {
            id: 1,
            testcaseCount: 40,
            arrivalTime: 0,
            color: "#64748b"
        }
    ];

    for (let i = 0; i < 30; i++) {

        jobs.push({

            id: i + 2,

            testcaseCount: 1,

            arrivalTime: i,

            color: COLORS[(i + 1) % COLORS.length]
        });
    }

    return jobs;
};