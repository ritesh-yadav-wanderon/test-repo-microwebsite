import { useState, type ReactNode } from "react";
import AppLink from "@/components/ui/AppLink";
import CtaButton from "@/components/ui/CtaButton";
import { formatINR, type Checkout, type PayOption } from "@/hooks/useCheckout";
import { CHECKOUT_COUPONS, EB_PASS_CREDIT, GST_STATES, WALLET_BALANCE } from "@/repositories";
import { BillSummary, C, Icon } from "./parts";

const COUNTRY_CODES = ["+91", "+977", "+975", "+94", "+880", "+1", "+44", "+971"];
const CC_LABEL: Record<string, string> = {
  "+91": "IN +91", "+977": "NP +977", "+975": "BT +975", "+94": "LK +94",
  "+880": "BD +880", "+1": "US +1", "+44": "UK +44", "+971": "AE +971",
};

/** Outlined field with the label notched into the border (Figma 11707:33304). */
function Field({
  label,
  error,
  strongLabel,
  children,
  trailing,
}: {
  label: string;
  error?: string;
  strongLabel?: boolean;
  children: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <div className={`co-field${error ? " co-field--error" : ""}`}>
      <div className="co-field-box">
        {children}
        {trailing}
      </div>
      <span className={`co-field-label${strongLabel ? " co-field-label--strong" : ""}`}>{label}</span>
      {error && <p className="co-field-err">{error}</p>}
    </div>
  );
}

const Caret = () => <Icon name="icon-arrow-drop.svg" size={24} />;

function CouponCard({ co }: { co: Checkout }) {
  const [more, setMore] = useState(false);
  const featured = CHECKOUT_COUPONS[0];
  const others = CHECKOUT_COUPONS.slice(1);
  const applied = co.couponCode;
  const toggle = (code: string) => co.setCouponCode(applied === code ? null : code);
  return (
    <div className="co-coupon">
      <div className="co-coupon-row">
        <Icon name="percent-discount.svg" size={20} />
        <div className="co-coupon-text">
          <span>{`Congrats! You unlocked discount worth ₹ ${featured.amount}/-`}</span>
          <span className="co-code">{featured.code}</span>
        </div>
        <button type="button" className="co-outline-btn" onClick={() => toggle(featured.code)}>
          {applied === featured.code ? "Remove" : "Apply"}
        </button>
      </div>
      {others.length > 0 && (
        <button type="button" className="co-link" aria-expanded={more} onClick={() => setMore((v) => !v)}>
          {more ? "Hide coupons" : `View all coupons +${others.length}more`}
        </button>
      )}
      {more && (
        <div className="co-coupon-more">
          {others.map((c) => (
            <div className="co-row" key={c.code}>
              <span>
                <span className="co-code">{c.code}</span> — ₹{formatINR(c.amount)}/- off
              </span>
              <button type="button" className="co-outline-btn" onClick={() => toggle(c.code)}>
                {applied === c.code ? "Remove" : "Apply"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PayOptionCard({
  co,
  option,
  title,
  subtitle,
  amount,
}: {
  co: Checkout;
  option: PayOption;
  title: string;
  subtitle: string;
  amount: number;
}) {
  const selected = co.payOption === option;
  if (selected) {
    return (
      <div className="co-payopt">
        <div className="co-payopt-head" role="radio" aria-checked>
          <span className="co-payopt-radio">
            <Icon name="radio-on.svg" />
          </span>
          <span className="co-payopt-text">
            <strong>{title}</strong>
            <span>{subtitle}</span>
          </span>
        </div>
        <CtaButton className="co-pay-btn" onClick={co.pay} disabled={co.paying}>
          {co.paying ? "Processing…" : `Pay ₹${formatINR(amount)}`}
        </CtaButton>
      </div>
    );
  }
  return (
    <button type="button" className="co-payopt-collapsed" role="radio" aria-checked={false} onClick={() => co.setPayOption(option)}>
      <span className="co-payopt-inner">
        <span className="co-payopt-head">
          <span className="co-payopt-radio">
            <Icon name="radio-off.svg" />
          </span>
          <span className="co-payopt-text">
            <strong>{title}</strong>
            <span>{subtitle}</span>
          </span>
          <Caret />
        </span>
      </span>
      {option === "book" && (
        <span className="co-payopt-perks">
          No hidden charges
          <img src={`${C}dot-green.svg`} width={2} height={2} alt="" aria-hidden />
          No card required
        </span>
      )}
    </button>
  );
}

/** Step 3 — Payment (Figma 11029:71675). */
export default function PaymentStep({ co }: { co: Checkout }) {
  const b = co.billing;
  const p = co.price;
  const canPayToBook = p.advance > 0 && p.advance < p.toPay;
  const phoneOk = /^\d{10}$/.test(b.phone.replace(/\D/g, "").slice(-10));

  return (
    <>
      <h2 className="co-pay-title">Billing Details</h2>
      <div className="co-billing">
        <div className="co-fields">
          <Field label="Name" error={b.errors.name}>
            <select
              required
              aria-label="Billing name"
              value={b.name}
              onChange={(e) => b.setName(e.target.value)}
            >
              <option value="" disabled hidden>
                Select name
              </option>
              {Array.from(new Set([...b.nameOptions, b.name].filter(Boolean))).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <Caret />
          </Field>
          <Field label="Email address (Primary Traveller)*" error={b.errors.email}>
            <input
              type="email"
              inputMode="email"
              aria-label="Email address"
              value={b.email}
              onChange={(e) => b.setEmail(e.target.value)}
            />
          </Field>
          <div className="co-phone">
            <Field label="Country Code">
              <select aria-label="Country code" defaultValue="+91">
                {COUNTRY_CODES.map((c) => (
                  <option key={c} value={c}>
                    {CC_LABEL[c]}
                  </option>
                ))}
              </select>
              <Caret />
            </Field>
            <Field
              label="WhatsApp Number*"
              error={b.errors.phone}
              trailing={phoneOk ? <img src={`${C}verified.svg`} width={16} height={16} alt="Valid number" /> : undefined}
            >
              <input
                inputMode="tel"
                aria-label="WhatsApp number"
                value={b.phone}
                onChange={(e) => b.setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                style={{ flex: "0 1 auto", width: `${Math.max(10, b.phone.length + 1)}ch` }}
              />
            </Field>
          </div>
          <Field label="GST State*" strongLabel error={b.errors.gstState}>
            <select required aria-label="GST state" value={b.gstState} onChange={(e) => b.setGstState(e.target.value)}>
              <option value="" disabled hidden>
                Select state
              </option>
              {GST_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <Caret />
          </Field>
          <p className="co-hint-row">
            <Icon name="icon-info-13.svg" size={13.33} />
            Address is required for invoice generation.
          </p>
        </div>
        <div className={`co-agree${co.agreeError ? " co-agree--error" : ""}`}>
          <button
            type="button"
            className="co-agree-box"
            role="checkbox"
            aria-checked={co.agreed}
            aria-label="I agree to the terms"
            onClick={() => co.setAgreed(!co.agreed)}
          >
            <img
              src={co.agreed ? "/figma/booking/checkbox-checked.svg" : `${C}checkbox.svg`}
              width={20}
              height={20}
              alt=""
              aria-hidden
            />
          </button>
          <p className="co-agree-text">
            I agree to the <AppLink to="/legal">Payment Terms</AppLink>, <AppLink to="/legal">Cancellation Policy</AppLink>, General{" "}
            <AppLink to="/legal">Terms &amp; Conditions</AppLink>, and <AppLink to="/legal">Privacy Policy</AppLink>.
          </p>
        </div>
      </div>

      <div className="co-pay-stack">
        <div className="co-strip" />
        <CouponCard co={co} />

        <div className="co-coupon">
          <div className="co-coupon-row">
            <Icon name="percent-discount.svg" size={20} />
            <div className="co-coupon-text">
              <span>{`Congrats! You unlocked EB Pass credit worth ₹ ${EB_PASS_CREDIT.amount}/-`}</span>
              <span className="co-code">{EB_PASS_CREDIT.code}</span>
            </div>
            <button type="button" className="co-outline-btn" onClick={() => co.setEbRedeemed(!co.ebRedeemed)}>
              {co.ebRedeemed ? "Remove" : "Redeem"}
            </button>
          </div>
        </div>

        <button
          type="button"
          className="co-wallet"
          role="checkbox"
          aria-checked={co.useWallet}
          onClick={() => co.setUseWallet(!co.useWallet)}
        >
          <span>
            <span className="co-wallet-title">
              <img src={`${C}wallet.png`} width={20} height={20} alt="" aria-hidden />
              Use Wallet
            </span>
            <span className="co-wallet-bal" style={{ display: "block" }}>
              {`Available Balance: ₹${formatINR(WALLET_BALANCE)}/-`}
            </span>
          </span>
          <img
            src={co.useWallet ? "/figma/booking/checkbox-checked.svg" : `${C}checkbox.svg`}
            width={20}
            height={20}
            alt=""
            aria-hidden
          />
        </button>

        <BillSummary price={p} adjustments />

        <div className="co-payopts" role="radiogroup" aria-label="Payment option">
          <PayOptionCard co={co} option="full" title="Pay In Full" subtitle="One time payment" amount={p.toPay} />
          {canPayToBook && (
            <PayOptionCard
              co={co}
              option="book"
              title="Pay to Book"
              subtitle={`Pay ₹${formatINR(p.advance)}/- non-refundable to book. Pay remaining amount later.`}
              amount={p.advance}
            />
          )}
        </div>
        {co.payError && <p className="co-pay-error" role="alert">{co.payError}</p>}
        {(co.agreeError || Object.values(b.errors).some(Boolean)) && (
          <p className="co-pay-error" role="alert">
            {co.agreeError ? "Please accept the terms to continue." : "Please complete the billing details above."}
          </p>
        )}
      </div>
    </>
  );
}
