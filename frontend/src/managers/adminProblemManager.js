import { create } from "zustand";
import toast from "react-hot-toast";

import { axiosInstance } from "../lib/axios";

const getError = error =>
    error.response?.data?.message || "Something went wrong";

export const useAdminProblemStore = create((set, get) => ({

    problems: [],
    selectedProblem: null,

    isLoading: false,
    isSaving: false,
    error: null,

    getProblems: async () => {

        set({ isLoading: true, error: null });

        try {

            const res = await axiosInstance.get(
                "/problems/admin/all"
            );

            set({ problems: res.data });

        } catch (error) {

            set({ error: getError(error) });

        } finally {

            set({ isLoading: false });
        }
    },

    getProblem: async (id) => {

        set({
            isLoading: true,
            selectedProblem: null,
            error: null
        });

        try {

            const res = await axiosInstance.get(
                `/problems/admin/${id}`
            );

            set({ selectedProblem: res.data });

        } catch (error) {

            set({ error: getError(error) });

        } finally {

            set({ isLoading: false });
        }
    },

    createProblem: async (data) => {

        set({ isSaving: true });

        try {

            const res = await axiosInstance.post(
                "/problems",
                data
            );

            toast.success("Problem created");

            return res.data;

        } catch (error) {

            toast.error(getError(error));
            return null;

        } finally {

            set({ isSaving: false });
        }
    },

    updateProblem: async (id, data) => {

        set({ isSaving: true });

        try {

            await axiosInstance.patch(
                `/problems/${id}`,
                data
            );

            toast.success("Problem updated");

            await get().getProblem(id);

            return true;

        } catch (error) {

            toast.error(getError(error));
            return false;

        } finally {

            set({ isSaving: false });
        }
    },

    deleteProblem: async (id) => {

        set({ isSaving: true });

        try {

            await axiosInstance.delete(
                `/problems/${id}`
            );

            toast.success("Problem deleted");

            await get().getProblems();

            return true;

        } catch (error) {

            toast.error(getError(error));
            return false;

        } finally {

            set({ isSaving: false });
        }
    },

    setPublished: async (id, published) => {

        set({ isSaving: true });

        try {

            const action = published
                ? "publish"
                : "unpublish";

            await axiosInstance.patch(
                `/problems/${id}/${action}`
            );

            toast.success(
                published
                    ? "Problem published"
                    : "Problem unpublished"
            );

            await get().getProblem(id);

            return true;

        } catch (error) {

            toast.error(getError(error));
            return false;

        } finally {

            set({ isSaving: false });
        }
    },

    createTestCase: async (problemId, data) => {

        set({ isSaving: true });

        try {

            await axiosInstance.post(
                `/problems/${problemId}/testcases`,
                data
            );

            toast.success("Test case added");

            await get().getProblem(problemId);

            return true;

        } catch (error) {

            toast.error(getError(error));
            return false;

        } finally {

            set({ isSaving: false });
        }
    },

    updateTestCase: async (problemId, testcaseId, data) => {

        set({ isSaving: true });

        try {

            await axiosInstance.patch(
                `/problems/${problemId}/testcases/${testcaseId}`,
                data
            );

            toast.success("Test case updated");

            await get().getProblem(problemId);

            return true;

        } catch (error) {

            toast.error(getError(error));
            return false;

        } finally {

            set({ isSaving: false });
        }
    },

    deleteTestCase: async (problemId, testcaseId) => {

        set({ isSaving: true });

        try {

            await axiosInstance.delete(
                `/problems/${problemId}/testcases/${testcaseId}`
            );

            toast.success("Test case deleted");

            await get().getProblem(problemId);

            return true;

        } catch (error) {

            toast.error(getError(error));
            return false;

        } finally {

            set({ isSaving: false });
        }
    }
}));