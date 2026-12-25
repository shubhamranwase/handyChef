import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function InputField({
    icon: Icon,
    label,
    type = "text",
    placeholder,
    name,
    value,
    onChange,
    required = false,
    disabled = false,
}) {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === "password";
    const resolvedType = isPassword && showPassword ? "text" : type;

    return (
        <div
            className={`flex items-center px-3.5 h-12 rounded-xl gap-3 w-full border transition-all ${disabled
                ? "bg-surface-disabled border-border-subtle opacity-70 cursor-not-allowed"
                : "bg-surface-input border-border-subtle focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-200"
                }`}
        >
            {Icon && <Icon className="h-4 w-4 shrink-0 text-content-muted" />}
            {label && (
                <span className="font-semibold text-content-secondary w-14 shrink-0 text-sm">
                    {label}
                </span>
            )}
            <input
                type={resolvedType}
                placeholder={placeholder}
                name={name}
                value={value}
                onChange={onChange}
                required={required}
                disabled={disabled}
                className="h-full w-full bg-transparent outline-none text-content-primary placeholder:text-content-muted disabled:cursor-not-allowed text-base" />
            {isPassword && !disabled && (
                <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="text-content-muted hover:text-content-primary transition-colors cursor-pointer"
                >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
            )}
        </div>
    );
}