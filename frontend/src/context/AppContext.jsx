import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import api, { registerAuthFailureHandler, setAccessToken } from "../lib/api";
import { getErrorMessage } from "../utils/validation";
import { AppContext } from "./authContext";

export const AppContextProvider = ({ children }) => {
    const [authLoading, setAuthLoading] = useState(true);
    const [isLoggedin, setIsLoggedin] = useState(false);
    const [userData, setUserData] = useState(null);

    const userImage = userData?.userImage || null;

    const setUserImage = useCallback((imageUrl) => {
        setUserData((prev) => (prev ? { ...prev, userImage: imageUrl || "" } : prev));
    }, []);

    const clearLocalSession = useCallback(() => {
        setAccessToken(null);
        setIsLoggedin(false);
        setUserData(null);
    }, []);

    const getUserData = useCallback(async () => {
        try {
            const { data } = await api.get("/api/user/data");
            if (data.success) {
                setUserData(data.userData);
                return data.userData;
            }
            toast.error(data.message || "Failed to fetch user data.");
            return null;
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to fetch user data."));
            return null;
        }
    }, []);

    // Stores the access token in memory (never localStorage) alongside user state after login/register
    const setSession = useCallback((accessToken, user) => {
        setAccessToken(accessToken);
        setIsLoggedin(true);
        if (user) {
            setUserData(user);
        }
    }, []);

    const logout = useCallback(async () => {
        try {
            await api.post("/api/auth/logout");
            toast.success("Logged out successfully.");
        } catch (error) {
            toast.error(getErrorMessage(error, "Logged out locally."));
        } finally {
            clearLocalSession();
        }
    }, [clearLocalSession]);

    useEffect(() => {
        registerAuthFailureHandler(clearLocalSession);

        // Hydrate in-memory accessToken from the HttpOnly refresh cookie on page load.
        // A single 401 on /refresh in Network DevTools when logged out is expected behavior.
        const initAuth = async () => {
            try {
                const { data } = await api.post("/api/auth/refresh");
                if (data.success && data.accessToken) {
                    setAccessToken(data.accessToken);
                    setIsLoggedin(true);
                    await getUserData();
                }
            } catch {
                // No active refresh cookie; keep visitor logged out silently
                clearLocalSession();
            } finally {
                setAuthLoading(false);
            }
        };

        initAuth();
    }, [clearLocalSession, getUserData]);

    const value = {
        authLoading,
        isLoggedin,
        userData,
        setUserData,
        userImage,
        setUserImage,
        getUserData,
        setSession,
        logout,
    };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};