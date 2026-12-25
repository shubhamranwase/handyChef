import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { MailOpen } from "lucide-react";
import { toast } from "react-toastify";
import api from "../lib/api";
import { getErrorMessage } from "../utils/validation";
import AuthLayout from "../components/layout/AuthLayout";
import OtpInput from "../components/ui/OtpInput";
import Button from "../components/ui/Button";
import { useAuth } from "../context/authContext";

export default function VerifyEmail() {
    const navigate = useNavigate();
    const { isLoggedin, userData, getUserData } = useAuth();

    const [isLoading, setIsLoading] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [otpArray, setOtpArray] = useState(new Array(6).fill(""));
    const [timer, setTimer] = useState(0);

    useEffect(() => {
        if (isLoggedin && userData?.isAccountVerified) {
            navigate("/profile");
        }
    }, [isLoggedin, userData, navigate]);

    useEffect(() => {
        if (timer <= 0) return;
        const interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
        return () => clearInterval(interval);
    }, [timer]);

    const handleVerifyEmail = async (e) => {
        e.preventDefault();
        const otp = otpArray.join("");
        if (otp.length < 6) {
            toast.error("Please enter the full 6-digit OTP.");
            return;
        }

        setIsLoading(true);
        try {
            const { data } = await api.post("/api/auth/verify-email", { otp });
            if (data.success) {
                toast.success("Email verified successfully!");
                await getUserData();
                navigate("/profile");
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Invalid or expired OTP."));
            setOtpArray(new Array(6).fill(""));
        } finally {
            setIsLoading(false);
        }
    };

    const handleResendOtp = async () => {
        setIsResending(true);
        try {
            const { data } = await api.post("/api/auth/send-verify-otp");
            if (data.success) {
                toast.success("Verification code resent to your email.");
                setOtpArray(new Array(6).fill(""));
                setTimer(30);
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to resend code."));
        } finally {
            setIsResending(false);
        }
    };

    return (
        <AuthLayout mode="back" onBack={() => navigate("/profile")}>
            <form onSubmit={handleVerifyEmail} className="auth-card flex flex-col items-center">
                <div className="flex items-center justify-center h-14 w-14 bg-primary-200/40 rounded-2xl mb-4 text-primary-500">
                    <MailOpen className="h-7 w-7" />
                </div>

                <h2 className="text-2xl font-bold mb-2 text-content-primary">Verify Your Email</h2>
                <p className="text-sm text-content-muted mb-6 text-center">
                    Enter the 6-digit verification code sent to your email address.
                </p>

                <div className="w-full flex flex-col gap-4">
                    <OtpInput otpArray={otpArray} setOtpArray={setOtpArray} disabled={isLoading} />

                    <div className="flex gap-2.5 w-full">
                        <Button type="submit" isLoading={isLoading}>
                            Verify
                        </Button>

                        {timer > 0 ? (
                            <Button disabled variant="secondary">
                                Wait {timer}s
                            </Button>
                        ) : (
                            <Button variant="secondary" isLoading={isResending} onClick={handleResendOtp}>
                                Resend
                            </Button>
                        )}
                    </div>
                </div>
            </form>
        </AuthLayout>
    );
}