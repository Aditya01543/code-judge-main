import { create } from "zustand";
import toast from "react-hot-toast";

import { axiosInstance } from "../lib/axios";

let requestId = 0;

export const useBenchmarkStore = create((set, get) => ({

    benchmarks: [],
    benchmark: null,

    isStarting: false,
    isLoading: false,

    error: null,

    getBenchmarks: async () => {

        try {

            const res = await axiosInstance.get(
                "/benchmarks"
            );

            set({ benchmarks: res.data });

        } catch (error) {

            toast.error(
                "Unable to retrieve benchmark history"
            );
        }
    },

    getBenchmark: async (id) => {

        const currentRequest = ++requestId;

        try {

            const res = await axiosInstance.get(
                `/benchmarks/${id}`
            );

            if (currentRequest !== requestId) return;

            set({
                benchmark: res.data,
                error: null
            });

        } catch (error) {

            if (currentRequest !== requestId) return;

            set({
                error: error.response?.data?.message ||
                    "Unable to retrieve benchmark"
            });
        }
    },

    startBenchmark: async (data) => {

        if (get().isStarting) return null;

        set({
            isStarting: true,
            error: null
        });

        try {

            const res = await axiosInstance.post(
                "/benchmarks",
                data
            );

            toast.success("Benchmark started");

            await get().getBenchmark(res.data.id);

            await get().getBenchmarks();

            return res.data;

        } catch (error) {

            const message =
                error.response?.data?.message ||
                "Unable to start benchmark";

            set({ error: message });

            toast.error(message);

            return null;

        } finally {

            set({ isStarting: false });
        }
    },

    clearBenchmark: () => {

        requestId++;

        set({
            benchmark: null,
            error: null
        });
    }
}));