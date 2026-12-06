import express from "express";

import {
    getConfig,
    updateConfig,
    getSchedulerState
} from "../controllers/scheduler.controller.js";

import {
    protectRoute
} from "../middleware/auth.middleware.js";

import {
    adminOnly
} from "../middleware/admin.middleware.js";

const router = express.Router();

router.use(protectRoute, adminOnly);

router.get("/", getConfig);
router.patch("/", updateConfig);

router.get("/state", getSchedulerState);

export default router;