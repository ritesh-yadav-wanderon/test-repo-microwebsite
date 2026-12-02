import { useRef, type MutableRefObject } from "react";

/**
 * Row of single-digit boxes — the login OTP field, also used for the 4-digit
 * voucher PIN. Typing moves to the next box, Backspace on an empty box goes
 * back, and pasting a whole code fills every box.
 */
export default function OtpBoxes({
  value,
  onChange,
  error,
  label = "OTP digit",
  className = "ls-otp-box",
  groupClassName = "ls-otp-boxes",
  inputRefs,
}: {
  /** One entry per box ("" when empty). */
  value: string[];
  onChange: (next: string[]) => void;
  error?: boolean;
  /** aria-label prefix: "OTP digit 1". */
  label?: string;
  className?: string;
  groupClassName?: string;
  /** Optional, so the caller can focus a box (e.g. the first after "Resend"). */
  inputRefs?: MutableRefObject<(HTMLInputElement | null)[]>;
}) {
  const ownRefs = useRef<(HTMLInputElement | null)[]>([]);
  const refs = inputRefs ?? ownRefs;
  const n = value.length;

  const handleChange = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, "");
    const next = [...value];
    if (digits.length > 1) {
      // Pasted (or autofilled) code: spread it from this box onwards.
      digits
        .slice(0, n - index)
        .split("")
        .forEach((d, k) => (next[index + k] = d));
      onChange(next);
      refs.current[Math.min(n - 1, index + digits.length)]?.focus();
      return;
    }
    next[index] = digits.slice(-1);
    onChange(next);
    if (digits && index < n - 1) refs.current[index + 1]?.focus();
  };

  return (
    <div className={groupClassName}>
      {value.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={`${className}${digit ? ` ${className}--filled` : ""}${error ? ` ${className}--error` : ""}`}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          value={digit}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value[i] && i > 0) refs.current[i - 1]?.focus();
          }}
          aria-label={`${label} ${i + 1}`}
        />
      ))}
    </div>
  );
}
