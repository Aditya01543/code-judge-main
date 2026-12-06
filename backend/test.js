import pool from "./lib/db.js";
import Problem from "./models/problem.model.js";
import TestCase from "./models/testcase.model.js";
import Scheduler from "./models/scheduler.model.js";

const test = async () => {
    try {
        const problems = await Problem.findAll();
        console.log("Problems:", problems);

        const problem = await Problem.findBySlug(
            "sum-of-two-numbers"
        );

        const samples = await TestCase.findSamples(problem.id);
        console.log("Sample test cases:", samples);

        const mode = await Scheduler.getMode();
        console.log("Scheduler mode:", mode);

    } catch (error) {
        console.error(error);
    } finally {
        await pool.end();
    }
};

test();