import { create } from "zustand";
import toast from "react-hot-toast";

import { axiosInstance } from "../lib/axios";

let listRequestId = 0;
let problemRequestId = 0;

export const useProblemStore = create((set) => ({

    problems: [],
    selectedProblem: null,

    pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0
    },

    isLoadingProblems: false,
    isLoadingProblem: false,

    problemsError: null,
    problemError: null,

    getProblems: async ({
        page = 1,
        limit = 20,
        search = "",
        difficulty = "",
        tag = ""
    } = {}) => {

        const requestId = ++listRequestId;

        set({
            isLoadingProblems: true,
            problemsError: null
        });

        try {

            const res = await axiosInstance.get("/problems", {
                params: {
                    page,
                    limit,
                    search: search || undefined,
                    difficulty: difficulty || undefined,
                    tag: tag || undefined
                }
            });

            if (requestId !== listRequestId) return;

            set({
                problems: res.data.problems,
                pagination: res.data.pagination
            });

        } catch (error) {

            if (requestId !== listRequestId) return;

            const message =
                error.response?.data?.message ||
                "Unable to load problems";

            set({ problemsError: message });
            toast.error(message);

        } finally {

            if (requestId === listRequestId) {
                set({ isLoadingProblems: false });
            }
        }
    },

    getProblem: async (slug) => {

        const requestId = ++problemRequestId;

        set({
            selectedProblem: null,
            isLoadingProblem: true,
            problemError: null
        });

        try {

            const res = await axiosInstance.get(
                `/problems/${encodeURIComponent(slug)}`
            );

            if (requestId !== problemRequestId) return;

            set({
                selectedProblem: res.data
            });

        } catch (error) {

            if (requestId !== problemRequestId) return;

            set({
                problemError:
                    error.response?.data?.message ||
                    "Unable to load problem"
            });

        } finally {

            if (requestId === problemRequestId) {
                set({ isLoadingProblem: false });
            }
        }
    },

    clearProblem: () => {

        problemRequestId++;

        set({
            selectedProblem: null,
            problemError: null,
            isLoadingProblem: false
        });
    }
}));