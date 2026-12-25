import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AppContextProvider } from "./context/AppContext.jsx"
import { ToastContainer } from "react-toastify";
import "./styles/index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
    <>
        <ToastContainer position="top-center" limit={3} />
        <BrowserRouter>
            <AppContextProvider>
                <App />
            </AppContextProvider>
        </BrowserRouter>
    </>
);
