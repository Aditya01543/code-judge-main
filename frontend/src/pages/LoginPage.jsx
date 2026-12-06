import { useState } from "react";

import {
    Link,
    useNavigate,
    useLocation
} from "react-router-dom";

import { useAuthStore } from "../managers/authManager";

const LoginPage = () => {

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const {
        login,
        isLoggingIn
    } = useAuthStore();

    const navigate = useNavigate();
    const location = useLocation();

    const handleChange = (e) => {

        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        const success = await login(formData);

        if (success) {

            navigate(
                location.state?.from || "/problems",
                { replace: true }
            );
        }
    };

    return (

        <main className="max-w-sm mx-auto px-4 pt-20">

            <h1 className="text-2xl font-semibold mb-2">
                Log in
            </h1>

            <p className="text-sm text-base-content/60 mb-6">
                Sign in to your CodeJudge account.
            </p>

            <form
                onSubmit={handleSubmit}
                className="flex flex-col gap-4"
            >

                <div>

                    <label
                        htmlFor="email"
                        className="text-sm block mb-1.5"
                    >
                        Email
                    </label>

                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="you@example.com"
                        autoComplete="email"
                        className="input w-full rounded-md"
                        required
                    />

                </div>

                <div>

                    <label
                        htmlFor="password"
                        className="text-sm block mb-1.5"
                    >
                        Password
                    </label>

                    <input
                        id="password"
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="current-password"
                        className="input w-full rounded-md"
                        required
                    />

                </div>

                <button
                    type="submit"
                    disabled={isLoggingIn}
                    className="btn btn-neutral w-full rounded-md"
                >
                    {isLoggingIn
                        ? "Logging in..."
                        : "Log in"
                    }
                </button>

            </form>

            <p className="text-sm text-center
                          text-base-content/60 mt-5">

                Don't have an account?{" "}

                <Link
                    to="/signup"
                    className="text-base-content underline"
                >
                    Sign up
                </Link>

            </p>

        </main>
    );
};

export default LoginPage;