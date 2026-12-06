import express from "express";

import {
    createBenchmark,
    getBenchmark,
    getBenchmarks
} from "../controllers/benchmark.controller.js";

import {
    protectRoute
} from "../middleware/auth.middleware.js";

import {
    adminOnly
} from "../middleware/admin.middleware.js";

const router = express.Router();

router.use(protectRoute, adminOnly);

router.post("/", createBenchmark);

router.get("/", getBenchmarks);

router.get("/:id", getBenchmark);

export default router;