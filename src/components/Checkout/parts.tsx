import { useEffect, useRef, useState, type ReactNode } from "react";
import Sheet from "@/components/ui/Sheet";
import CtaButton from "@/components/ui/CtaButton";
import { formatINR, type Checkout, type CheckoutStep } from "@/hooks/useCheckout";
import type { CheckoutPricing } from "@/repositories";

export const C = "/figma/checkout/";

/** Decorative image: fixed intrinsic size from the design. */
export function Icon({ name, size = 16, w, h }: { name: string; size?: number; w?: number; h?: number }) {
  return <img src={`${C}${name}`} width={w ?? size} height={h ?? size} alt="" aria-hidden />;
}

export const inr = (n: number) => `₹ ${formatINR(n)}/-`;

const STEPS: { key: CheckoutStep; label: string }[] = [
  { key: "services", label: "Services" },
  { key: "travellers", label: "Traveller Details" },
  { key: "payment", label: "Payment" },
];

/** Top bar + Services / Traveller Details / Payment progress (Figma 11029:70449). */
export function CheckoutTop({ step, onBack }: { step: CheckoutStep; onBack: () => void }) {
  const current = STEPS.findIndex((s) => s.key === step);
  if (step === "payment") {
    return (
      <header className="co-top">
        <div className="co-bar">
          <div className="co-bar-left">
            <button type="button" className="co-back" aria-label="Back" onClick={onBack}>
              <Icon name="icon-arrow-back.svg" size={24} />
            </button>
            <div className="co-bar-title">
              <h1>Payment</h1>
              <span className="co-bar-sub">Step 3 of 3</span>
            </div>
          </div>
          <span className="co-secure">
            <Icon name="encrypted.svg" />
            100% Secure
          </span>
        </div>
        <div className="co-strip" />
      </header>
    );
  }
  return (
    <header className="co-top">
      <div className="co-bar">
        <div className="co-bar-left">
          <button type="button" className="co-back" aria-label="Back" onClick={onBack}>
            <Icon name="icon-arrow-back.svg" size={24} />
          </button>
          <div className="co-bar-title">
            <h1>Booking Details</h1>
          </div>
        </div>
      </div>
      <nav className="co-steps" aria-label="Booking steps">
        <ol className="co-steps-row" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {STEPS.map((s, i) => {
            const state = i < current ? "done" : i === current ? "current" : "todo";
            return (
              <li key={s.key} className={`co-step co-step--${state}`} aria-current={state === "current" ? "step" : undefined}>
                {state === "done" ? (
                  <Icon name="icon-check-circle.svg" size={20} />
                ) : (
                  <span className="co-step-dot">{i + 1}</span>
                )}
                <span className="co-step-label">{s.label}</span>
              </li>
            );
          })}
          <li className="co-step-bars" aria-hidden>
            <span className={`co-step-bar${current >= 1 ? " co-step-bar--done" : ""}`} />
            <span className={`co-step-bar${current >= 2 ? " co-step-bar--done" : ""}`} />
          </li>
        </ol>
      </nav>
    </header>
  );
}

/** Section heading row: icon tile, title, optional collapse caret. */
export function SectionHead({
  icon,
  title,
  open,
  onToggle,
  compact,
  trailing,
}: {
  icon: ReactNode;
  title: ReactNode;
  open?: boolean;
  onToggle?: () => void;
  compact?: boolean;
  trailing?: ReactNode;
}) {
  const inner = (
    <>
      <span className="co-head-icon">{icon}</span>
      <span className="co-head-title">{title}</span>
      {trailing}
      {onToggle && (
        <span className={`co-caret${open ? "" : " co-caret--closed"}`} aria-hidden>
          <Icon name="icon-caret.svg" size={24} />
        </span>
      )}
    </>
  );
  const cls = `co-head${compact ? " co-head--compact" : ""}`;
  return onToggle ? (
    <button type="button" className={cls} aria-expanded={open} onClick={onToggle}>
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Yellow hanging hint under a section head; turns red for an error. */
export function HintTag({ children, error }: { children: ReactNode; error?: boolean }) {
  return (
    <div className="co-tag-wrap">
      <span className={`co-tag${error ? " co-tag--error" : ""}`} role={error ? "alert" : undefined}>
        <Icon name="icon-info-yellow.svg" size={14} />
        {children}
      </span>
    </div>
  );
}

/** −/+ counter (Figma "Frame 1171278832"). */
export function Qty({
  value,
  onChange,
  step = 1,
  max = Infinity,
  label,
  unit,
}: {
  value: number;
  onChange: (n: number) => void;
  step?: number;
  max?: number;
  label: string;
  /** e.g. ["Room", "Rooms"] — shown after the number. */
  unit?: [string, string];
}) {
  const text = unit ? `${value} ${value === 1 ? unit[0] : unit[1]}` : String(value);
  return (
    <div className="co-qty">
      <button
        type="button"
        className="co-qty-btn co-qty-btn--minus"
        aria-label={`Decrease ${label}`}
        disabled={value <= 0}
        onClick={() => onChange(Math.max(0, value - step))}
      >
        <Icon name="icon-minus.svg" size={19.2} />
      </button>
      <span className={`co-qty-val${value > 0 ? " co-qty-val--on" : ""}`} aria-live="polite">{text}</span>
      <button
        type="button"
        className="co-qty-btn co-qty-btn--plus"
        aria-label={`Increase ${label}`}
        disabled={value + step > max}
        onClick={() => onChange(value + step)}
      >
        <Icon name="icon-plus.svg" size={12.83} />
      </button>
    </div>
  );
}

/** Price with unit line and an optional struck-through list price. */
export function Price({
  value,
  slashed,
  unit = "per person",
  note,
  plus,
  inline,
}: {
  value: number;
  slashed?: number;
  unit?: string;
  note?: string;
  plus?: boolean;
  inline?: boolean;
}) {
  if (inline) {
    return (
      <div className="co-price co-price--inline">
        <span className="co-price-val">{`${plus ? "+ " : ""}${inr(value)}`}</span>
        <span className="co-price-unit">{unit}</span>
      </div>
    );
  }
  return (
    <div className="co-price">
      <div className="co-price-main">
        <span className="co-price-val">{`${plus ? "+ " : ""}${inr(value)}`}</span>
        <span className="co-price-unit">{note ?? unit}</span>
      </div>
      {slashed && slashed > value ? (
        <span className="co-strike">
          <Icon name="icon-rupee-strike.svg" size={10} />
          {formatINR(slashed)}/-
        </span>
      ) : null}
    </div>
  );
}

/** Bill Summary card — Price Break-up sheet and the Payment step. */
export function BillSummary({ price, adjustments }: { price: CheckoutPricing; adjustments?: boolean }) {
  const [taxInfo, setTaxInfo] = useState(false);
  const minus = (n: number) => `-₹${formatINR(n)}/-`;
  return (
    <div className="co-bill">
      <div className="co-bill-head">
        <Icon name="icon-receipt.svg" />
        Bill Summary
      </div>
      <div className="co-bill-lines">
        {price.lines.length === 0 && (
          <div className="co-bill-line">
            <span>No services selected yet</span>
            <span />
          </div>
        )}
        {price.lines.map((l, i) => (
          <div className="co-bill-line" key={`${l.label}-${i}`}>
            <span>{l.label}</span>
            <span>{`₹${formatINR(l.unit)}/- x ${l.qty}`}</span>
          </div>
        ))}
      </div>
      <img className="co-bill-rule" src={`${C}line-dashed13.svg`} alt="" aria-hidden />
      <div className="co-bill-lines co-bill-lines--loose">
        {price.discount > 0 && (
          <div className="co-bill-line">
            <span>Discount</span>
            <span>{minus(price.discount)}</span>
          </div>
        )}
        {adjustments && price.coupon > 0 && (
          <div className="co-bill-line">
            <span>Coupon Code</span>
            <span>{minus(price.coupon)}</span>
          </div>
        )}
        {adjustments && price.ebPass > 0 && (
          <div className="co-bill-line">
            <span>EB Pass Credit</span>
            <span>{minus(price.ebPass)}</span>
          </div>
        )}
        {adjustments && price.wallet > 0 && (
          <div className="co-bill-line">
            <span>Wallet</span>
            <span>{minus(price.wallet)}</span>
          </div>
        )}
        <div className="co-row">
          <button type="button" className="co-taxes" aria-expanded={taxInfo} onClick={() => setTaxInfo((v) => !v)}>
            Taxes &amp; Charges
            <Icon name="icon-info-taxes.svg" />
          </button>
          <span className="co-bill-line">
            <span>{`₹${formatINR(price.taxes)}/-`}</span>
          </span>
        </div>
        {taxInfo && <p className="co-taxes-note">GST @ 5%, plus TCS @ 5% on international trips.</p>}
      </div>
      <img className="co-bill-rule" src={`${C}line14.svg`} alt="" aria-hidden />
      <div className="co-bill-total">
        <span>To Pay</span>
        <span>{`₹${formatINR(price.toPay)}/-`}</span>
      </div>
      {price.saved > 0 ? (
        <div className="co-saved">
          <Icon name="icon-celebrate.svg" size={24} />
          <strong>{`₹${formatINR(price.saved)}/-`}</strong>
          saved on this trip.
        </div>
      ) : (
        <span />
      )}
    </div>
  );
}

/** Bottom sheet opened from "View Price Break-Up" (Figma 11029:71619). */
export function BreakupSheet({ co }: { co: Checkout }) {
  return (
    <Sheet
      isOpen={co.breakupOpen}
      onClose={() => co.setBreakupOpen(false)}
      overlayClassName="co-sheet-overlay"
      panelClassName="co-sheet"
      ariaLabel="Price break-up"
      portal
    >
      <div className="co-sheet-head">
        <span>Price Break-up</span>
        <button type="button" className="co-sheet-close" aria-label="Close" onClick={() => co.setBreakupOpen(false)}>
          <Icon name="icon-close32.svg" size={32} />
        </button>
      </div>
      <BillSummary price={co.price} adjustments={co.step === "payment"} />
    </Sheet>
  );
}

/** Footer pinned to the bottom of the screen: trip tags, total, View Price
 *  Break-Up, primary CTA (Figma 11592:32675). It's `position: fixed` (not
 *  sticky — sticky inside the app's scroll container is unreliable on iOS
 *  Safari), with an in-flow spacer of its measured height so the last
 *  section can scroll clear of it. */
export function CtaBar({
  co,
  label,
  onClick,
  error,
  showButton = true,
  disabled = false,
}: {
  co: Checkout;
  label: string;
  onClick: () => void;
  error?: string;
  /** The primary button can wait until the user reaches a point in the page. */
  showButton?: boolean;
  disabled?: boolean;
}) {
  const n = co.selection.travellers;
  const hasService = co.price.lines.length > 0;
  const perPerson = (total: number) => Math.round(total / Math.max(1, n));
  const barRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(144);
  useEffect(() => {
    const el = barRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setHeight(Math.ceil(entry.target.getBoundingClientRect().height)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <>
      <div className="co-cta-spacer" style={{ height }} aria-hidden />
      <div className="co-cta" ref={barRef}>
        <div className="co-cta-tags">
          <Icon name="icon-your-trips.svg" />
          <span>{co.trip.tripName}</span>
          {co.trip.shortDateRange && (
            <>
              <img className="co-cta-dot" src={`${C}dot-purple.svg`} alt="" aria-hidden />
              <span>{co.trip.shortDateRange}</span>
            </>
          )}
          <img className="co-cta-dot" src={`${C}dot-purple.svg`} alt="" aria-hidden />
          <span>{`${n} ${n === 1 ? "Traveller" : "Travellers"} Added`}</span>
        </div>
        <div className="co-cta-bar">
          {/* Figma 12066:13926 — "Default" vs "service-selected". The bar shows
              the per-person amount so its "per person" label holds for any
              number of travellers; the full total is in the break-up. */}
          <div className="co-cta-amount">
            <div className="co-cta-price">
              {inr(hasService ? perPerson(co.price.toPay) : 0)}
              {hasService && co.price.listTotal > co.price.toPay && (
                <span className="co-strike">
                  <Icon name="icon-rupee-strike-12.svg" size={12} />
                  {formatINR(perPerson(co.price.listTotal))}/-
                </span>
              )}
            </div>
            <span className={`co-cta-sub${hasService ? "" : " co-cta-sub--empty"}`}>
              {hasService ? "per person" : "Select a service"}
            </span>
          </div>
          <button
            type="button"
            className="co-breakup-btn"
            disabled={!hasService}
            onClick={() => co.setBreakupOpen(true)}
          >
            <Icon name="icon-info-grey.svg" />
            View Price Break-Up
          </button>
        </div>
        {showButton && error && <p className="co-cta-error" role="alert">{error}</p>}
        {showButton && (
          <CtaButton className="co-cta-btn co-cta-btn--in" onClick={onClick} disabled={disabled}>
            {label}
          </CtaButton>
        )}
      </div>
    </>
  );
}

/** 16px square checkbox from the design (Flexible Cancellation). */
export function SmallCheck({ on }: { on: boolean }) {
  return on ? (
    <img src="/figma/booking/checkbox-checked.svg" width={16} height={16} alt="" aria-hidden />
  ) : (
    <span className="co-check" aria-hidden />
  );
}
