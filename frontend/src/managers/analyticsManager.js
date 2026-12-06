import { create } from "zustand";
import { axiosInstance } from "../lib/axios";

export const useAnalyticsStore = create((set) => ({

    overview: null,
    schedulerMetrics: [],
    verdicts: [],
    workers: [],

    isLoading: false,
    error: null,

    getAnalytics: async () => {

        set({
            isLoading: true,
            error: null
        });

        try {

            const [
                overview,
                scheduler,
                verdicts,
                workers

            ] = await Promise.all([

                axiosInstance.get("/analytics/overview"),

                axiosInstance.get("/analytics/scheduler"),

                axiosInstance.get("/analytics/verdicts"),

                axiosInstance.get("/analytics/workers")

            ]);

            set({

                overview: overview.data,

                schedulerMetrics: scheduler.data,

                verdicts: verdicts.data,

                workers: workers.data
            });

        } catch (error) {

            set({

                error: error.response?.data?.message ||
                    "Unable to retrieve analytics"

            });

        } finally {

            set({ isLoading: false });
        }
    }
}));