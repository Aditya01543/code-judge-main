import express from "express";

import {
    submit,
    getSubmissions,
    getSubmission
} from "../controllers/submission.controller.js";

import {
    protectRoute
} from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", protectRoute, submit);
router.get("/", protectRoute, getSubmissions);
router.get("/:id", protectRoute, getSubmission);

export default router;