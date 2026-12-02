import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Sheet from "@/components/ui/Sheet";
import CtaButton from "@/components/ui/CtaButton";
import {
  formatINR,
  type Checkout,
  type CheckoutStep,
} from "@/hooks/useCheckout";
import type { CheckoutPricing } from "@/repositories";

export const C = "/figma/checkout/";

/** Decorative image: fixed intrinsic size from the design. */
export function Icon({
  name,
  size = 16,
  w,
  h,
}: {
  name: string;
  size?: number;
  w?: number;
  h?: number;
}) {
  return (
    <img
      src={`${C}${name}`}
      width={w ?? size}
      height={h ?? size}
      alt=""
      aria-hidden
    />
  );
}

export const inr = (n: number) => `₹ ${formatINR(n)}/-`;

/** Desktop checkout (≥1024px, Figma 11630:13463 / 11029:73692 / 11029:73967)
 *  renders the same steps in a two-column page; the summary + CTA each step
 *  renders goes into the right-hand column (`aside`). */
const LayoutCtx = createContext<{
  desktop: boolean;
  aside: HTMLElement | null;
}>({ desktop: false, aside: null });
export const CheckoutLayoutProvider = LayoutCtx.Provider;
export const useCheckoutLayout = () => useContext(LayoutCtx);

/** Renders its children into the desktop right-hand column. */
export function DesktopAside({ children }: { children: ReactNode }) {
  const { aside } = useCheckoutLayout();
  return aside ? createPortal(children, aside) : null;
}

function StepsNav({ current }: { current: number }) {
  return (
    <nav className="co-steps" aria-label="Booking steps">
      <ol
        className="co-steps-row"
        style={{ listStyle: "none", margin: 0, padding: 0 }}
      >
        {STEPS.map((s, i) => {
          const state =
            i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li
              key={s.key}
              className={`co-step co-step--${state}`}
              aria-current={state === "current" ? "step" : undefined}
            >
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
          <span
            className={`co-step-bar${current >= 1 ? " co-step-bar--done" : ""}`}
          />
          <span
            className={`co-step-bar${current >= 2 ? " co-step-bar--done" : ""}`}
          />
        </li>
      </ol>
    </nav>
  );
}

const STEPS: { key: CheckoutStep; label: string }[] = [
  { key: "services", label: "Services" },
  { key: "travellers", label: "Traveller Details" },
  { key: "payment", label: "Payment" },
];

/** Top bar + Services / Traveller Details / Payment progress (Figma 11029:70449). */
export function CheckoutTop({
  step,
  onBack,
}: {
  step: CheckoutStep;
  onBack: () => void;
}) {
  const current = STEPS.findIndex((s) => s.key === step);
  const { desktop } = useCheckoutLayout();
  if (desktop && step !== "payment") {
    // Desktop: back arrow, title and the step indicator on one bar.
    return (
      <header className="co-top co-dtop">
        <button
          type="button"
          className="co-back co-back--long"
          aria-label="Back"
          onClick={onBack}
        >
          <img
            src={`${C}arrow-back-long.svg`}
            width={20.5}
            height={38}
            alt=""
            aria-hidden
          />
        </button>
        <h1 className="co-dtop-title">Booking Details</h1>
        <StepsNav current={current} />
      </header>
    );
  }
  if (step === "payment") {
    return (
      <header className={`co-top${desktop ? " co-dtop co-dtop--pay" : ""}`}>
        <div className="co-bar">
          <div className="co-bar-left">
            <button
              type="button"
              className="co-back"
              aria-label="Back"
              onClick={onBack}
            >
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
  // Only the top bar is sticky; the step indicator scrolls with the page.
  return (
    <>
      <header className="co-top">
        <div className="co-bar">
          <div className="co-bar-left">
            <button
              type="button"
              className="co-back"
              aria-label="Back"
              onClick={onBack}
            >
              <Icon name="icon-arrow-back.svg" size={24} />
            </button>
            <div className="co-bar-title">
              <h1>Booking Details</h1>
            </div>
          </div>
        </div>
      </header>
      <StepsNav current={current} />
    </>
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
        <span
          className={`co-caret${open ? "" : " co-caret--closed"}`}
          aria-hidden
        >
          <Icon name="icon-caret.svg" size={24} />
        </span>
      )}
    </>
  );
  const cls = `co-head${compact ? " co-head--compact" : ""}`;
  return onToggle ? (
    <button
      type="button"
      className={cls}
      aria-expanded={open}
      onClick={onToggle}
    >
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Yellow hanging hint under a section head; turns red for an error. */
export function HintTag({
  children,
  error,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return (
    <div className="co-tag-wrap">
      <span
        className={`co-tag${error ? " co-tag--error" : ""}`}
        role={error ? "alert" : undefined}
      >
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
  const text = unit
    ? `${value} ${value === 1 ? unit[0] : unit[1]}`
    : String(value);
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
      <span
        className={`co-qty-val${value > 0 ? " co-qty-val--on" : ""}`}
        aria-live="polite"
      >
        {text}
      </span>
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
export function BillSummary({
  price,
  adjustments,
  note,
  showSaved = true,
  large,
}: {
  price: CheckoutPricing;
  adjustments?: boolean;
  /** Orange note under To Pay (desktop: "Add vouchers and wallet money…"). */
  note?: string;
  /** The "₹X saved on this trip." strip at the bottom. */
  showSaved?: boolean;
  /** Desktop Payment: 16px heading and To Pay (Figma 12080:16105). */
  large?: boolean;
}) {
  const [taxInfo, setTaxInfo] = useState(false);
  const minus = (n: number) => `-₹${formatINR(n)}/-`;
  return (
    <div className={`co-bill${large ? " co-bill--large" : ""}`}>
      <div className="co-bill-head">
        <Icon name="icon-receipt.svg" size={large ? 20 : 16} />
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
      <img
        className="co-bill-rule"
        src={`${C}line-dashed13.svg`}
        alt=""
        aria-hidden
      />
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
          <button
            type="button"
            className="co-taxes"
            aria-haspopup="dialog"
            onClick={() => setTaxInfo((v) => !v)}
          >
            Taxes &amp; Charges
            <Icon name="icon-info-taxes.svg" />
          </button>
          <span className="co-bill-line">
            <span>{`₹${formatINR(price.taxes)}/-`}</span>
          </span>
        </div>
      </div>
      <TaxesSheet
        price={price}
        open={taxInfo}
        onClose={() => setTaxInfo(false)}
      />
      <img className="co-bill-rule" src={`${C}line14.svg`} alt="" aria-hidden />
      <div className="co-bill-total">
        <span>To Pay</span>
        <span>{`₹${formatINR(price.toPay)}/-`}</span>
      </div>
      {note && <p className="co-bill-note">{note}</p>}
      {showSaved &&
        (price.saved > 0 ? <SavedStrip saved={price.saved} /> : <span />)}
    </div>
  );
}

/** "🥳 ₹X/- saved on this trip." (Figma Component 169). */
export function SavedStrip({ saved }: { saved: number }) {
  return (
    <div className="co-saved">
      <Icon name="icon-celebrate.svg" size={24} />
      <strong>{`₹${formatINR(saved)}/-`}</strong>
      saved on this trip.
    </div>
  );
}

/** "Taxes & Charges Breakdown" sheet (Figma 11029:72015): GST and, on
 *  international trips, TCS with its explainer. */
function TaxesSheet({
  price,
  open,
  onClose,
}: {
  price: CheckoutPricing;
  open: boolean;
  onClose: () => void;
}) {
  const amt = (n: number) => `₹${formatINR(n)}/-`;
  return (
    <Sheet
      isOpen={open}
      onClose={onClose}
      overlayClassName="co-sheet-overlay"
      panelClassName="co-sheet co-tax-sheet"
      ariaLabel="Taxes & Charges Breakdown"
      portal
    >
      <div className="co-sheet-head co-tax-head">
        <span>Taxes &amp; Charges Breakdown</span>
        <button
          type="button"
          className="co-sheet-close"
          aria-label="Close"
          onClick={onClose}
        >
          <Icon name="icon-close32.svg" size={24} />
        </button>
      </div>
      <div className="co-tax-rows">
        <div className="co-tax-row">
          <span>GST (Gov. Taxes) @ 5%</span>
          <span>{amt(price.gst)}</span>
        </div>
        {price.tcs > 0 && (
          <div className="co-tax-row">
            <span>TCS @ 5%</span>
            <span>{amt(price.tcs)}</span>
          </div>
        )}
      </div>
      {price.tcs > 0 && (
        <>
          <div className="co-strip co-tax-strip" />
          <div className="co-tax-info">
            <h3>TCS:</h3>
            <p>
              TCS is a refundable tax under Indian law, claimable when filing
              ITR.
            </p>
            <p>Rates: 5% up to ₹10L, 20% beyond in a financial year.</p>
            <p>
              A separate declaration will be undertaken if foreign spending
              exceeds ₹10L in the current FY.
            </p>
          </div>
        </>
      )}
    </Sheet>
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
        <button
          type="button"
          className="co-sheet-close"
          aria-label="Close"
          onClick={() => co.setBreakupOpen(false)}
        >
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
  hint,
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
  /** Disclaimer shown above a disabled button (why it can't be pressed yet). */
  hint?: string | null;
}) {
  const n = co.selection.travellers;
  const hasService = co.price.lines.length > 0;
  const perPerson = (total: number) => Math.round(total / Math.max(1, n));
  const { desktop } = useCheckoutLayout();
  const barRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(144);
  useEffect(() => {
    const el = barRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) =>
      setHeight(Math.ceil(entry.target.getBoundingClientRect().height)),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const tags = (
    <div className="co-cta-tags">
      <Icon name="icon-your-trips.svg" />
      <span>{co.trip.tripName}</span>
      {co.trip.shortDateRange && (
        <>
          <img
            className="co-cta-dot"
            src={`${C}dot-purple.svg`}
            alt=""
            aria-hidden
          />
          <span>{co.trip.shortDateRange}</span>
        </>
      )}
      <img
        className="co-cta-dot"
        src={`${C}dot-purple.svg`}
        alt=""
        aria-hidden
      />
      <span>{`${n} ${n === 1 ? "Traveller" : "Travellers"}${desktop ? "" : " Added"}`}</span>
    </div>
  );
  const amount = (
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
  );
  const notice = (
    <>
      {error && (
        <p className="co-cta-error" role="alert">
          {error}
        </p>
      )}
      {disabled && !error && hint && (
        <p className="co-cta-hint" role="status">
          <Icon name="icon-info-grey.svg" />
          {hint}
        </p>
      )}
    </>
  );

  // Desktop (Figma 12080:16574): bill summary, trip tags, price + CTA and the
  // savings strip in the sticky right-hand card. The button is always shown.
  if (desktop) {
    return (
      <DesktopAside>
        <div className="co-dsum">
          <BillSummary
            price={co.price}
            showSaved={false}
            note="Add vouchers and wallet money at payments page."
          />
          <div className="co-dsum-cta">
            {tags}
            <div className="co-dsum-bar">
              {hasService && amount}
              <CtaButton
                className="co-cta-btn"
                onClick={onClick}
                disabled={disabled}
              >
                {label}
              </CtaButton>
            </div>
            {notice}
          </div>
          {co.price.saved > 0 && <SavedStrip saved={co.price.saved} />}
        </div>
      </DesktopAside>
    );
  }

  return (
    <>
      <div className="co-cta-spacer" style={{ height }} aria-hidden />
      <div className="co-cta" ref={barRef}>
        {tags}
        {/* Figma 12066:13926: the price row appears once at least one
            service is selected (no "₹ 0/-" placeholder). It shows the
            per-person amount; the full total is in the break-up. */}
        {hasService && (
          <div className="co-cta-bar">
            {amount}
            <button
              type="button"
              className="co-breakup-btn"
              onClick={() => co.setBreakupOpen(true)}
            >
              <Icon name="icon-info-grey.svg" />
              View Price Break-Up
            </button>
          </div>
        )}
        {showButton && notice}
        {showButton && (
          <CtaButton
            className="co-cta-btn co-cta-btn--in"
            onClick={onClick}
            disabled={disabled}
          >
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
    <img
      src="/figma/booking/checkbox-checked.svg"
      width={16}
      height={16}
      alt=""
      aria-hidden
    />
  ) : (
    <span className="co-check" aria-hidden />
  );
}
