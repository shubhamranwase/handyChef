import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../lib/api";
import { getErrorMessage } from "../../utils/validation";

export default function VerificationBanner({ compact = false }) {
    const navigate = useNavigate();
    const [isSending, setIsSending] = useState(false);

    const handleSendOtp = async () => {
        setIsSending(true);
        try {
            const { data } = await api.post("/api/auth/send-verify-otp");
            if (data.success) {
                toast.success("Verification code sent to your email.");
                navigate("/verify-email");
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to send code."));
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div
            className={`flex items-center justify-between w-full gap-2 bg-surface-danger-soft border border-content-error/30 rounded-xl ${compact ? "px-2.5 py-2" : "px-3 py-2.5"
                }`}
        >
            <div className="flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-content-error" />
                <span className="text-xs font-semibold text-content-error">
                    Email not verified
                </span>
            </div>
            <button
                type="button"
                disabled={isSending}
                onClick={handleSendOtp}
                className="text-xs font-bold text-content-error hover:underline disabled:opacity-50 cursor-pointer shrink-0"
            >
                {isSending ? "Sending..." : "Verify Now"}
            </button>
        </div>
    );
}