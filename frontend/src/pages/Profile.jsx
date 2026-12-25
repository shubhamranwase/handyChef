import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, CheckCircle2, KeyRound, LogOut, Pencil, UserCircle, X } from "lucide-react";
import { toast } from "react-toastify";
import api from "../lib/api";
import { getErrorMessage } from "../utils/validation";
import AuthLayout from "../components/layout/AuthLayout";
import InputField from "../components/ui/InputField";
import VerificationBanner from "../components/ui/VerificationBanner";
import Button from "../components/ui/Button";
import { useAuth } from "../context/authContext";

const DisplayField = ({ label, value, isLocked }) => (
    <div
        className={`flex items-center px-3.5 h-12 rounded-xl gap-3 w-full border border-border-subtle transition-all ${isLocked ? "bg-surface-disabled opacity-60" : "bg-surface-input"
            }`}
    >
        <span className="font-semibold text-content-muted w-14 shrink-0 text-xs uppercase tracking-wide">
            {label}
        </span>
        <span className="text-content-primary truncate text-sm sm:text-base">
            {value || "Not provided"}
        </span>
    </div>
);

export default function Profile() {
    const navigate = useNavigate();
    const { userData, setUserData, logout } = useAuth();

    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editName, setEditName] = useState("");
    const [editPhone, setEditPhone] = useState("");

    const toggleEditor = () => {
        if (!isEditing) {
            setEditName(userData?.name || "");
            setEditPhone(userData?.phone || "");
        }
        setIsEditing((prev) => !prev);
    };

    const handleSave = async () => {
        if (editName.trim().length < 2) {
            toast.error("Name must be at least 2 characters.");
            return;
        }
        setIsSaving(true);
        try {
            const { data } = await api.put("/api/user/update", { name: editName, phone: editPhone });
            if (data.success) {
                toast.success(data.message);
                setUserData(data.userData);
                setIsEditing(false);
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "An error occurred while saving."));
        } finally {
            setIsSaving(false);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate("/");
    };

    return (
        <AuthLayout mode="back" onBack={() => navigate("/")}>
            <div className="flex flex-col items-center w-full gap-3 max-w-[420px]">
                <div className="auth-card flex flex-col items-center p-5 sm:p-6">
                    <div className="mb-2 flex h-20 w-20 items-center justify-center rounded-full border-2 border-primary-200 bg-primary-200/35">
                        <UserCircle className="h-12 w-12 text-primary-500" />
                    </div>
                    <h2 className="text-xl font-bold text-content-primary">
                        {userData?.name || "User"}
                    </h2>
                    {userData?.isAccountVerified && (
                        <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-content-success/10 text-content-success ring-1 ring-content-success/25">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verified Account
                        </span>
                    )}

                    <div className="w-full border-t border-border-subtle my-3.5" />

                    <div className="flex items-center justify-between w-full mb-3">
                        <span className="text-xs font-semibold uppercase tracking-wider text-content-muted">
                            Account Details
                        </span>

                        <div className="flex items-center gap-2">
                            {isEditing && (
                                <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={handleSave}
                                    className="btn-interactive inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary-500 hover:bg-primary-600 text-content-inverse"
                                >
                                    <Check className="h-3.5 w-3.5" /> Save
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={toggleEditor}
                                className={`btn-interactive inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold 
                                    ${isEditing
                                        ? "bg-surface-danger-soft text-content-error hover:bg-danger-500/20"
                                        : "bg-primary-200/35 text-primary-600 hover:bg-primary-200/60"
                                    }`}
                            >
                                {isEditing ? (
                                    <><X className="h-3.5 w-3.5" /> Cancel</>
                                ) : (
                                    <><Pencil className="h-3.5 w-3.5" /> Edit</>
                                )}
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col w-full gap-3">
                        {isEditing ? (
                            <InputField
                                label="Name"
                                name="name"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                placeholder="Enter name"
                            />
                        ) : (
                            <DisplayField label="Name" value={userData?.name} />
                        )}

                        <DisplayField label="Email" value={userData?.email} isLocked={isEditing} />

                        {userData && !userData.isAccountVerified && <VerificationBanner />}

                        {isEditing ? (
                            <InputField
                                label="Phone"
                                name="phone"
                                type="tel"
                                value={editPhone}
                                onChange={(e) => setEditPhone(e.target.value)}
                                placeholder="Enter phone"
                            />
                        ) : (
                            <DisplayField label="Phone" value={userData?.phone} />
                        )}
                    </div>
                </div>

                <div className="auth-card flex flex-col gap-2.5 p-3.5 sm:p-4">
                    <Button
                        variant="outline"
                        className="hover:border-primary-500 hover:text-primary-600"
                        onClick={() => navigate("/reset-password")}
                    >
                        <KeyRound className="h-4 w-4" /> Change Password
                    </Button>
                    <Button variant="danger" onClick={handleLogout}>
                        <LogOut className="h-4 w-4" /> Logout
                    </Button>
                </div>
            </div>
        </AuthLayout>
    );
}