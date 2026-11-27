import { Fragment, useState } from "react";
import { useAppNav } from "@/hooks/useAppNav";
import type { CoTravellerData } from "@/components/CoTravellerSheet";
import { useBookingTravellers, toCoTravellerData } from "@/hooks/useBookingTravellers";
import DesktopBookingTravellers, { type BookingService } from "./DesktopBookingTravellers";
import CancelBookingSheet from "@/components/CancelBookingSheet";
import EndMark from "@/components/ui/EndMark";
import CtaButton from "@/components/ui/CtaButton";
import { useBooking } from "@/context/BookingContext";
import {
  getBookingKind,
  getFlightBookings,
  getVisaBookings,
  type BookingKind,
} from "@/repositories";
import BookingSummary, { type BookingSummaryProps } from "./DesktopMyBookingSummary";
import TravellerForm, {
  EMPTY_TRAVELLER,
  missingTravellerFields,
  travellerName,
} from "./DesktopMyBookingForm";
import "./DesktopMyBooking.css";

const D = "/figma/desktop-booking-detail/";
const BACK = "/figma/desktop-account/icon-arrow-back.svg";
const EDIT = "/figma/account/icon-edit.svg";

const CITIES = ["3N Paris", "3N Amsterdam", "2N Berlin", "2N Prague"];

/** Room allocations for a group trip (Figma 11988:35267). */
const TRIP_SERVICES: BookingService[] = [
  { id: "private-double", label: "Private Room (Double Sharing)", tone: "peach", slots: 2 },
  { id: "triple-female", label: "Sharing — Triple (Female)", tone: "lavender", slots: 1 },
  { id: "double-male", label: "Sharing — Double (Male)", tone: "aqua", slots: 2 },
];
const TRANSPORT_OPTIONS = ["Seat in coach", "Private cab", "Self arranged"];
const FLIGHT_OPTIONS = ["Flight from Delhi to Paris", "Flight from Mumbai to Paris", "Not required"];

/* ── Local fixtures (values from the Figma frames) ───────────────────── */

interface BillLine {
  label: string;
  value: string;
}

interface KindBill {
  items: BillLine[];
  totalBill: string;
  walletUsed: string;
}

/** Trip / visa bill (6219:25681). */
const PACKAGE_BILL: KindBill = {
  items: [
    { label: "Hotel - Double Sharing", value: "₹2,72,999/- x 2" },
    { label: "Hotel - Single Sharing", value: "₹3,52,999/- x 2" },
    { label: "Total Cost", value: "₹12,65,996/-" },
    { label: "Deductions", value: "-₹13,000/-" },
    { label: "Flight - Round Trip", value: "₹60,000/- x 4" },
    { label: "GST @ 5%", value: "₹62,650/-" },
    { label: "TCS @ 3%", value: "₹39,470/-" },
  ],
  totalBill: "₹12,78,535/-",
  walletUsed: "-₹5000/-",
};

/** Flight-only bill (10110:45527). */
const FLIGHT_BILL: KindBill = {
  items: [
    { label: "Flight", value: "₹20,000/- x 2" },
    { label: "GST @ 18%", value: "₹7,200/-" },
    { label: "TCS @ 3%", value: "₹1,416/-" },
  ],
  totalBill: "₹48,616/-",
  walletUsed: "-₹5000/-",
};

/** Visa bookings don't carry a traveller count in the shared fixture. */
const VISA_TRAVELLERS = 4;

const PRIMARY_INITIAL: CoTravellerData = {
  ...EMPTY_TRAVELLER,
  firstName: "Shivam",
  lastName: "Trivedi",
  gender: "male",
  dob: "12-04-1996",
  whatsapp: "9401269681",
  email: "shivam.trivedi@wanderon.in",
  addr1: "Building No. - 436",
  addr2: "Phase- 4, Sector- 18",
  country: "India",
  pincode: "122017",
  city: "Gurugram",
  stateName: "Haryana",
  aadhaar: "6785 XXXX XXXX",
  passportNo: "P3XXXXXXX",
  passportValid: "01-01-2036",
};


const TRANSACTIONS = [
  { ref: "50100200913470", amount: "₹ 4,00,000", date: "1 APR 2025", mode: "UPI", status: "Successful" },
  { ref: "50100200913471", amount: "₹ 4,00,000", date: "1 APR 2025", mode: "Net Banking", status: "Successful" },
];

const GST = { number: "01236363569", business: "WanderOn Experiences Pvt. ltd." };

/** Contacts shown on the cancellation-requested card (9070:24120). */
const CANCEL_CONTACT = {
  primary: { name: "Mr Badal Ranjan", phone: "+91-8696381684", email: "badal@wanderon.in" },
  co: [
    { name: "Mr Ritesh Yadav - 28(M)", phone: "+91-8696381684", email: "ritesh.yadav@wanderon.in" },
    { name: "Mr Rajnikant Kori - 26(M)", phone: "+91-9562458965", email: "rajnikant@wanderon.in" },
    { name: "Ms Isha Sharma - 22(F)", phone: "+91-8569745687", email: "isha@wanderon.in" },
  ],
};

const SUPPORT_PHONE = "+919090403075";

type TabKey = "kyc" | "co" | "payments";

export interface DesktopMyBookingData {
  tripTitle: string;
  tripName: string;
  travellerName: string;
  /** Mobile number + email stored on the booking. */
  phone: string;
  email: string;
  travelers: number;
  durationLabel: string;
  pickUp: string;
  drop: string;
  pickUpDate: string;
  dropDate: string;
  amountPaid: string;
  dueBalance: string;
}

interface DesktopMyBookingProps {
  data: DesktopMyBookingData;
  refId: string;
  initialTab?: TabKey;
  /** True when the user navigated here from the My Bookings list. */
  fromList?: boolean;
}

const HEADER_LABEL: Record<BookingKind, string> = {
  trip: "My Bookings",
  visa: "Visa",
  flight: "Flight",
};

const DOWNLOAD_LABEL: Partial<Record<BookingKind, string>> = {
  trip: "Download Itinerary",
  visa: "Download Your Visa",
};

/**
 * Desktop booking detail — one layout for trip / visa / flight bookings.
 * Trip: 6219:25591 · 9070:23382 · 6237:27697 · 9070:23180
 * Visa: 10071:40884 · 10071:41172 · 10071:41033 · 10071:41313
 * Flight: 10110:45079 · 10110:45374 · 11029:76689 · 10110:45225 · 10110:45527
 */
export default function DesktopMyBooking({ data, refId, initialTab }: DesktopMyBookingProps) {
  const nav = useAppNav();
  const { statusOf, requestCancellation, withdrawCancellation } = useBooking();
  const cancelled = statusOf(refId) === "cancellation_requested";

  // ── Kind-specific data ──
  const kind = getBookingKind(refId);
  const visa = kind === "visa" ? getVisaBookings().find((b) => b.ref === refId) : undefined;
  const flight = kind === "flight" ? getFlightBookings().find((b) => b.ref === refId) : undefined;
  const summary: BookingSummaryProps = visa
    ? { kind: "visa", visa }
    : flight
      ? { kind: "flight", flight }
      : {
          kind: "trip",
          trip: {
            tripTitle: data.tripTitle,
            pickUp: data.pickUp,
            drop: data.drop,
            pickUpDate: data.pickUpDate,
            dropDate: data.dropDate,
            durationLabel: data.durationLabel,
            cities: CITIES,
          },
        };
  const amountPaid = visa?.amountPaid ?? flight?.amountPaid ?? data.amountPaid;
  const dueBalance = visa?.dueBalance ?? flight?.dueBalance ?? data.dueBalance;
  const travelers = visa ? VISA_TRAVELLERS : (flight?.travelers ?? data.travelers);
  const bill = kind === "flight" ? FLIGHT_BILL : PACKAGE_BILL;
  const hasDue = Number(String(dueBalance).replace(/[^\d]/g, "")) > 0;
  const title = visa?.visaTitle ?? flight?.routeTitle ?? data.tripTitle;

  // ── UI state ──
  const [tab, setTab] = useState<TabKey>(initialTab ?? "kyc");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [txnsOpen, setTxnsOpen] = useState(true);
  const [openTxn, setOpenTxn] = useState<number | null>(null);
  const [shared, setShared] = useState(false);

  // Primary traveller KYC (read-only ↔ edit).
  const [primary, setPrimary] = useState<CoTravellerData>(PRIMARY_INITIAL);
  const [primaryDraft, setPrimaryDraft] = useState<CoTravellerData | null>(null);
  const [primaryErrors, setPrimaryErrors] = useState<Set<string>>(new Set());

  // Co-travellers allocated per service (saved in the browser per booking);
  // flattened for the cancellation flow.
  const { byService } = useBookingTravellers(refId);
  const coList: CoTravellerData[] = Object.values(byService).flat().map(toCoTravellerData);
  const services: BookingService[] = flight
    ? [{ id: "flight", label: `Flight — ${flight.fromCode} to ${flight.toCode}`, tone: "aqua", slots: travelers }]
    : visa
      ? [{ id: "visa", label: visa.visaTitle, tone: "lavender", slots: travelers }]
      : TRIP_SERVICES;

  const primaryName = `${primary.gender === "female" ? "Ms." : "Mr."} ${travellerName(primary)}`;
  const addressLines = [
    [primary.addr1, primary.addr2].filter(Boolean).join(", "),
    [primary.city, primary.stateName, primary.pincode].filter(Boolean).join(", "),
  ].filter(Boolean);
  const genderLabel = primary.gender ? primary.gender[0].toUpperCase() + primary.gender.slice(1) : "-";

  const goBack = () => nav.push("/profile");

  const goToCancellation = () =>
    nav.push(`/bookings/${refId}/cancellation`, {
      state: {
        tripTitle: title,
        tripDuration: visa
          ? `${visa.dateRange} | ${visa.visaDuration}`
          : flight
            ? `${flight.departDate} | ${flight.fromCode} - ${flight.toCode}`
            : `${data.pickUpDate} - ${data.dropDate} | ${data.durationLabel}`,
        pickUp: flight?.fromAirport ?? data.pickUp,
        pickUpDate: flight?.departDate ?? data.pickUpDate,
        drop: flight?.toAirport ?? data.drop,
        dropDate: flight?.arriveDate ?? data.dropDate,
        travelers,
        amountPaid,
        dueBalance,
        primaryContact: {
          name: primaryName,
          phone: `+91-${primary.whatsapp}`,
          email: primary.email,
        },
        coTravellers: coList,
      },
    });

  const payDueBalance = () =>
    nav.push(`/bookings/${refId}/pay`, {
      state: { ref: refId, kind, title, amountPaid, dueBalance, travelers },
    });

  const shareInvite = async () => {
    const url = window.location.href;
    const text = `Join me on "${title}" — add your details for booking ${refId}.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "WanderOn booking", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setShared(true);
      window.setTimeout(() => setShared(false), 2000);
    } catch {
      /* user dismissed the share sheet */
    }
  };

  // ── Primary KYC edit ──
  const startPrimaryEdit = () => {
    setPrimaryDraft(primary);
    setPrimaryErrors(new Set());
  };
  const savePrimary = () => {
    if (!primaryDraft) return;
    const missing = missingTravellerFields(primaryDraft, ["aadhaar", "passportNo"]);
    setPrimaryErrors(missing);
    if (missing.size > 0) return;
    setPrimary(primaryDraft);
    setPrimaryDraft(null);
  };

  /* ── Shared pieces ─────────────────────────────────────────────────── */

  const summaryCard = (body?: React.ReactNode, extraClass = "") => (
    <section className={`dmb-card${extraClass}`}>
      <BookingSummary {...summary} />
      {kind !== "trip" && body && <img className="dmb-rule" src={`${D}summary-rule.svg`} alt="" aria-hidden />}
      {body}
    </section>
  );

  const detailRows = (rows: Array<[string, string | string[]]>) => (
    <div className="dmb-rows">
      {rows.map(([label, value]) => (
        <div className={`dmb-row${Array.isArray(value) ? " dmb-row--top" : ""}`} key={label}>
          <span className="dmb-row-label">{label}</span>
          {Array.isArray(value) ? (
            <span className="dmb-row-value dmb-row-value--multi">
              {value.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </span>
          ) : (
            <span className="dmb-row-value">{value}</span>
          )}
        </div>
      ))}
    </div>
  );

  const actions = (
    <>
      {DOWNLOAD_LABEL[kind] && (
        <button className="dmb-download" type="button" onClick={() => window.print()}>
          {DOWNLOAD_LABEL[kind]}
        </button>
      )}
      <div className="dmb-action-row">
        <button className="dmb-action" type="button" onClick={() => setCancelOpen(true)}>
          <img src={`${D}icon-bag-inactive.svg`} width={16} height={16} alt="" aria-hidden />
          <span>Cancel Booking</span>
        </button>
        <button className="dmb-action" type="button" onClick={() => nav.push("/support")}>
          FAQ
        </button>
      </div>
    </>
  );

  const kycTab = (
    <>
      {summaryCard(
        <div className="dmb-section">
          <div className="dmb-section-head">
            <span className="dmb-section-title">Primary Traveller</span>
            {!primaryDraft && (
              <button className="dmb-edit" type="button" aria-label="Edit KYC details" onClick={startPrimaryEdit}>
                <img src={EDIT} width={24} height={24} alt="" aria-hidden />
              </button>
            )}
          </div>
          {primaryDraft ? (
            <TravellerForm
              idPrefix="dmb-kyc"
              value={primaryDraft}
              onChange={setPrimaryDraft}
              errors={primaryErrors}
              withIdentity
              onCancel={() => setPrimaryDraft(null)}
              onSave={savePrimary}
            />
          ) : (
            detailRows([
              ["Name", primaryName],
              ["Gender", genderLabel],
              ["WhatsApp Number", `+91-${primary.whatsapp}`],
              ["Alternate Number", primary.altNumber ? `+91-${primary.altNumber}` : "-"],
              ["Email ID", primary.email],
              ["Address", addressLines],
              ["Aadhaar Number", primary.aadhaar || "-"],
              ["Passport Number", primary.passportNo || "-"],
              ["Passport Valid Upto", primary.passportValid || "-"],
            ])
          )}
        </div>,
      )}
      {actions}
    </>
  );

  const paymentsTab = (
    <>
      {summaryCard(
        <div className="dmb-section">
          <span className="dmb-section-title">Billing Details</span>
          {detailRows([
            ["Name", primaryName],
            ["Mobile Number", `+91-${primary.whatsapp}`],
            ["Email ID", primary.email],
            ["Address", addressLines],
          ])}
          <span className="dmb-section-title dmb-section-title--gst">GST Details</span>
          <div className="dmb-rows dmb-rows--gst">
            <div className="dmb-row">
              <span className="dmb-row-label">GST Number</span>
              <span className="dmb-row-value">{GST.number}</span>
            </div>
            <div className="dmb-row">
              <span className="dmb-row-label">Business Name</span>
              <span className="dmb-row-value">{GST.business}</span>
            </div>
          </div>
        </div>,
      )}
      <section className="dmb-card">
        <button
          className="dmb-txn-head"
          type="button"
          aria-expanded={txnsOpen}
          onClick={() => setTxnsOpen((o) => !o)}
        >
          <img src={`${D}icon-bank.svg`} width={16} height={16} alt="" aria-hidden />
          <span>Transactions</span>
          <img
            className={`dmb-txn-caret${txnsOpen ? " dmb-txn-caret--open" : ""}`}
            src={`${D}icon-txn-drop.svg`}
            width={24}
            height={14}
            alt=""
            aria-hidden
          />
        </button>
        {txnsOpen && (
          <div className="dmb-txns">
            {TRANSACTIONS.map((t, i) => (
              <button
                className="dmb-txn"
                type="button"
                key={t.ref}
                aria-expanded={openTxn === i}
                onClick={() => setOpenTxn((o) => (o === i ? null : i))}
              >
                <span className="dmb-txn-top">
                  <span className="dmb-txn-ref">Reference No. {t.ref}</span>
                  <span className="dmb-txn-amount">
                    {t.amount}
                    <img
                      className={`dmb-txn-caret${openTxn === i ? " dmb-txn-caret--open" : ""}`}
                      src={`${D}icon-txn-drop.svg`}
                      width={24}
                      height={14}
                      alt=""
                      aria-hidden
                    />
                  </span>
                </span>
                <span className="dmb-txn-date">{t.date}</span>
                {openTxn === i && (
                  <span className="dmb-txn-detail">
                    <span>Payment Mode: {t.mode}</span>
                    <span>Status: {t.status}</span>
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </section>
      {actions}
    </>
  );

  const cancelledView = (
    <>
      <section className="dmb-card dmb-card--cancelled">
        <BookingSummary {...summary} />
        <div className="dmb-cancel-banner" role="status">
          Cancellation Requested!
        </div>
      </section>
      <section className="dmb-card dmb-contacts">
        <div className="dmb-contact-group">
          <span className="dmb-contact-title">Primary Contact:</span>
          <span>{CANCEL_CONTACT.primary.name}</span>
          <span className="dmb-contact-split">
            <span>{CANCEL_CONTACT.primary.phone}</span>
            <span>{CANCEL_CONTACT.primary.email}</span>
          </span>
        </div>
        <div className="dmb-contact-group">
          <span className="dmb-contact-title">Co-Travelers:&nbsp; {travelers}</span>
          {CANCEL_CONTACT.co.map((c, i) => (
            <Fragment key={c.email}>
              {i > 0 && <img className="dmb-contact-rule" src={`${D}line-grey.svg`} alt="" aria-hidden />}
              <span className="dmb-contact-person">
                <span>{c.name}</span>
                <span className="dmb-contact-split">
                  <span>{c.phone}</span>
                  <span>{c.email}</span>
                </span>
              </span>
            </Fragment>
          ))}
        </div>
      </section>
    </>
  );

  const billCard = (
    <div className="dmb-bill">
      <span className="dmb-bill-pill">
        <img src={`${D}icon-receipt.svg`} width={16} height={16} alt="" aria-hidden />
        Bill Summary
      </span>
      <div className="dmb-bill-body">
        <div className="dmb-bill-lines">
          {bill.items.map((it) => (
            <div className="dmb-bill-line" key={it.label}>
              <span>{it.label}</span>
              <span>{it.value}</span>
            </div>
          ))}
        </div>
        <img className="dmb-dash" src={`${D}dash-line.svg`} alt="" aria-hidden />
        <div className="dmb-bill-line dmb-bill-line--short">
          <span>Total Bill</span>
          <span>{bill.totalBill}</span>
        </div>
        <img className="dmb-dash" src={`${D}dash-line.svg`} alt="" aria-hidden />
        <div className="dmb-bill-line">
          <span>WanderOn Wallet Used</span>
          <span>{bill.walletUsed}</span>
        </div>
        <div className="dmb-bill-total">
          <span>Amount Paid:</span>
          <span>&#8377;{amountPaid}/-</span>
        </div>
        <div className="dmb-bill-total">
          <span>Balance Due:</span>
          <span>&#8377;{dueBalance}/-</span>
        </div>
        {!cancelled && hasDue && (
          <>
            <img className="dmb-dash" src={`${D}dash-line.svg`} alt="" aria-hidden />
            <div className="dmb-topay">
              <span>To Pay</span>
              <span className="dmb-topay-amt">
                <span>&#8377;{dueBalance}/-</span>
                <small>+ Convenience fee</small>
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="dmb">
      <header className="dmb-header">
        <button className="dmb-header-back" type="button" aria-label="Back" onClick={goBack}>
          <img src={BACK} width={19} height={38} alt="" aria-hidden />
        </button>
        <span className="dmb-header-title">
          {HEADER_LABEL[kind]} / {refId}
        </span>
      </header>

      <div className={`dmb-body${cancelled && kind !== "trip" ? " dmb-body--wide" : ""}`}>
        <div className="dmb-main">
          {cancelled ? (
            cancelledView
          ) : (
            <>
              <nav className="dmb-tabs" aria-label="Booking sections">
                {(
                  [
                    { key: "kyc", label: "KYC Details" },
                    { key: "co", label: "Co-Travellers" },
                    { key: "payments", label: "Payments Details" },
                  ] as { key: TabKey; label: string }[]
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={`dmb-tab${tab === t.key ? " dmb-tab--active" : ""}`}
                    aria-current={tab === t.key ? "page" : undefined}
                    onClick={() => setTab(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </nav>
              {tab === "kyc" && kycTab}
              {tab === "co" && (
                <DesktopBookingTravellers
                  bookingRef={refId}
                  services={services}
                  transportOptions={TRANSPORT_OPTIONS}
                  flightOptions={
                    flight
                      ? [`Flight from Delhi to Paris (${flight.fromCode} → ${flight.toCode})`, "Not required"]
                      : FLIGHT_OPTIONS
                  }
                  passportMinDate="2027-01-03"
                  passportMinLabel="3rd January 2027"
                  passportRequired
                />
              )}
              {tab === "payments" && paymentsTab}
            </>
          )}
        </div>

        <aside className="dmb-rail">
          {billCard}
          {cancelled ? (
            <>
              <div className="dmb-charges">
                <p className="dmb-charges-title">Cancellation Charges</p>
                <p>Cancellation charges and final settlement will be updated after we process you request.</p>
              </div>
              <button className="dmb-withdraw" type="button" onClick={() => withdrawCancellation(refId)}>
                Withdraw Cancellation Request
              </button>
              <div className="dmb-help">
                <span>Need help with you booking?</span>
                <div className="dmb-help-btns">
                  <a className="dmb-help-btn" href={`tel:${SUPPORT_PHONE}`} aria-label="Call support">
                    <img src={`${D}icon-call.svg`} width={18} height={18} alt="" aria-hidden />
                  </a>
                  <a
                    className="dmb-help-btn dmb-help-btn--wa"
                    href={`https://wa.me/${SUPPORT_PHONE.slice(1)}?text=${encodeURIComponent(`Hi, I need help with my booking ${refId}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="WhatsApp support"
                  >
                    <img src={`${D}icon-whatsapp.svg`} width={18} height={18} alt="" aria-hidden />
                  </a>
                </div>
              </div>
            </>
          ) : (
            <>
              {hasDue && (
                <CtaButton className="dmb-pay" onClick={payDueBalance}>
                  Pay Due Balance
                </CtaButton>
              )}
              <div className="dmb-share">
                <span className="dmb-share-label">Get Your Co-Travelers Onboard!</span>
                <button className="dmb-share-btn" type="button" onClick={shareInvite}>
                  <img src={`${D}icon-people-add.svg`} width={20} height={20} alt="" aria-hidden />
                  <span>{shared ? "Copied!" : "Share"}</span>
                </button>
              </div>
              <div className="dmb-squad">
                <p>Get your squad ready!</p>
                <p>Invite your co-travelers to onboard.</p>
              </div>
            </>
          )}
        </aside>
      </div>

      <EndMark variant="watermark" />

      <footer className="dmb-footer">
        <p>&copy; WANDERON EXPERIENCES PVT LTD, All rights reserved.</p>
      </footer>

      <CancelBookingSheet
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onRequestCancellation={() => {
          requestCancellation(refId);
          goToCancellation();
        }}
        onContactSupport={() => {
          setCancelOpen(false);
          window.dispatchEvent(new Event("wanderon:open-enquire"));
        }}
      />
    </div>
  );
}
