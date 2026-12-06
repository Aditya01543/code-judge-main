export const ALGORITHMS = [
    {
        id: "FIFO",
        label: "FCFS",
        name: "First Come First Served",
        color: "#64748b"
    },
    {
        id: "SJF",
        label: "SJF",
        name: "Shortest Job First",
        color: "#2563eb"
    },
    {
        id: "LJF",
        label: "LJF",
        name: "Longest Job First",
        color: "#d97706"
    },
    {
        id: "TCAS",
        label: "TCAS",
        name: "Test Case-Aware Scheduling",
        color: "#0d9488"
    }
];

export const getAlgorithmLabel = mode =>
    ALGORITHMS.find(a => a.id === mode)?.label ?? mode;