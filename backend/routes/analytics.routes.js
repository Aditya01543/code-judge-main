import express from "express";

import {
    getSchedulerAnalytics,
    getOverview,
    getVerdictDistribution,
    getWorkerAnalytics
} from "../controllers/analytics.controller.js";

import {
    protectRoute
} from "../middleware/auth.middleware.js";

import {
    adminOnly
} from "../middleware/admin.middleware.js";

const router = express.Router();

router.use(protectRoute, adminOnly);

router.get("/overview", getOverview);

router.get("/scheduler", getSchedulerAnalytics);

router.get("/verdicts", getVerdictDistribution);

router.get("/workers", getWorkerAnalytics);

export default router;