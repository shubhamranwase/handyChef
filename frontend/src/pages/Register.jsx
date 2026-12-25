import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, Mail, Phone, User } from "lucide-react";
import { toast } from "react-toastify";
import api from "../lib/api";
import { isStrongPassword, PASSWORD_RULE_MESSAGE, getErrorMessage } from "../utils/validation";
import AuthLayout from "../components/layout/AuthLayout";
import InputField from "../components/ui/InputField";
import Button from "../components/ui/Button";
import { useAuth } from "../context/authContext";

export default function Register() {
    const navigate = useNavigate();
    const { setSession } = useAuth();
    const [isLoading, setIsLoading] = useState(false);

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const onSubmitHandler = async (e) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            toast.error("Both passwords don't match.");
            return;
        }

        if (!isStrongPassword(password)) {
            toast.error(PASSWORD_RULE_MESSAGE);
            return;
        }

        setIsLoading(true);
        try {
            const { data } = await api.post("/api/auth/register", { name, email, phone, password });
            if (data.success) {
                setSession(data.accessToken, data.userData);
                toast.success(data.message);
                navigate("/");
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Registration failed."));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthLayout mode="brand" onBack={() => navigate("/")}>
            <form onSubmit={onSubmitHandler} className="auth-card flex flex-col items-center">
                <h2 className="text-2xl font-bold mb-1 text-content-primary">Register</h2>
                <p className="text-sm text-content-muted mb-6">Create your account</p>

                <div className="w-full flex flex-col gap-3.5 mb-6">
                    <InputField
                        icon={User}
                        type="text"
                        placeholder="Full Name"
                        name="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                    <InputField
                        icon={Mail}
                        type="email"
                        placeholder="Email Address"
                        name="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    <InputField
                        icon={Phone}
                        type="tel"
                        placeholder="Phone Number (Optional)"
                        name="phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                    />
                    <InputField
                        icon={Lock}
                        type="password"
                        placeholder="Password"
                        name="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <InputField
                        icon={Lock}
                        type="password"
                        placeholder="Confirm Password"
                        name="confirmPassword"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                    />
                </div>

                <Button type="submit" isLoading={isLoading}>
                    Create Account
                </Button>

                <p className="mt-5 text-sm text-content-secondary">
                    Already have an account?{" "}
                    <Link to="/login" className="text-primary-500 font-semibold hover:underline">
                        Log in
                    </Link>
                </p>
            </form>
        </AuthLayout>
    );
}