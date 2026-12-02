import { useState, type ReactNode } from "react";
import AppLink from "@/components/ui/AppLink";
import CtaButton from "@/components/ui/CtaButton";
import { formatINR, type Checkout } from "@/hooks/useCheckout";
import Sheet from "@/components/ui/Sheet";
import OtpBoxes from "@/components/ui/OtpBoxes";
import { GST_STATES, WALLET_BALANCE, verifyVoucher, type CheckoutCoupon } from "@/repositories";
import { BillSummary, C, DesktopAside, Icon, useCheckoutLayout } from "./parts";

const COUNTRY_CODES = ["+91", "+977", "+975", "+94", "+880", "+1", "+44", "+971"];
const CC_LABEL: Record<string, string> = {
  "+91": "IN +91",
  "+977": "NP +977",
  "+975": "BT +975",
  "+94": "LK +94",
  "+880": "BD +880",
  "+1": "US +1",
  "+44": "UK +44",
  "+971": "AE +971",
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

type OfferKind = "coupon" | "eb";

/** "Apply"/"Redeem" (outlined blue) ↔ "Remove" (red text) — Figma 10119:23330. */
function OfferButton({ applied, verb, onClick }: { applied: boolean; verb: string; onClick: () => void }) {
  return (
    <button type="button" className={applied ? "co-offer-remove" : "co-outline-btn"} onClick={onClick}>
      {applied ? "Remove" : verb}
    </button>
  );
}

/** One offer row: icon, title (+ note), code tag, action. */
function OfferRow({
  offer,
  headline,
  applied,
  verb,
  onToggle,
}: {
  offer: CheckoutCoupon;
  headline: string;
  applied: boolean;
  verb: string;
  onToggle: () => void;
}) {
  return (
    <div className="co-offer-row">
      <Icon name="percent-discount.svg" size={20} />
      <div className="co-offer-text">
        <span className="co-offer-title">{headline}</span>
        {offer.note && <span className="co-offer-note">{offer.note}</span>}
        <span className="co-code">{offer.code}</span>
      </div>
      <OfferButton applied={applied} verb={verb} onClick={onToggle} />
    </div>
  );
}

/** Coupons (Figma 10119:23330) and Early Bird vouchers (Figma 11835:16483)
 *  cards: the applied offer, else the featured one, plus "View all …". */
/** Which sheet / in-page panel is open: coupons, Early Bird vouchers or
 *  Add Vouchers. */
type PanelKind = OfferKind | "add";
const PANEL_TITLE: Record<PanelKind, string> = { coupon: "Coupons", eb: "Early Bird Vouchers", add: "Add Vouchers" };

/** Coupons (Figma 10119:23330) and Early Bird vouchers (Figma 11835:16483)
 *  cards: the applied offer, else the featured one, plus "View all …". */
function OfferCard({
  kind,
  co,
  onViewAll,
  expandable,
}: {
  kind: OfferKind;
  co: Checkout;
  onViewAll: () => void;
  /** Desktop: "View all …" expands the full list inside the card. */
  expandable?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const list = co.vouchers[kind];
  const appliedCode = kind === "coupon" ? co.couponCode : co.ebCode;
  const setCode = kind === "coupon" ? co.setCouponCode : co.setEbCode;
  if (list.length === 0) return null;
  const shown = list.find((c) => c.code === appliedCode) ?? list[0];
  const applied = appliedCode === shown.code;
  const more = list.length - 1;
  const link =
    kind === "coupon"
      ? `View all coupons${more > 0 ? ` +${more}more` : ""}`
      : `View all early bird passes${!applied && more > 0 ? ` +${more}more` : ""}`;
  if (expandable && expanded) {
    return (
      <ExpandedPanel kind={kind} onCollapse={() => setExpanded(false)}>
        <OfferPanel kind={kind} co={co} onDone={() => setExpanded(false)} />
      </ExpandedPanel>
    );
  }
  return (
    <div className={`co-coupon co-coupon--${kind}`}>
      <OfferRow
        offer={shown}
        headline={kind === "coupon" ? `Congrats! You unlocked discount worth ₹ ${shown.amount}/-` : shown.title}
        applied={applied}
        verb={kind === "coupon" ? "Apply" : "Redeem"}
        onToggle={() => setCode(applied ? null : shown.code)}
      />
      <button
        type="button"
        className="co-link"
        aria-expanded={expandable ? false : undefined}
        onClick={expandable ? () => setExpanded(true) : onViewAll}
      >
        {link}
      </button>
    </div>
  );
}

/** Desktop: a sheet's contents opened inside the page. */
function ExpandedPanel({
  kind,
  onCollapse,
  children,
}: {
  kind: PanelKind;
  onCollapse: () => void;
  children: ReactNode;
}) {
  return (
    <div className={`co-coupon co-coupon--${kind} co-coupon--open`}>
      <div className="co-coupon-head">
        <span>{PANEL_TITLE[kind]}</span>
        <button type="button" className="co-link" aria-expanded onClick={onCollapse}>
          Show less
        </button>
      </div>
      {children}
    </div>
  );
}

/** "Add Vouchers" row (Figma 12111:36882): adds any voucher with its PIN —
 *  also how an account without Early Bird vouchers gets one. */
function AddVouchersButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="co-add-vouchers" aria-haspopup="dialog" onClick={onClick}>
      Add Vouchers
      <span className="co-add-vouchers-arrow" aria-hidden>
        <Icon name="icon-arrow-drop.svg" size={24} />
      </span>
    </button>
  );
}

/** Voucher code + 4-digit PIN + Redeem (Figma 11707:33426, 12111:37039).
 *  A voucher already linked to the account applies straight away; any other
 *  is verified with its PIN, linked to the account, then applied. `only`
 *  limits it to Early Bird vouchers. */
function VoucherRedeemForm({ co, only, onDone }: { co: Checkout; only?: OfferKind; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [pin, setPin] = useState(["", "", "", ""]);
  const [error, setError] = useState<{ field: "code" | "pin"; text: string } | null>(null);
  const apply = (kind: OfferKind, voucherCode: string) =>
    (kind === "eb" ? co.setEbCode : co.setCouponCode)(voucherCode);

  const redeem = () => {
    const c = code.trim().toUpperCase();
    const kinds: OfferKind[] = only ? [only] : ["eb", "coupon"];
    const linkedKind = kinds.find((k) => co.vouchers[k].some((v) => v.code === c));
    if (c && linkedKind) {
      apply(linkedKind, c);
      onDone();
      return;
    }
    const check = verifyVoucher(c, pin.join(""), only);
    if (!check.ok) {
      setError({ field: check.field, text: check.error });
      return;
    }
    co.vouchers.link(check.voucher.kind, check.voucher);
    apply(check.voucher.kind, check.voucher.code);
    onDone();
  };

  return (
    <form
      className="co-voucher-form"
      onSubmit={(e) => {
        e.preventDefault();
        redeem();
      }}
    >
      <input
        className={`co-voucher-code${error?.field === "code" ? " co-voucher-code--error" : ""}`}
        aria-label="Voucher code"
        placeholder="Enter Voucher Code"
        autoComplete="off"
        value={code}
        onChange={(e) => {
          setCode(e.target.value.toUpperCase());
          setError(null);
        }}
      />
      <OtpBoxes
        value={pin}
        label="Voucher PIN digit"
        className="co-pin-box"
        groupClassName="co-pin-boxes"
        error={error?.field === "pin"}
        onChange={(next) => {
          setPin(next);
          setError(null);
        }}
      />
      {error && (
        <p className="co-code-err co-voucher-err" role="alert">
          {error.text}
        </p>
      )}
      <CtaButton type="submit" className="co-redeem-btn">
        Redeem
      </CtaButton>
    </form>
  );
}

/** Code entry + every offer of a kind (Figma 11616:10008 coupons; Early Bird
 *  vouchers 11707:33426 take a code + PIN instead). Shown in the mobile sheet
 *  and, on desktop, expanded inside the card. `onDone` runs after an offer
 *  is applied. */
function OfferPanel({ kind, co, onDone }: { kind: OfferKind; co: Checkout; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const list = co.vouchers[kind];
  const appliedCode = kind === "eb" ? co.ebCode : co.couponCode;
  const setApplied = kind === "eb" ? co.setEbCode : co.setCouponCode;
  const applyTyped = () => {
    const match = list.find((c) => c.code.toLowerCase() === code.trim().toLowerCase());
    if (!match) {
      setError(code.trim() ? "This code isn't valid for this booking." : "Enter a code to apply.");
      return;
    }
    setApplied(match.code);
    setCode("");
    onDone();
  };
  return (
    <>
      {kind === "eb" ? (
        <VoucherRedeemForm co={co} only="eb" onDone={onDone} />
      ) : (
        <>
          <form
            className={`co-code-input${error ? " co-code-input--error" : ""}`}
            onSubmit={(e) => {
              e.preventDefault();
              applyTyped();
            }}
          >
            <input
              aria-label="Enter Coupon Code"
              placeholder="Enter Coupon Code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setError("");
              }}
            />
            <button type="submit">Apply</button>
          </form>
          {error && (
            <p className="co-code-err" role="alert">
              {error}
            </p>
          )}
        </>
      )}
      {list.length > 0 && (
        <>
          <div className="co-strip co-offer-sheet-strip" />
          <div className="co-offer-list">
            {list.map((c) => {
              const applied = appliedCode === c.code;
              return (
                <OfferRow
                  key={c.code}
                  offer={c}
                  headline={c.title}
                  applied={applied}
                  verb="Apply"
                  onToggle={() => {
                    setApplied(applied ? null : c.code);
                    if (!applied) onDone();
                  }}
                />
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

/** Coupons / Early Bird Vouchers / Add Vouchers bottom sheet (mobile). */
function OfferSheet({ kind, co, onClose }: { kind: PanelKind | null; co: Checkout; onClose: () => void }) {
  return (
    <Sheet
      isOpen={!!kind}
      onClose={onClose}
      overlayClassName="co-sheet-overlay"
      panelClassName="co-sheet co-offer-sheet"
      ariaLabel={kind ? PANEL_TITLE[kind] : "Vouchers"}
      portal
    >
      <div className="co-sheet-head co-offer-sheet-head">
        <span>{kind ? PANEL_TITLE[kind] : ""}</span>
        <button type="button" className="co-sheet-close" aria-label="Close" onClick={onClose}>
          <Icon name="icon-close32.svg" size={32} />
        </button>
      </div>
      {/* Remounted per open, so a half-typed code doesn't linger. */}
      {kind === "add" && <VoucherRedeemForm key="add" co={co} onDone={onClose} />}
      {kind && kind !== "add" && <OfferPanel key={kind} kind={kind} co={co} onDone={onClose} />}
    </Sheet>
  );
}

/** Use Wallet — default / balance-used (Figma 9419:21575). */
function WalletCard({ co }: { co: Checkout }) {
  const used = co.useWallet ? co.price.wallet : 0;
  return (
    <button
      type="button"
      className="co-wallet"
      role="checkbox"
      aria-checked={co.useWallet}
      onClick={() => co.setUseWallet(!co.useWallet)}
    >
      <span className="co-wallet-body">
        <span className="co-wallet-title">
          <img src={`${C}wallet.png`} width={20} height={20} alt="" aria-hidden />
          Use Wallet
        </span>
        <span className="co-wallet-bal">
          {`Available Balance: ₹${formatINR(WALLET_BALANCE - used)}/-`}
          {used > 0 && (
            <>
              <span className="co-wallet-dot" aria-hidden />
              Used <span className="co-wallet-used">{`₹${formatINR(used)}/-`}</span>
            </>
          )}
        </span>
      </span>
      <span className={`co-wallet-box${co.useWallet ? " co-wallet-box--on" : ""}`} aria-hidden>
        {co.useWallet ? (
          <img src={`${C}tick-white.svg`} width={15} height={15} alt="" />
        ) : (
          <img src={`${C}checkbox.svg`} width={20} height={20} alt="" />
        )}
      </span>
    </button>
  );
}

/** "8th December 2026" */
function ordinalDate(d: Date) {
  const n = d.getDate();
  const suffix =
    n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th";
  return `${n}${suffix} ${d.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}`;
}

const Perks = () => (
  <span className="co-payopt-perks">
    No hidden charges
    <span className="co-payopt-perks-dot" aria-hidden />
    No card required
  </span>
);

/** Pay In Full / Pay to Book (Figma 9421:21965). The selected option is
 *  outlined blue with its Pay button; Pay to Book always sits on the green
 *  "No hidden charges" strip and, when selected, shows the payment schedule. */
function PayOptions({ co, canPayToBook }: { co: Checkout; canPayToBook: boolean }) {
  const p = co.price;
  const full = co.payOption === "full" || !canPayToBook;
  const payBtn = (amount: number) => (
    <CtaButton className="co-pay-btn" onClick={co.pay} disabled={co.paying}>
      {co.paying ? "Processing…" : `Pay ₹${formatINR(amount)}`}
    </CtaButton>
  );
  const head = (on: boolean, title: string, subtitle: string, caret: boolean) => (
    <span className="co-payopt-head">
      <span className="co-payopt-radio">
        <Icon name={on ? "radio-on.svg" : "radio-off.svg"} />
      </span>
      <span className="co-payopt-text">
        <strong>{title}</strong>
        <span>{subtitle}</span>
      </span>
      {caret && <Caret />}
    </span>
  );

  const bookSub = `Pay ₹${formatINR(p.advance)}/- non-refundable to book. Pay remaining amount later.`;
  const start = co.trip.batchDate ? new Date(`${co.trip.batchDate}T00:00:00`) : null;
  const due =
    start && co.catalog.balanceDueDays > 0 ? new Date(start.getTime() - co.catalog.balanceDueDays * 864e5) : start;

  return (
    <div className="co-payopts" role="radiogroup" aria-label="Payment option">
      {full ? (
        <div className="co-payopt" role="radio" aria-checked>
          {head(true, "Pay In Full", "One time payment", false)}
          {payBtn(p.toPay)}
        </div>
      ) : (
        <button
          type="button"
          className="co-payopt co-payopt--off"
          role="radio"
          aria-checked={false}
          onClick={() => co.setPayOption("full")}
        >
          {head(false, "Pay In Full", "One time payment", false)}
        </button>
      )}

      {canPayToBook && (
        <div className="co-payopt-wrap">
          {full ? (
            <button
              type="button"
              className="co-payopt co-payopt--off"
              role="radio"
              aria-checked={false}
              onClick={() => co.setPayOption("book")}
            >
              {head(false, "Pay to Book", bookSub, true)}
            </button>
          ) : (
            <div className="co-payopt" role="radio" aria-checked>
              <div className="co-payopt-main">
                {head(true, "Pay to Book", bookSub, true)}
                <div className="co-schedule">
                  <span className="co-schedule-rail" aria-hidden>
                    <span className="co-schedule-coin">₹</span>
                    <span className="co-schedule-line" />
                    <span className="co-schedule-coin">₹</span>
                  </span>
                  <span className="co-schedule-rows">
                    <span className="co-schedule-row">
                      <span>Pay to Book</span>
                      <span>{`₹ ${formatINR(p.advance)}/-`}</span>
                    </span>
                    <span className="co-schedule-row">
                      <span>{due ? `Pay due amount before ${ordinalDate(due)}` : "Pay due amount later"}</span>
                      <span>{`₹ ${formatINR(p.toPay - p.advance)}/-`}</span>
                    </span>
                  </span>
                </div>
              </div>
              {payBtn(p.advance)}
            </div>
          )}
          <Perks />
        </div>
      )}
    </div>
  );
}

/** Step 3 — Payment (Figma 11029:71675). */
export default function PaymentStep({ co }: { co: Checkout }) {
  const b = co.billing;
  const p = co.price;
  const canPayToBook = p.advance > 0 && p.advance < p.toPay;
  const [sheet, setSheet] = useState<PanelKind | null>(null);
  // Desktop: Add Vouchers opens in the page instead of a sheet.
  const [addOpen, setAddOpen] = useState(false);
  const phoneOk = /^\d{10}$/.test(b.phone.replace(/\D/g, "").slice(-10));
  const { desktop } = useCheckoutLayout();

  // Bill + payment options: inline on mobile, the right-hand column on desktop
  // (Figma 12080:16172).
  const summary = (
    <>
      {desktop ? (
        <div className="co-dsum">
          <BillSummary price={p} adjustments large />
        </div>
      ) : (
        <BillSummary price={p} adjustments />
      )}
      <PayOptions co={co} canPayToBook={canPayToBook} />
      {co.payError && (
        <p className="co-pay-error" role="alert">
          {co.payError}
        </p>
      )}
      {(co.agreeError || Object.values(b.errors).some(Boolean)) && (
        <p className="co-pay-error" role="alert">
          {co.agreeError ? "Please accept the terms to continue." : "Please complete the billing details above."}
        </p>
      )}
    </>
  );

  return (
    <>
      {/* Billing Details card on desktop; no box on mobile. */}
      <div className="co-group co-billing-card">
        <h2 className="co-pay-title">Billing Details</h2>
        <div className="co-billing">
          <div className="co-fields">
            <Field label="Name*" error={b.errors.name}>
              <input
                type="text"
                autoComplete="name"
                aria-label="Billing name"
                value={b.name}
                onChange={(e) => b.setName(e.target.value)}
              />
            </Field>
            <Field label="Email Address*" error={b.errors.email}>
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
                trailing={
                  phoneOk ? <img src={`${C}verified.svg`} width={16} height={16} alt="Valid number" /> : undefined
                }
              >
                <input
                  inputMode="tel"
                  aria-label="WhatsApp number"
                  value={b.phone}
                  onChange={(e) => b.setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  style={{
                    flex: "0 1 auto",
                    width: `${Math.max(10, b.phone.length + 1)}ch`,
                  }}
                />
              </Field>
            </div>
            <Field label="GST State*" strongLabel error={b.errors.gstState}>
              <select
                required
                aria-label="GST state"
                value={b.gstState}
                onChange={(e) => b.setGstState(e.target.value)}
              >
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
              I agree to the <AppLink to="/legal">Payment Terms</AppLink>,{" "}
              <AppLink to="/legal">Cancellation Policy</AppLink>, General{" "}
              <AppLink to="/legal">Terms &amp; Conditions</AppLink>, and <AppLink to="/legal">Privacy Policy</AppLink>.
            </p>
          </div>
        </div>
      </div>

      <div className="co-pay-stack">
        <div className="co-strip" />
        <OfferCard kind="coupon" co={co} expandable={desktop} onViewAll={() => setSheet("coupon")} />
        <OfferCard kind="eb" co={co} expandable={desktop} onViewAll={() => setSheet("eb")} />
        {desktop && addOpen ? (
          <ExpandedPanel kind="add" onCollapse={() => setAddOpen(false)}>
            <VoucherRedeemForm co={co} onDone={() => setAddOpen(false)} />
          </ExpandedPanel>
        ) : (
          <AddVouchersButton onClick={() => (desktop ? setAddOpen(true) : setSheet("add"))} />
        )}
        <WalletCard co={co} />

        {desktop ? <DesktopAside>{summary}</DesktopAside> : summary}
      </div>
      <OfferSheet kind={sheet} co={co} onClose={() => setSheet(null)} />
    </>
  );
}
