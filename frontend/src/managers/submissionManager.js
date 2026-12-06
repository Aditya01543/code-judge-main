import { create } from "zustand";
import { axiosInstance } from "../lib/axios";

export const useSubmissionStore = create((set) => ({

    submissions: [],
    selectedSubmission: null,

    isLoadingSubmissions: false,
    isLoadingSubmission: false,

    error: null,

    getSubmissions: async (page = 1, limit = 20) => {

        set({
            isLoadingSubmissions: true,
            error: null
        });

        try {

            const res = await axiosInstance.get(
                "/submissions",
                {
                    params: { page, limit }
                }
            );

            set({
                submissions: res.data
            });

        } catch (error) {

            set({
                error: error.response?.data?.message ||
                    "Unable to retrieve submissions"
            });

        } finally {

            set({ isLoadingSubmissions: false });
        }
    },

    getSubmission: async (id) => {

        set({
            isLoadingSubmission: true,
            selectedSubmission: null,
            error: null
        });

        try {

            const res = await axiosInstance.get(
                `/submissions/${id}`
            );

            set({
                selectedSubmission: res.data
            });

        } catch (error) {

            set({
                error: error.response?.data?.message ||
                    "Unable to retrieve submission"
            });

        } finally {

            set({ isLoadingSubmission: false });
        }
    }
}));