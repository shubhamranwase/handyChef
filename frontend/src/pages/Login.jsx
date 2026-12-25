import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Phone, Lock } from "lucide-react";
import { toast } from "react-toastify";
import api from "../lib/api";
import { getErrorMessage } from "../utils/validation";
import AuthLayout from "../components/layout/AuthLayout";
import InputField from "../components/ui/InputField";
import Button from "../components/ui/Button";
import { useAuth } from "../context/authContext";

export default function Login() {
    const navigate = useNavigate();
    const { setSession } = useAuth();
    const [loginMethod, setLoginMethod] = useState("email");
    const [isLoading, setIsLoading] = useState(false);

    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");

    const onSubmitHandler = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const payload = loginMethod === "email" ? { email, password } : { phone, password };
            const { data } = await api.post("/api/auth/login", payload);

            if (data.success) {
                setSession(data.accessToken, data.userData);
                toast.success(data.message);
                navigate("/");
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Login failed."));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthLayout mode="brand" onBack={() => navigate("/")}>
            <form onSubmit={onSubmitHandler} className="auth-card flex flex-col items-center">
                <h2 className="text-2xl font-bold mb-5 text-content-primary">Login</h2>

                <div className="flex items-center mb-6 bg-surface-subtle rounded-xl p-1 w-full max-w-[220px] border border-border-subtle">
                    {["email", "phone"].map((method) => (
                        <button
                            key={method}
                            type="button"
                            onClick={() => setLoginMethod(method)}
                            className={`btn-interactive flex-1 py-1.5 rounded-lg text-sm font-medium capitalize 
                                ${loginMethod === method ? "bg-primary-500 text-content-inverse shadow-sm"
                                    : "text-content-secondary hover:text-content-primary"
                                }`}
                        >
                            {method}
                        </button>
                    ))}
                </div>

                <div className="w-full flex flex-col gap-3.5">
                    {loginMethod === "email" ? (
                        <InputField
                            icon={Mail}
                            type="email"
                            placeholder="Email Address"
                            name="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    ) : (
                        <InputField
                            icon={Phone}
                            type="tel"
                            placeholder="Phone Number"
                            name="phone"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            required
                        />
                    )}

                    <InputField
                        icon={Lock}
                        type="password"
                        placeholder="Password"
                        name="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>

                <div className="w-full flex justify-end mt-2.5 mb-5">
                    <Link
                        to="/forgot-password"
                        className="text-sm text-primary-500 font-medium hover:text-primary-600 hover:underline"
                    >
                        Forgot Password?
                    </Link>
                </div>

                <Button type="submit" isLoading={isLoading}>
                    Login
                </Button>

                <p className="mt-5 text-sm text-content-secondary">
                    New here?{" "}
                    <Link to="/register" className="text-primary-500 font-semibold hover:underline">
                        Sign up
                    </Link>
                </p>
            </form>
        </AuthLayout>
    );
}