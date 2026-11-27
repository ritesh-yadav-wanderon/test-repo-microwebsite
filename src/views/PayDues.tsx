import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAppNav } from "@/hooks/useAppNav";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import PageSkeleton from "@/components/Skeleton";
import {
  getBookings,
  getBillItems,
  BOOKING_DEFAULTS,
  TOTAL_TRIP_COST,
} from "@/repositories";
import "./PayDues.css";

const A = "/figma/pay-dues/";
const TRIP_THUMB = "/figma/my-booking/trip-thumb.png";
const WALLET_ICON = "/figma/account/stat-wallet.png";
const BACK_DESKTOP = "/figma/desktop-account/icon-arrow-back.svg";
const BACK_MOBILE = "/figma/account/icon-arrow-back.svg";
const CHECKBOX_ON = "/figma/booking/checkbox-checked.svg";

/** WanderOn Wallet balance available for this payment (Figma 9419:21574). */
const WALLET_BALANCE = 500;
/** Smallest part-payment accepted (Figma 10071:42644). */
const MIN_TRANSACTION = 100000;

/** "7,95,116" -> 795116 */
function parseINR(v: string): number {
  return Number(String(v).replace(/[^\d]/g, "")) || 0;
}
/** 795116 -> "7,95,116" (Indian grouping) */
function formatINR(n: number): string {
  return n.toLocaleString("en-IN");
}

interface PayDuesProps {
  bookingRef: string;
}

/** Payments / Pay Pending Dues — Figma 7196:31721. */
export default function PayDues({ bookingRef }: PayDuesProps) {
  const { isLoggedIn, authReady } = useAuth();
  const nav = useAppNav();
  const isDesktop = useIsDesktop();

  const bookings = getBookings();
  const booking = bookings.find((b) => b.ref === bookingRef) ?? bookings[0];
  const billItems = getBillItems();
  const balanceDue = parseINR(booking.dueBalance);

  const [useWallet, setUseWallet] = useState(false);
  const walletUsed = useWallet ? Math.min(WALLET_BALANCE, balanceDue) : 0;
  const toPay = Math.max(balanceDue - walletUsed, 0);

  // The amount field follows To Pay until the traveller edits it.
  const [amountText, setAmountText] = useState<string | null>(null);
  const amount = amountText === null ? toPay : parseINR(amountText);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Below ₹1,00,000 only a full settlement of the remaining due is allowed.
  const minAllowed = Math.min(MIN_TRANSACTION, toPay);

  useEffect(() => {
    if (!authReady) return;
    if (!isLoggedIn) {
      window.dispatchEvent(
        new CustomEvent("wanderon:open-login", {
          detail: { redirectTo: `/bookings/${bookingRef}/pay` },
        })
      );
      nav.replace("/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isLoggedIn]);

  if (!authReady || !isLoggedIn) return <PageSkeleton variant="profile" />;

  const goBack = () => nav.push(`/bookings/${booking.ref}`);

  const onAmountChange = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, "").slice(0, 9);
    setAmountText(digits);
    setError(null);
    setConfirmed(null);
  };

  const onToggleWallet = () => {
    setUseWallet((v) => !v);
    setAmountText(null);
    setError(null);
    setConfirmed(null);
  };

  const onPay = () => {
    if (!amount) {
      setError("Please enter an amount to pay");
    } else if (amount > toPay) {
      setError(`Amount cannot exceed ₹${formatINR(toPay)}/-`);
    } else if (amount < minAllowed) {
      setError(`Minimum transaction amount is ₹${formatINR(minAllowed)}/-`);
    } else {
      setError(null);
      setConfirmed(amount);
      return;
    }
    setConfirmed(null);
    inputRef.current?.focus();
  };

  const [startDate, endDate] = booking.dateRange.split(" - ");
  const displayAmount = amountText === null ? formatINR(toPay) : amountText ? formatINR(amount) : "";

  const tripCard = (
    <section className="pdu-card pdu-trip">
      <div className="pdu-trip-top">
        <div className="pdu-trip-thumb">
          <img src={TRIP_THUMB} alt="" loading="lazy" />
        </div>
        <div className="pdu-trip-info">
          <h2 className="pdu-trip-title">{booking.tripTitle}</h2>
          <div className="pdu-trip-dur">
            <div className="pdu-trip-label">
              <img src="/figma/payments/icon-calendar.svg" width={16} height={16} alt="" aria-hidden />
              <span>Trip Duration:</span>
            </div>
            <div className="pdu-trip-row">
              <span>
                {startDate}
                {endDate ? ` - ${endDate}` : ""}
              </span>
              <span>{booking.durationLabel}</span>
            </div>
          </div>
          <div className="pdu-trip-places">
            <div className="pdu-trip-place">
              <div className="pdu-trip-label">
                <img src={`${A}icon-location.svg`} width={10} height={12} alt="" aria-hidden />
                <span>Pick Up</span>
              </div>
              <span className="pdu-trip-val">{booking.pickUp}</span>
            </div>
            <div className="pdu-trip-place pdu-trip-place--end">
              <div className="pdu-trip-label">
                <img src={`${A}icon-location.svg`} width={10} height={12} alt="" aria-hidden />
                <span>Drop</span>
              </div>
              <span className="pdu-trip-val">{booking.drop}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="pdu-cities">
        {BOOKING_DEFAULTS.cities.map((c, i) => (
          <span className="pdu-city" key={c}>
            {i > 0 && <img src={`${A}dot.svg`} width={3} height={3} alt="" aria-hidden />}
            <span>{c}</span>
          </span>
        ))}
      </div>
    </section>
  );

  const orderSummary = (
    <section className="pdu-card pdu-order">
      <div className="pdu-pill">
        <img src={`${A}icon-receipt.svg`} width={16} height={16} alt="" aria-hidden />
        <span>Order Summary</span>
      </div>
      <div className="pdu-order-body">
        <div className="pdu-lines">
          {billItems.map((it) => (
            <div className="pdu-line" key={it.label}>
              <span>{it.label}</span>
              <span>{it.value}</span>
            </div>
          ))}
        </div>
        <img className="pdu-dash" src={`${A}divider-left.svg`} alt="" aria-hidden />
        <div className="pdu-line">
          <span>Total Bill</span>
          <span>&#8377;{TOTAL_TRIP_COST}/-</span>
        </div>
        <img className="pdu-dash" src={`${A}divider-left.svg`} alt="" aria-hidden />
      </div>
      <div className="pdu-order-totals">
        <div className="pdu-line">
          <span>WanderOn Wallet Used</span>
          <span>{walletUsed ? `-₹${formatINR(walletUsed)}/-` : "₹0/-"}</span>
        </div>
        <div className="pdu-line pdu-line--strong">
          <span>Amount Paid:</span>
          <span>&#8377;{booking.amountPaid}/-</span>
        </div>
        <div className="pdu-line pdu-line--strong">
          <span>Balance Due:</span>
          <span>&#8377;{booking.dueBalance}/-</span>
        </div>
      </div>
    </section>
  );

  const paymentPanel = (
    <div className="pdu-pay">
      <section className="pdu-card pdu-summary">
        <div className="pdu-pill">
          <img src={`${A}icon-receipt.svg`} width={16} height={16} alt="" aria-hidden />
          <span>Payment Summary</span>
        </div>
        <div className="pdu-sum-block">
          <div className="pdu-sum-trip">
            <span className="pdu-sum-trip-name">{booking.tripTitle}</span>
            <span>&#8377;{booking.dueBalance}/-</span>
          </div>
          <img className="pdu-dash" src={`${A}divider-right.svg`} alt="" aria-hidden />
        </div>
        <div className="pdu-sum-block">
          <div className="pdu-line">
            <span>WanderOn Wallet</span>
            <span>{walletUsed ? `-₹${formatINR(walletUsed)}/-` : "₹0/-"}</span>
          </div>
          <img className="pdu-dash" src={`${A}divider-right.svg`} alt="" aria-hidden />
        </div>
        <div className="pdu-topay">
          <span className="pdu-topay-label">To Pay</span>
          <div className="pdu-topay-val">
            <span className="pdu-topay-amt">&#8377;{formatINR(toPay)}/-</span>
            <span className="pdu-topay-fee">+ Convenience fee</span>
          </div>
        </div>
      </section>

      <button
        type="button"
        className="pdu-wallet"
        role="checkbox"
        aria-checked={useWallet}
        onClick={onToggleWallet}
      >
        <span className="pdu-wallet-text">
          <span className="pdu-wallet-head">
            <span className="pdu-wallet-icon" aria-hidden>
              <img src={WALLET_ICON} alt="" />
            </span>
            <span>Use Wallet</span>
          </span>
          <span className="pdu-wallet-bal">Available Balance: &#8377;{WALLET_BALANCE}/-</span>
        </span>
        <span className="pdu-check" aria-hidden>
          {useWallet ? (
            <img className="pdu-check-on" src={CHECKBOX_ON} alt="" />
          ) : (
            <img src={`${A}checkbox.svg`} width={20} height={20} alt="" />
          )}
        </span>
      </button>

      <div className="pdu-amount-wrap">
        <div className={`pdu-field${error ? " pdu-field--error" : ""}`}>
          <label className="pdu-field-label" htmlFor="pdu-amount">
            Amount to Pay
          </label>
          <span className="pdu-field-rupee">&#8377;</span>
          <input
            id="pdu-amount"
            ref={inputRef}
            className="pdu-field-input"
            inputMode="numeric"
            value={displayAmount}
            onChange={(e) => onAmountChange(e.target.value)}
            aria-invalid={!!error}
            aria-describedby="pdu-amount-hint"
          />
          <button
            type="button"
            className="pdu-field-edit"
            aria-label="Edit amount"
            onClick={() => inputRef.current?.focus()}
          >
            <img src={`${A}icon-edit.svg`} width={24} height={24} alt="" aria-hidden />
          </button>
        </div>
        <p id="pdu-amount-hint" className="pdu-hint" role={error ? "alert" : undefined}>
          {error ? `*${error}` : `*Minimum transaction amount is ₹${formatINR(MIN_TRANSACTION)}/-`}
        </p>
        <button type="button" className="pdu-paynow" onClick={onPay}>
          Pay Now
        </button>
        {confirmed !== null && (
          <div className="pdu-confirm" role="status">
            Payment of &#8377;{formatINR(confirmed)}/- for booking {booking.ref} has been
            initiated. You&apos;ll receive a confirmation on WhatsApp and email shortly.
          </div>
        )}
      </div>
    </div>
  );

  if (isDesktop) {
    return (
      <div className="pdu-page pdu-page--desktop">
        <header className="pdu-dheader">
          <button type="button" className="pdu-dheader-inner" onClick={goBack}>
            <img src={BACK_DESKTOP} width={20.5} height={38} alt="" aria-hidden />
            <span>Payments / Pay Pending Dues</span>
          </button>
        </header>
        <div className="pdu-dbody">
          <div className="pdu-dcol pdu-dcol--left">
            {tripCard}
            {orderSummary}
          </div>
          <div className="pdu-dcol pdu-dcol--right">{paymentPanel}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="pdu-page pdu-page--mobile">
      <header className="pdu-mheader">
        <button type="button" className="pdu-mheader-left" onClick={goBack} aria-label="Go back">
          <img src={BACK_MOBILE} width={24} height={24} alt="" aria-hidden />
          <span className="pdu-mheader-title">Pay Pending Dues</span>
        </button>
      </header>
      <div className="pdu-mbody">
        {tripCard}
        {orderSummary}
        {paymentPanel}
      </div>
    </div>
  );
}
