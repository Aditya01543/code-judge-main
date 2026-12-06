import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";

import { connectDB } from "./lib/db.js";
import authRoutes from "./routes/auth.routes.js";
import problemRoutes from "./routes/problem.routes.js";
import executionRoutes from "./routes/execution.routes.js";
import submissionRoutes from "./routes/submission.routes.js";
import schedulerRoutes from "./routes/scheduler.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import {
    startRecoveryService
} from "./services/recovery.service.js";
import benchmarkRoutes from "./routes/benchmark.routes.js";

import {
    startBenchmarkService
} from "./services/benchmark.service.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(cookieParser());

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "Code Judge API is running"
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/problems", problemRoutes);
app.use("/api/execution", executionRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/scheduler", schedulerRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/benchmarks", benchmarkRoutes);

const startServer = async () => {

    try {

        if (!process.env.JWT_SECRET) {
            throw new Error(
                "JWT_SECRET is not configured"
            );
        }

        await connectDB();

        startRecoveryService();
        startBenchmarkService();

        app.listen(PORT, () => {

            console.log(
                `Server running on port ${PORT}`
            );
        });

    } catch (error) {

        console.error(
            "Failed to start server:",
            error
        );

        process.exit(1);
    }
};

startServer();