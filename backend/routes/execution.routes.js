import express from "express";

import {
    run,
    getExecution
} from "../controllers/execution.controller.js";

import {
    protectRoute
} from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/run", protectRoute, run);
router.get("/:id", protectRoute, getExecution);

export default router;