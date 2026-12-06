import { create } from "zustand";
import toast from "react-hot-toast";

import { axiosInstance } from "../lib/axios";

let fetching = false;

export const useSchedulerStore = create((set, get) => ({

    config: null,

    pending: [],
    running: [],
    completed: [],
    workers: [],

    timestamp: null,

    isLoading: true,
    isSaving: false,

    error: null,

    getState: async () => {

        if (fetching) return;

        fetching = true;

        try {

            const res = await axiosInstance.get(
                "/scheduler/state"
            );

            set({
                ...res.data,
                error: null
            });

        } catch (error) {

            set({
                error: error.response?.data?.message ||
                    "Unable to retrieve scheduler state"
            });

        } finally {

            fetching = false;

            set({ isLoading: false });
        }
    },

    updateConfig: async (mode, agingThresholdSeconds) => {

        set({ isSaving: true });

        try {

            const res = await axiosInstance.patch(
                "/scheduler",
                {
                    mode,
                    agingThresholdSeconds
                }
            );

            set({ config: res.data });

            toast.success("Scheduler configuration updated");

            await get().getState();

            return true;

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                "Unable to update scheduler"
            );

            return false;

        } finally {

            set({ isSaving: false });
        }
    }
}));