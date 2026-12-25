import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock } from "lucide-react";
import { toast } from "react-toastify";
import api, { setAccessToken } from "../lib/api";
import { isStrongPassword, PASSWORD_RULE_MESSAGE, getErrorMessage } from "../utils/validation";
import AuthLayout from "../components/layout/AuthLayout";
import InputField from "../components/ui/InputField";
import Button from "../components/ui/Button";

export default function ResetPassword() {
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(false);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmNewPassword, setConfirmNewPassword] = useState("");

    const onSubmitHandler = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmNewPassword) return toast.error("New passwords don't match.");
        if (!isStrongPassword(newPassword)) return toast.error(PASSWORD_RULE_MESSAGE);

        setIsLoading(true);
        try {
            const { data } = await api.post("/api/auth/reset-password", {
                currentPassword,
                newPassword,
            });
            if (data.success) {
                if (data.accessToken) setAccessToken(data.accessToken);
                toast.success(data.message);
                setTimeout(() => navigate("/profile"), 1200);
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to reset password."));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthLayout mode="back" onBack={() => navigate("/profile")}>
            <form onSubmit={onSubmitHandler} className="auth-card flex flex-col items-center">
                <h2 className="text-2xl font-bold mb-6 text-content-primary">Change Password</h2>

                <div className="w-full flex flex-col gap-3.5 mb-6">
                    <InputField
                        icon={Lock}
                        type="password"
                        placeholder="Current Password"
                        name="currentPassword"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                    />
                    <InputField
                        icon={Lock}
                        type="password"
                        placeholder="New Password"
                        name="newPassword"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                    />
                    <InputField
                        icon={Lock}
                        type="password"
                        placeholder="Confirm New Password"
                        name="confirmNewPassword"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        required
                    />
                </div>

                <Button type="submit" isLoading={isLoading}>
                    Change Password
                </Button>
            </form>
        </AuthLayout>
    );
}