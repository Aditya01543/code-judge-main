import { create } from "zustand";

export const useThemeStore = create((set) => ({

    theme: localStorage.getItem("theme") === "dark"
        ? "dark"
        : "light",

    setTheme: (theme) => {

        localStorage.setItem("theme", theme);

        set({ theme });
    },

    toggleTheme: () => {

        set((state) => {

            const theme = state.theme === "light"
                ? "dark"
                : "light";

            localStorage.setItem("theme", theme);

            return { theme };
        });
    }
}));