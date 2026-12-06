import {
    Navigate,
    Outlet,
    useLocation
} from "react-router-dom";

import { useAuthStore } from "../managers/authManager";

const ProtectedRoute = () => {

    const { authUser } = useAuthStore();

    const location = useLocation();

    if (!authUser) {

        return (
            <Navigate
                to="/login"
                state={{ from: location.pathname }}
                replace
            />
        );
    }

    return <Outlet />;
};

export default ProtectedRoute;