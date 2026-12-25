// Wait for AppContext's initial /api/auth/refresh check before redirecting so signed-in reloads don't flash /login

import { Navigate, Outlet } from "react-router-dom";
import PageLoader from "../ui/PageLoader";
import { useAuth } from "../../context/authContext";

export default function ProtectedRoute() {
    const { isLoggedin, authLoading } = useAuth();

    if (authLoading) {
        return <PageLoader />;
    }

    return isLoggedin ? <Outlet /> : <Navigate to="/login" replace />;
}