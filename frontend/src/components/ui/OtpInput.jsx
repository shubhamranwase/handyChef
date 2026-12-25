import React, { useRef } from 'react';

export default function OtpInput({ otpArray, setOtpArray, disabled }) {
    const inputRefs = useRef([]);

    const handleInput = (e, index) => {
        const value = e.target.value;
        if (!/^[0-9]*$/.test(value)) return;

        const newOtp = [...otpArray];
        newOtp[index] = value.substring(value.length - 1);
        setOtpArray(newOtp);

        if (value && index < 5) {
            inputRefs.current[index + 1].focus();
        }
    };

    const handleKeyDown = (e, index) => {
        if (e.key === 'Backspace' && !otpArray[index] && index > 0) {
            inputRefs.current[index - 1].focus();
        }
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const pasteData = e.clipboardData.getData('text').slice(0, 6).split('');
        const newOtp = [...otpArray];

        pasteData.forEach((char, i) => {
            if (/^[0-9]$/.test(char)) {
                newOtp[i] = char;
            }
        });
        setOtpArray(newOtp);

        const focusIndex = Math.min(pasteData.length, 5);
        inputRefs.current[focusIndex]?.focus();
    };

    return (
        <div className="flex justify-between gap-1.5 sm:gap-2 w-full">
            {otpArray.map((_, index) => (
                <input
                    key={index}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength="1"
                    required
                    disabled={disabled}
                    className={`flex-1 min-w-0 max-w-12 h-11 sm:h-12 text-center text-xl font-semibold text-content-primary outline-none rounded-xl border transition-all duration-200 ${disabled
                            ? "bg-surface-disabled border-border-subtle opacity-70 cursor-not-allowed"
                            : "bg-surface-input border-border-subtle focus:border-primary-500 focus:ring-2 focus:ring-primary-200"
                        }`}
                    aria-label={`Digit ${index + 1}`}
                    value={otpArray[index]}
                    ref={(e) => (inputRefs.current[index] = e)}
                    onChange={(e) => handleInput(e, index)}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    onPaste={handlePaste}
                />
            ))}
        </div>
    );
}