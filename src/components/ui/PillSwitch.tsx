import "./PillSwitch.css";

const S = "/figma/settings/";

/** The design system's pill on/off switch (Figma 6438:14993) — used by the
 *  Settings toggles and the booking "Have you booked for yourself?" switch. */
export default function PillSwitch({
  on,
  label,
  onChange,
  className,
}: {
  on: boolean;
  /** Accessible name (the switch has no visible text of its own). */
  label: string;
  onChange: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`psw${on ? " psw--on" : ""}${className ? ` ${className}` : ""}`}
      onClick={onChange}
    >
      <span className="psw-track">
        <span className="psw-bar" aria-hidden />
        <img className="psw-ring" src={`${S}toggle-ring.svg`} width={9.16667} height={9.16667} alt="" aria-hidden />
        <span className="psw-knob" aria-hidden>
          <img className="psw-knob-shadow" src={`${S}toggle-knob-shadow.svg`} width={24.1667} height={24.1667} alt="" />
          <img className="psw-knob-face" src={`${S}toggle-knob.svg`} width={19.1667} height={19.1667} alt="" />
        </span>
      </span>
    </button>
  );
}
