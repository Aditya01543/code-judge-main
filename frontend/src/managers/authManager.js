import { create } from "zustand";
import toast from "react-hot-toast";

import { axiosInstance } from "../lib/axios";

export const useAuthStore = create((set) => ({

    authUser: null,

    isCheckingAuth: true,
    isLoggingIn: false,
    isSigningUp: false,
    isLoggingOut: false,

    checkAuth: async () => {

        set({ isCheckingAuth: true });

        try {

            const res = await axiosInstance.get(
                "/auth/check"
            );

            set({ authUser: res.data });

        } catch (error) {

            set({ authUser: null });

            if (error.response?.status !== 401) {
                console.error("Check auth:", error);
            }

        } finally {

            set({ isCheckingAuth: false });
        }
    },

    signup: async (data) => {

        set({ isSigningUp: true });

        try {

            const res = await axiosInstance.post(
                "/auth/signup",
                data
            );

            set({ authUser: res.data });

            toast.success("Account created");

            return true;

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                "Unable to create account"
            );

            return false;

        } finally {

            set({ isSigningUp: false });
        }
    },

    login: async (data) => {

        set({ isLoggingIn: true });

        try {

            const res = await axiosInstance.post(
                "/auth/login",
                data
            );

            set({ authUser: res.data });

            toast.success("Logged in");

            return true;

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                "Unable to log in"
            );

            return false;

        } finally {

            set({ isLoggingIn: false });
        }
    },

    logout: async () => {

        set({ isLoggingOut: true });

        try {

            await axiosInstance.post("/auth/logout");

            set({ authUser: null });

            toast.success("Logged out");

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                "Unable to log out"
            );

        } finally {

            set({ isLoggingOut: false });
        }
    }
}));