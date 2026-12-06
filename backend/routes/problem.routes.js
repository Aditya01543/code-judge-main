import express from "express";

import {
    createProblem,
    getProblems,
    getProblem,
    getAdminProblems,
    getAdminProblem,
    updateProblem,
    deleteProblem,
    publishProblem,
    unpublishProblem
} from "../controllers/problem.controller.js";

import {
    createTestCase,
    getTestCases,
    updateTestCase,
    deleteTestCase
} from "../controllers/testcase.controller.js";

import {
    protectRoute
} from "../middleware/auth.middleware.js";

import {
    adminOnly
} from "../middleware/admin.middleware.js";

const router = express.Router();

const admin = [protectRoute, adminOnly];

// Public routes
router.get("/", getProblems);

// Admin problem routes
router.get("/admin/all", ...admin, getAdminProblems);
router.get("/admin/:id", ...admin, getAdminProblem);

router.post("/", ...admin, createProblem);
router.patch("/:id", ...admin, updateProblem);
router.delete("/:id", ...admin, deleteProblem);

router.patch("/:id/publish", ...admin, publishProblem);
router.patch("/:id/unpublish", ...admin, unpublishProblem);

// Admin test case routes
router.post("/:id/testcases", ...admin, createTestCase);
router.get("/:id/testcases", ...admin, getTestCases);

router.patch(
    "/:id/testcases/:testcaseId",
    ...admin,
    updateTestCase
);

router.delete(
    "/:id/testcases/:testcaseId",
    ...admin,
    deleteTestCase
);

// Public individual problem route
router.get("/:slug", getProblem);

export default router;