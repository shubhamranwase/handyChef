// Kept separate from AppContext.jsx so Vite Fast Refresh stays intact across consumers

import { createContext, useContext } from "react";

export const AppContext = createContext(null);
export const useAuth = () => useContext(AppContext);