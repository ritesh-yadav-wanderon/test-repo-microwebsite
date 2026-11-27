import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAppNav } from "@/hooks/useAppNav";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import PageSkeleton from "@/components/Skeleton";
import MobileAccountHeader from "@/components/MobileAccountHeader";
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
const CHECKBOX_ON = "/figma/booking/checkbox-checked.svg";
/** Mobile-only assets (Figma 10079:22045). */
const MF = "/figma/m-forms/";
const ROUTE_LINE = "/figma/m-bookings/dash-line.svg";
const END_HEART = "/figma/event/footer-heart.svg";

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

/** Payments / Pay Pending Dues — desktop Figma 7196:31721, mobile 10079:22045. */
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

  const paymentSummary = (dash: string) => (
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
          <img className="pdu-dash" src={dash} alt="" aria-hidden />
        </div>
        <div className="pdu-sum-block">
          <div className="pdu-line">
            <span>WanderOn Wallet</span>
            <span>{walletUsed ? `-₹${formatINR(walletUsed)}/-` : "₹0/-"}</span>
          </div>
          <img className="pdu-dash" src={dash} alt="" aria-hidden />
        </div>
        <div className="pdu-topay">
          <span className="pdu-topay-label">To Pay</span>
          <div className="pdu-topay-val">
            <span className="pdu-topay-amt">&#8377;{formatINR(toPay)}/-</span>
            <span className="pdu-topay-fee">+ Convenience fee</span>
          </div>
        </div>
      </section>
  );

  const walletToggle = (checkedIcon: string) => (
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
            <img className="pdu-check-on" src={checkedIcon} alt="" />
          ) : (
            <img src={`${A}checkbox.svg`} width={20} height={20} alt="" />
          )}
        </span>
      </button>
  );

  const confirmation =
    confirmed !== null ? (
      <div className="pdu-confirm" role="status">
        Payment of &#8377;{formatINR(confirmed)}/- for booking {booking.ref} has been
        initiated. You&apos;ll receive a confirmation on WhatsApp and email shortly.
      </div>
    ) : null;

  const hint = (
    <p id="pdu-amount-hint" className="pdu-hint" role={error ? "alert" : undefined}>
      {error ? `*${error}` : `*Minimum transaction amount is ₹${formatINR(MIN_TRANSACTION)}/-`}
    </p>
  );

  const paymentPanel = (
    <div className="pdu-pay">
      {paymentSummary(`${A}divider-right.svg`)}
      {walletToggle(CHECKBOX_ON)}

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
        {hint}
        <button type="button" className="pdu-paynow" onClick={onPay}>
          Pay Now
        </button>
        {confirmation}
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

  // ── Mobile (Figma 10079:22045) ──
  return (
    <div className="pdu-page pdu-page--mobile">
      <MobileAccountHeader title="Payments / Pending Dues" right="close" onBack={goBack} onClose={goBack} />
      <div className="pdm-body">
        <section className="pdm-trip">
          <div className="pdm-trip-img">
            <img src={TRIP_THUMB} alt="" />
          </div>
          <div className="pdm-trip-info">
            <h2 className="pdm-trip-title">{booking.tripTitle}</h2>
            <div className="pdm-route">
              <div className="pdm-route-ends">
                <span className="pdm-route-end">
                  <img src={`${A}icon-location.svg`} width={10} height={12} alt="" aria-hidden />
                  Pick Up
                </span>
                <img className="pdm-route-line" src={ROUTE_LINE} width={240} height={1} alt="" aria-hidden />
                <span className="pdm-route-end">
                  <img src={`${A}icon-location.svg`} width={10} height={12} alt="" aria-hidden />
                  Drop
                </span>
                <span className="pdm-route-dur">{booking.durationLabel}</span>
              </div>
              <div className="pdm-route-places">
                <div className="pdm-route-place">
                  <span className="pdm-route-name">{booking.pickUp}</span>
                  <span className="pdm-route-date">{startDate}</span>
                </div>
                <div className="pdm-route-place pdm-route-place--end">
                  <span className="pdm-route-name">{booking.drop}</span>
                  <span className="pdm-route-date">{endDate}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="pdm-cities">
            {BOOKING_DEFAULTS.cities.map((c, i) => (
              <span className="pdu-city" key={c}>
                {i > 0 && <img src={`${A}dot.svg`} width={3} height={3} alt="" aria-hidden />}
                <span>{c}</span>
              </span>
            ))}
          </div>
        </section>

        {walletToggle(`${MF}checkbox-checked.svg`)}
        {paymentSummary(`${MF}summary-dash.svg`)}

        <div className="pdm-end" aria-hidden>
          <img src={END_HEART} width={40} height={40} alt="" />
          <p className="pdm-end-line pdm-end-line--first">Life&apos;s a Trip,</p>
          <p className="pdm-end-line">Let&apos;s Make Yours Epic!</p>
        </div>
      </div>

      <div className="pdm-cta">
        {confirmation}
        <div className={`pdm-field${error ? " pdm-field--error" : ""}`}>
          <label className="pdm-field-label" htmlFor="pdu-amount">
            Pay Due Amount
          </label>
          <div className="pdm-field-row">
            <span className="pdm-field-amt">
              <span>&#8377;</span>
              <input
                id="pdu-amount"
                ref={inputRef}
                className="pdm-field-input"
                inputMode="numeric"
                value={displayAmount}
                onChange={(e) => onAmountChange(e.target.value)}
                aria-invalid={!!error}
                aria-describedby="pdu-amount-hint"
              />
              <span>/-</span>
            </span>
            <button
              type="button"
              className="pdm-field-edit"
              aria-label="Edit amount"
              onClick={() => inputRef.current?.focus()}
            >
              <img src={`${MF}icon-edit.svg`} width={18} height={18} alt="" aria-hidden />
            </button>
          </div>
        </div>
        {hint}
        <button type="button" className="pdu-paynow pdm-paynow" onClick={onPay}>
          Pay Now
        </button>
      </div>
    </div>
  );
}
