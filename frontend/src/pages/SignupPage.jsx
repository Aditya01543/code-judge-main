import { useState } from "react";

import {
    Link,
    useNavigate
} from "react-router-dom";

import { useAuthStore } from "../managers/authManager";

const SignupPage = () => {

    const [formData, setFormData] = useState({
        fullName: "",
        username: "",
        email: "",
        password: ""
    });

    const {
        signup,
        isSigningUp
    } = useAuthStore();

    const navigate = useNavigate();

    const handleChange = (e) => {

        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        const success = await signup(formData);

        if (success) {
            navigate("/problems", {
                replace: true
            });
        }
    };

    return (

        <main className="max-w-sm mx-auto px-4 py-16">

            <h1 className="text-2xl font-semibold mb-2">
                Create an account
            </h1>

            <p className="text-sm text-base-content/60 mb-6">
                Start solving problems on CodeJudge.
            </p>

            <form
                onSubmit={handleSubmit}
                className="flex flex-col gap-4"
            >

                {[
                    {
                        name: "fullName",
                        label: "Full name",
                        type: "text",
                        autoComplete: "name",
                        maxLength: 100
                    },
                    {
                        name: "username",
                        label: "Username",
                        type: "text",
                        autoComplete: "username",
                        minLength: 3,
                        maxLength: 30,
                        pattern: "[A-Za-z0-9_]{3,30}"
                    },
                    {
                        name: "email",
                        label: "Email",
                        type: "email",
                        autoComplete: "email",
                        maxLength: 255
                    },
                    {
                        name: "password",
                        label: "Password",
                        type: "password",
                        autoComplete: "new-password",
                        minLength: 8
                    }

                ].map(field => (

                    <div key={field.name}>

                        <label
                            htmlFor={field.name}
                            className="text-sm block mb-1.5"
                        >
                            {field.label}
                        </label>

                        <input
                            id={field.name}
                            name={field.name}
                            type={field.type}
                            value={formData[field.name]}
                            onChange={handleChange}
                            autoComplete={field.autoComplete}
                            minLength={field.minLength}
                            maxLength={field.maxLength}
                            pattern={field.pattern}
                            className="input w-full rounded-md"
                            required
                        />

                        {field.name === "password" && (

                            <p className="text-xs
                                          text-base-content/50 mt-1">
                                At least 8 characters.
                            </p>
                        )}

                    </div>

                ))}

                <button
                    type="submit"
                    disabled={isSigningUp}
                    className="btn btn-neutral w-full rounded-md"
                >
                    {isSigningUp
                        ? "Creating account..."
                        : "Create account"
                    }
                </button>

            </form>

            <p className="text-sm text-center
                          text-base-content/60 mt-5">

                Already have an account?{" "}

                <Link
                    to="/login"
                    className="text-base-content underline"
                >
                    Log in
                </Link>

            </p>

        </main>
    );
};

export default SignupPage;