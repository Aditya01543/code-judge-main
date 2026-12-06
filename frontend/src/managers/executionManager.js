import { create } from "zustand";
import toast from "react-hot-toast";

import { axiosInstance } from "../lib/axios";

const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

let activeRequest = 0;

export const useExecutionStore = create((set, get) => ({

    job: null,
    jobId: null,
    submissionId: null,

    executionType: null,
    executionError: null,

    isExecuting: false,
    jobStatus: null,

    pollJob: async (jobId, requestId) => {

        const deadline = Date.now() + 15 * 60 * 1000;

        while (requestId === activeRequest) {

            if (Date.now() > deadline) {
                throw new Error("Stopped waiting for the job");
            }

            const res = await axiosInstance.get(
                `/execution/${jobId}`
            );

            if (requestId !== activeRequest) return;

            const job = res.data;

            set({
                job,
                jobStatus: job.status
            });

            if (
                job.status === "COMPLETED" ||
                job.status === "FAILED"
            ) {

                set({
                    isExecuting: false
                });

                return job;
            }

            await sleep(1000);
        }
    },

    runCode: async ({
        sourceCode,
        language = "cpp",
        input = ""
    }) => {

        if (get().isExecuting) return;

        const requestId = ++activeRequest;

        set({
            isExecuting: true,
            executionType: "RUN",
            executionError: null,
            job: null,
            jobId: null,
            submissionId: null,
            jobStatus: "PENDING"
        });

        try {

            const res = await axiosInstance.post(
                "/execution/run",
                {
                    sourceCode,
                    language,
                    input
                }
            );

            if (requestId !== activeRequest) return;

            set({
                jobId: res.data.jobId
            });

            return await get().pollJob(
                res.data.jobId,
                requestId
            );

        } catch (error) {

            if (requestId !== activeRequest) return;

            const message =
                error.response?.data?.message ||
                error.message ||
                "Unable to run code";

            set({
                executionError: message
            });

            toast.error(message);

        } finally {

            if (requestId === activeRequest) {

                set({ isExecuting: false });
            }
        }
    },

    submitCode: async ({
        problemId,
        sourceCode,
        language = "cpp"
    }) => {

        if (get().isExecuting) return;

        const requestId = ++activeRequest;

        set({
            isExecuting: true,
            executionType: "SUBMIT",
            executionError: null,
            job: null,
            jobId: null,
            submissionId: null,
            jobStatus: "PENDING"
        });

        try {

            const res = await axiosInstance.post(
                "/submissions",
                {
                    problemId,
                    sourceCode,
                    language
                }
            );

            if (requestId !== activeRequest) return;

            set({
                jobId: res.data.jobId,
                submissionId: res.data.submissionId
            });

            return await get().pollJob(
                res.data.jobId,
                requestId
            );

        } catch (error) {

            if (requestId !== activeRequest) return;

            const message =
                error.response?.data?.message ||
                error.message ||
                "Unable to submit code";

            set({
                executionError: message
            });

            toast.error(message);

        } finally {

            if (requestId === activeRequest) {

                set({ isExecuting: false });
            }
        }
    },

    resetExecution: () => {

        activeRequest++;

        set({
            job: null,
            jobId: null,
            submissionId: null,
            jobStatus: null,
            executionType: null,
            executionError: null,
            isExecuting: false
        });
    }
}));