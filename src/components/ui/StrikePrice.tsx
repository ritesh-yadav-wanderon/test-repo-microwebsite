import "./StrikePrice.css";

/** Struck-through list price — "₹ 35,999/-" with the rupee glyph, as on the
 *  checkout service rows (Figma 11029:70031). */
export default function StrikePrice({ amount, size = 12, className }: { amount: number; size?: 10 | 12; className?: string }) {
  return (
    <span className={`wo-strike wo-strike--${size}${className ? ` ${className}` : ""}`}>
      <img
        src={`/figma/checkout/icon-rupee-strike${size === 12 ? "-12" : ""}.svg`}
        width={size}
        height={size}
        alt="₹"
      />
      {`${amount.toLocaleString("en-IN")}/-`}
    </span>
  );
}
