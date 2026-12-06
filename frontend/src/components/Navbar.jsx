import { Link, NavLink } from "react-router-dom";
import { Sun, Moon, LogOut } from "lucide-react";

import { useAuthStore } from "../managers/authManager";
import { useThemeStore } from "../managers/themeManager";

const Navbar = () => {

    const {
        authUser,
        logout,
        isLoggingOut
    } = useAuthStore();

    const {
        theme,
        toggleTheme
    } = useThemeStore();

    const navClass = ({ isActive }) =>
        `text-sm transition-colors ${
            isActive
                ? "text-base-content font-semibold"
                : "text-base-content/60 hover:text-base-content"
        }`;

    return (

        <header className="border-b border-base-300 bg-base-100">

            <div className="max-w-7xl mx-auto min-h-14
                            px-4 flex flex-wrap items-center
                            gap-5 py-2">

                <Link
                    to="/"
                    className="font-semibold text-lg"
                >
                    codejudge
                </Link>

                <nav className="flex items-center gap-5">

                    <NavLink
                        to="/problems"
                        className={navClass}
                    >
                        Problems
                    </NavLink>

                    {authUser && (

                        <NavLink
                            to="/submissions"
                            className={navClass}
                        >
                            Submissions
                        </NavLink>
                    )}

                    {authUser?.role === "ADMIN" && (

                        <NavLink
                            to="/admin"
                            className={navClass}
                        >
                            Admin
                        </NavLink>
                    )}

                </nav>

                <div className="ml-auto flex items-center gap-3">

                    <button
                        onClick={toggleTheme}
                        className="btn btn-ghost btn-sm btn-square"
                        aria-label="Toggle theme"
                    >
                        {theme === "light"
                            ? <Moon size={17} />
                            : <Sun size={17} />
                        }
                    </button>

                    {authUser ? (

                        <>
                            <span className="text-sm">
                                {authUser.username}
                            </span>

                            <button
                                onClick={logout}
                                disabled={isLoggingOut}
                                className="btn btn-ghost btn-sm"
                                title="Log out"
                            >
                                <LogOut size={16} />
                            </button>
                        </>

                    ) : (

                        <>

                            <Link
                                to="/login"
                                className="text-sm"
                            >
                                Log in
                            </Link>

                            <Link
                                to="/signup"
                                className="btn btn-neutral btn-sm"
                            >
                                Sign up
                            </Link>

                        </>
                    )}

                </div>

            </div>

        </header>
    );
};

export default Navbar;