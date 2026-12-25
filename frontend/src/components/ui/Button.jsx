import { Loader2 } from "lucide-react";

const VARIANT_CLASSES = {
    primary: "bg-primary-500 hover:bg-primary-600 text-content-inverse shadow-sm",
    secondary: "bg-secondary-500 hover:bg-secondary-600 text-content-inverse shadow-sm",
    danger: "bg-surface-danger-soft hover:bg-danger-500 text-danger-500 hover:text-content-inverse border border-danger-500/30",
    outline: "bg-surface-card hover:bg-surface-subtle text-content-primary border border-border-subtle shadow-sm",
};

export default function Button({
    children,
    variant = "primary",
    type = "button",
    isLoading = false,
    disabled = false,
    fullWidth = true,
    className = "",
    ...props
}) {
    const isDisabled = disabled || isLoading;

    return (
        <button
            type={type}
            disabled={isDisabled}
            className={`btn-interactive inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl font-semibold text-base ${fullWidth ? "w-full" : ""
                } ${VARIANT_CLASSES[variant]} ${className}`}
            {...props}
        >
            {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : children}
        </button>
    );
}