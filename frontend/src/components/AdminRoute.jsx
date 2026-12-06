import {
    Navigate,
    Outlet
} from "react-router-dom";

import { useAuthStore } from "../managers/authManager";

const AdminRoute = () => {

    const { authUser } = useAuthStore();

    if (!authUser) {
        return <Navigate to="/login" replace />;
    }

    if (authUser.role !== "ADMIN") {
        return <Navigate to="/problems" replace />;
    }

    return <Outlet />;
};

export default AdminRoute;