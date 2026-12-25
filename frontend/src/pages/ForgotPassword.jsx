import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Lock, Mail } from "lucide-react";
import { toast } from "react-toastify";
import api from "../lib/api";
import { isStrongPassword, PASSWORD_RULE_MESSAGE, getErrorMessage } from "../utils/validation";
import AuthLayout from "../components/layout/AuthLayout";
import InputField from "../components/ui/InputField";
import OtpInput from "../components/ui/OtpInput";
import Button from "../components/ui/Button";

export default function ForgotPassword() {
    const navigate = useNavigate();
    const [isSending, setIsSending] = useState(false);
    const [isVerifying, setIsVerifying] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [isOtpSent, setIsOtpSent] = useState(false);
    const [isOtpVerified, setIsOtpVerified] = useState(false);
    const [timer, setTimer] = useState(0);

    const [email, setEmail] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmNewPassword, setConfirmNewPassword] = useState("");
    const [otpArray, setOtpArray] = useState(new Array(6).fill(""));

    useEffect(() => {
        if (timer <= 0) return;
        const interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
        return () => clearInterval(interval);
    }, [timer]);

    const handleSendOtp = async () => {
        if (!email) {
            toast.error("Please enter your email address.");
            return;
        }
        setIsSending(true);
        try {
            const { data } = await api.post("/api/auth/send-reset-otp", { email });
            if (data.success) {
                toast.success(data.message);
                setIsOtpSent(true);
                setIsOtpVerified(false);
                setOtpArray(new Array(6).fill(""));
                setTimer(30);
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to send OTP."));
        } finally {
            setIsSending(false);
        }
    };

    const handleVerifyOtp = async () => {
        const otp = otpArray.join("");
        if (otp.length < 6) {
            toast.error("Please enter the full 6-digit OTP.");
            return;
        }
        setIsVerifying(true);
        try {
            const { data } = await api.post("/api/auth/verify-reset-otp", { email, otp });
            if (data.success) {
                toast.success("OTP Verified!");
                setIsOtpVerified(true);
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Invalid OTP."));
            setOtpArray(new Array(6).fill(""));
        } finally {
            setIsVerifying(false);
        }
    };

    const onSubmitHandler = async (e) => {
        e.preventDefault();
        if (!isOtpSent) {
            handleSendOtp();
            return;
        }
        if (!isOtpVerified) {
            handleVerifyOtp();
            return;
        }
        const otp = otpArray.join("");
        if (otp.length < 6) return toast.error("Please enter the full 6-digit OTP.");
        if (newPassword !== confirmNewPassword) return toast.error("Both passwords don't match.");
        if (!isStrongPassword(newPassword)) return toast.error(PASSWORD_RULE_MESSAGE);

        setIsSubmitting(true);
        try {
            const { data } = await api.post("/api/auth/forgot-password", { email, otp, newPassword });
            if (data.success) {
                toast.success(data.message);
                setTimeout(() => navigate("/login", { replace: true }), 1200);
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to reset password."));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleBack = () => {
        if (isOtpSent) {
            setIsOtpSent(false);
            setIsOtpVerified(false);
            setTimer(0);
            setOtpArray(new Array(6).fill(""));
        } else {
            navigate("/login", { replace: true });
        }
    };

    return (
        <AuthLayout mode="back" onBack={handleBack}>
            <form onSubmit={onSubmitHandler} className="auth-card flex flex-col items-center">
                <h2 className="text-2xl font-bold mb-5 text-content-primary">Reset Password</h2>

                <div className="w-full flex flex-col gap-4">
                    <InputField
                        icon={Mail}
                        type="email"
                        placeholder="Email Address"
                        name="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={isOtpSent}
                        required
                    />

                    {!isOtpSent && (
                        <Button isLoading={isSending} onClick={handleSendOtp}>
                            Send OTP
                        </Button>
                    )}

                    {isOtpSent && (
                        <>
                            <OtpInput
                                otpArray={otpArray}
                                setOtpArray={setOtpArray}
                                disabled={isOtpVerified}
                            />

                            <div className="flex gap-2.5 w-full">
                                <Button
                                    variant={isOtpVerified ? "outline" : "primary"}
                                    disabled={isOtpVerified}
                                    isLoading={isVerifying}
                                    onClick={handleVerifyOtp}
                                >
                                    {isOtpVerified ? <Check className="h-5 w-5 text-content-success" /> : "Verify OTP"}
                                </Button>

                                {!isOtpVerified &&
                                    (timer > 0 ? (
                                        <Button disabled variant="secondary">
                                            Wait {timer}s
                                        </Button>
                                    ) : (
                                        <Button variant="secondary" isLoading={isSending} onClick={handleSendOtp}>
                                            Resend
                                        </Button>
                                    ))}
                            </div>

                            <InputField
                                icon={Lock}
                                type="password"
                                placeholder="New Password"
                                name="newPassword"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                disabled={!isOtpVerified}
                                required
                            />
                            <InputField
                                icon={Lock}
                                type="password"
                                placeholder="Confirm Password"
                                name="confirmNewPassword"
                                value={confirmNewPassword}
                                onChange={(e) => setConfirmNewPassword(e.target.value)}
                                disabled={!isOtpVerified}
                                required
                            />

                            {isOtpVerified && (
                                <Button type="submit" isLoading={isSubmitting}>
                                    Reset Password
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </form>
        </AuthLayout>
    );
}