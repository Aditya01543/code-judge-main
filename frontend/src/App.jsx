import { useEffect } from "react";

import {
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import { Toaster } from "react-hot-toast";

import { useAuthStore } from "./managers/authManager";
import { useThemeStore } from "./managers/themeManager";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";

import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import ProblemsPage from "./pages/ProblemsPage";
import SubmissionsPage from "./pages/SubmissionsPage";
import AdminPage from "./pages/AdminPage";
import ProblemPage from "./pages/ProblemPage";

import SubmissionPage from "./pages/SubmissionPage";
import ManageProblemsPage from "./pages/ManageProblemsPage";
import EditProblemPage from "./pages/EditProblemPage";

import SchedulerPage from "./pages/SchedulerPage";
import SchedulerLabPage from "./pages/SchedulerLabPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import BenchmarkPage from "./pages/BenchmarkPage";

const App = () => {

    const {
        authUser,
        checkAuth,
        isCheckingAuth
    } = useAuthStore();

    const { theme } = useThemeStore();

    useEffect(() => {

        checkAuth();

    }, [checkAuth]);

    useEffect(() => {

        document.documentElement.setAttribute(
            "data-theme",
            theme
        );

    }, [theme]);

    if (isCheckingAuth) {

        return (

            <div className="min-h-screen flex
                            items-center justify-center">

                <span className="loading loading-spinner
                                 loading-md" />

            </div>
        );
    }

    return (

        <div className="min-h-screen bg-base-100">

            <Navbar />

            <Routes>

                <Route
                    path="/"
                    element={
                        <Navigate to="/problems" replace />
                    }
                />

                <Route
                    path="/login"
                    element={<LoginPage />}
                />

                <Route
                    path="/signup"
                    element={
                        authUser
                            ? <Navigate to="/problems" replace />
                            : <SignupPage />
                    }
                />

                <Route
                    path="/problems"
                    element={<ProblemsPage />}
                />

                <Route element={<ProtectedRoute />}>

                    <Route
                        path="/submissions"
                        element={<SubmissionsPage />}
                    />

                    <Route
                        path="/submissions/:id"
                        element={<SubmissionPage />}
                    />

                </Route>

                <Route element={<AdminRoute />}>

                    <Route
                        path="/admin"
                        element={<AdminPage />}
                    />

                    <Route
                        path="/admin/benchmarks"
                        element={<BenchmarkPage />}
                    />
                
                    <Route
                        path="/admin/problems"
                        element={<ManageProblemsPage />}
                    />
                
                    <Route
                        path="/admin/problems/new"
                        element={<EditProblemPage key="create" />}
                    />
                
                    <Route
                        path="/admin/problems/:id"
                        element={<EditProblemPage key="edit" />}
                    />
                
                    <Route
                        path="/admin/scheduler"
                        element={<SchedulerPage />}
                    />
                                    
                    <Route
                        path="/admin/scheduler/lab"
                        element={<SchedulerLabPage />}
                    />
                                    
                    <Route
                        path="/admin/analytics"
                        element={<AnalyticsPage />}
                    />
                
                    <Route
                        path="/admin/analytics"
                        element={<main className="p-8">Analytics — coming next</main>}
                    />
                
                </Route>

                <Route
                    path="*"
                    element={
                        <Navigate to="/problems" replace />
                    }
                />

                <Route
                    path="/problems"
                    element={<ProblemsPage />}
                />

                <Route
                    path="/problems/:slug"
                    element={<ProblemPage />}
                />

            </Routes>

            <Toaster
                position="bottom-right"
                toastOptions={{
                    duration: 3000,
                    style: {
                        fontSize: "14px",
                        borderRadius: "6px",
                        background: theme === "dark"
                            ? "#262626"
                            : "#ffffff",
                        color: theme === "dark"
                            ? "#ffffff"
                            : "#171717"
                    }
                }}
            />

        </div>
    );
};

export default App;