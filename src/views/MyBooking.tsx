import { Fragment, useEffect, useState, type ReactNode } from "react";
import { useAppNav } from "@/hooks/useAppNav";
import { useBookingDraftData, draftToBookingView } from "@/hooks/useBookingDraftData";
import EndMark from "@/components/ui/EndMark";
import CtaButton from "@/components/ui/CtaButton";
import MobileAccountHeader from "@/components/MobileAccountHeader";
import CancelBookingSheet from "@/components/CancelBookingSheet";
import CoTravellerModal, {
  EMPTY_TRAVELLER,
  type TravellerDetails,
} from "@/components/CoTravellerModal/CoTravellerModal";
import DesktopMyBooking from "@/components/desktop/DesktopMyBooking";
import DesktopBookingTravellers, {
  type BookingService,
} from "@/components/desktop/DesktopBookingTravellers";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useBookingTravellers, toCoTravellerData } from "@/hooks/useBookingTravellers";
import { useBooking } from "@/context/BookingContext";
import {
  getBookingKind,
  getFlightBookings,
  getVisaBookings,
  type BookingDraft,
  type BookingKind,
  type FlightBooking,
  type VisaBooking,
} from "@/repositories";
import { FlightLeg } from "./MyBookings";
import "./MyBookings.css";
import "./MyBooking.css";

const MB = "/figma/m-bookings/";
const DBD = "/figma/desktop-booking-detail/";
const ICON = {
  banner: "/figma/my-booking/trip-thumb.png",
  location: "/figma/desktop-pdp/icon-location.svg",
  dashLine: `${MB}dash-line.svg`,
  cityDot: "/figma/pay-dues/dot.svg",
  edit: "/figma/account/icon-edit.svg",
  bag: `${DBD}icon-bag-inactive.svg`,
  calendar: "/figma/payments/icon-calendar.svg",
  plane: `${DBD}icon-travel.svg`,
  dot: `${DBD}dot-4.svg`,
  flightRule: `${MB}flight-rule.svg`,
  info: "/figma/booking-travellers/icon-info.svg",
  peopleAdd: `${DBD}icon-people-add.svg`,
  receipt: `${MB}icon-receipt.svg`,
  vrule: `${MB}vrule.svg`,
  payRule: `${MB}pay-rule.svg`,
  bank: `${DBD}icon-bank.svg`,
  txnDrop: `${DBD}icon-txn-drop.svg`,
  contactRule: `${MB}contact-rule.svg`,
  call: `${DBD}icon-call.svg`,
  whatsapp: `${DBD}icon-whatsapp.svg`,
};

/* ── Booking-detail config (copied from DesktopMyBooking so both layouts
      allocate travellers against the same services) ─────────────────────── */

const CITIES = ["3N Paris", "3N Amsterdam", "2N Berlin", "2N Prague"];

/** Room allocations for a group trip (Figma 11988:35267). */
const TRIP_SERVICES: BookingService[] = [
  { id: "private-double", label: "Private Room (Double Sharing)", tone: "peach", slots: 2 },
  { id: "triple-female", label: "Sharing — Triple (Female)", tone: "lavender", slots: 1 },
  { id: "double-male", label: "Sharing — Double (Male)", tone: "aqua", slots: 2 },
];
const TRANSPORT_OPTIONS = ["Seat in coach", "Private cab", "Self arranged"];
const FLIGHT_OPTIONS = ["Flight from Delhi to Paris", "Flight from Mumbai to Paris", "Not required"];

/** Visa bookings don't carry a traveller count in the shared fixture. */
const VISA_TRAVELLERS = 4;

interface BillLine {
  label: string;
  value: string;
}

/** Trip / visa bill (Figma 3715:6554). */
const PACKAGE_BILL: { items: BillLine[]; total: string } = {
  items: [
    { label: "Hotel - Double Sharing", value: "₹2,72,999/- x 2" },
    { label: "Hotel - Single Sharing", value: "₹3,52,999/- x 2" },
    { label: "Total Cost", value: "₹12,65,996/-" },
    { label: "Deductions", value: "-₹13,000/-" },
    { label: "GST @ 5%", value: "₹62,650/-" },
    { label: "TCS @ 3%", value: "₹39,470/-" },
    { label: "Flight - Round Trip", value: "₹60,000/- x 4" },
  ],
  total: "₹15,95,116/-",
};

/** Flight-only bill (same lines as the desktop flight booking). */
const FLIGHT_BILL: { items: BillLine[]; total: string } = {
  items: [
    { label: "Flight", value: "₹20,000/- x 2" },
    { label: "GST @ 18%", value: "₹7,200/-" },
    { label: "TCS @ 3%", value: "₹1,416/-" },
  ],
  total: "₹48,616/-",
};

const TRANSACTIONS = [
  { ref: "50100200913470", amount: "₹ 4,00,000", date: "1 APR 2025", mode: "UPI", status: "Successful" },
  { ref: "50100200913471", amount: "₹ 4,00,000", date: "1 APR 2025", mode: "Net Banking", status: "Successful" },
];

const GST = { number: "01236363569", business: "WanderOn Experiences Pvt. ltd." };

/** Contacts on the cancellation-requested screen (Figma 10224:19538). */
const CANCEL_CONTACT = {
  primary: { name: "Mr Badal Ranjan", phone: "+91-8696381684", email: "badal@wanderon.in" },
  co: [
    { name: "Mr Ritesh Yadav - 28(M)", phone: "+91-8696381684", email: "ritesh.yadav@wanderon.in" },
    { name: "Mr Rajnikant Kori - 26(M)", phone: "+91-9562458965", email: "rajnikant@wanderon.in" },
    { name: "Ms Isha Sharma - 22(F)", phone: "+91-8569745687", email: "isha@wanderon.in" },
  ],
};

const SUPPORT_PHONE = "+919090403075";

/** Primary traveller KYC shown read-only on the KYC tab (Figma 3626:10239). */
interface PrimaryKyc extends TravellerDetails {
  address: string[];
  aadhaar: string;
  passportNo: string;
  passportValid: string;
}

const PRIMARY_INITIAL: PrimaryKyc = {
  ...EMPTY_TRAVELLER,
  firstName: "Shivam",
  lastName: "Trivedi",
  gender: "Male",
  dob: "1996-04-12",
  email: "shivam.trivedi@wanderon.in",
  whatsapp: "9401269681",
  address: ["Building No. - 436, Phase- 4, Sector- 18", "Gurugram, Haryana, 122017"],
  aadhaar: "6785 XXXX XXXX",
  passportNo: "P3XXXXXXX",
  passportValid: "01-01-2036",
};

type TabKey = "kyc" | "co" | "payments";

const TABS: { key: TabKey; label: string }[] = [
  { key: "kyc", label: "KYC Details" },
  { key: "co", label: "Co-Travellers" },
  { key: "payments", label: "Payments Details" },
];

/** Header crumb per booking kind, e.g. "My Bookings / Visa WONV202610412". */
const HEADER_PREFIX: Record<BookingKind, string> = {
  trip: "My Bookings /",
  visa: "My Bookings / Visa",
  flight: "My Bookings / Flight",
};

interface BookingView {
  ref?: string;
  travellerName?: string;
  /** Mobile number + email — the user identifier stored on the booking. */
  phone?: string;
  email?: string;
  amountPaid?: string;
  paidAt?: string;
  paymentMethod?: string;
  tripTitle?: string;
  tripName?: string;
  startDate?: string;
  durationLabel?: string;
  travelers?: number;
  dueBalance?: string;
  pickUp?: string;
  drop?: string;
  pickUpDate?: string;
  dropDate?: string;
  /** Play the payment-confirmation animation (set only when arriving from checkout). */
  justPaid?: boolean;
  /** Where the user came from: "list" (My Bookings) drives back-button target. */
  from?: "list" | "checkout";
  /** Initial tab to show (e.g. "payments" after clearing a due balance). */
  initialTab?: TabKey;
}

const DEFAULTS: Required<Omit<BookingView, "justPaid" | "from" | "initialTab">> = {
  ref: "WON457896",
  travellerName: "Ruhani",
  phone: "9401269681",
  email: "shivam.trivedi@wanderon.in",
  amountPaid: "8,00,000",
  paidAt: "10 Jun, 11:10 am",
  paymentMethod: "UPI",
  tripTitle:
    "11 Days Wanderon Backpacking Trip to Europe - France, Netherlands, Germany, Czechia",
  tripName: "Europe Trip",
  startDate: "23 July",
  durationLabel: "10N/11D",
  travelers: 4,
  dueBalance: "7,95,116",
  pickUp: "Paris Airport",
  drop: "Prague Airport",
  pickUpDate: "23 July 2026",
  dropDate: "3 Aug 2026",
};

export interface MyBookingViewProps {
  /** Route :ref param — a prop (not react-router's useParams()) so this
   *  view is shared as-is with Next.js. */
  refParam: string;
  /** React Router history state — the fast path for a same-tab nav (from
   *  the bookings list, or straight from checkout). Undefined on a
   *  refresh/direct link (or always under Next.js, which fetches
   *  server-side instead). */
  navState?: BookingView | null;
  /** Already-fetched by Next.js's page.tsx server-side. */
  initialData?: BookingDraft | null;
}

/** Pure presentational shell — no react-router import — shared as-is with
 *  Next.js. Navigation goes through useAppNav() directly.
 *  Mobile: Figma 3626:10239 (KYC) · 3715:6667 (Co-Travellers) ·
 *  3715:6331 (Payments) · 10224:19502 (cancellation requested); visa and
 *  flight refs follow 10059:20432 / 10224:20753. */
export function MyBookingView({ refParam, navState, initialData }: MyBookingViewProps) {
  const isDesktop = useIsDesktop();
  const nav = useAppNav();
  const state = navState || {};
  const ref = state.ref || refParam || DEFAULTS.ref;
  // Refresh/direct-link fix: only fetch when there's no faster source
  // (same-tab nav state) already telling us what to show.
  const { draft } = useBookingDraftData(ref, !!navState, initialData);
  const data = { ...DEFAULTS, ...draftToBookingView(draft), ...state };

  const { statusOf, requestCancellation, withdrawCancellation } = useBooking();
  const cancelled = statusOf(ref) === "cancellation_requested";

  // Until a tab is picked, a cancellation-requested booking opens on Payments
  // (Figma 10224:19502); the stored status only loads after hydration.
  const [pickedTab, setTab] = useState<TabKey | null>(state.initialTab ?? null);
  const tab: TabKey = pickedTab ?? (cancelled ? "payments" : "kyc");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [openTxn, setOpenTxn] = useState<number | null>(null);
  const [shared, setShared] = useState(false);
  const [primary, setPrimary] = useState<PrimaryKyc>(PRIMARY_INITIAL);
  const [editPrimary, setEditPrimary] = useState(false);

  // Co-travellers allocated per service (saved in the browser per booking);
  // flattened for the cancellation flow.
  const { byService } = useBookingTravellers(ref);

  // Back behaviour depends on how we got here. From the My Bookings list we let
  // natural history work (back -> list -> profile). Arriving straight from
  // checkout, history points at the payment flow, so we trap it to the homepage.
  const fromList = state.from === "list";
  const goBack = () => (fromList ? nav.back() : nav.replace("/"));

  useEffect(() => {
    if (fromList) return; // natural back (to the list) is already correct
    window.history.pushState(null, "", window.location.href);
    const onPopState = () => nav.replace("/");
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromList]);

  // Desktop renders its own two-column layout (Figma 6219:25591). Placed after
  // all hooks so the hook order stays consistent across renders.
  if (isDesktop) {
    return (
      <DesktopMyBooking
        data={data}
        refId={ref}
        initialTab={state.initialTab}
        fromList={fromList}
      />
    );
  }

  // ── Kind-specific data ──
  const kind = getBookingKind(ref);
  const visa = kind === "visa" ? getVisaBookings().find((b) => b.ref === ref) : undefined;
  const flight = kind === "flight" ? getFlightBookings().find((b) => b.ref === ref) : undefined;
  const amountPaid = visa?.amountPaid ?? flight?.amountPaid ?? data.amountPaid;
  const dueBalance = visa?.dueBalance ?? flight?.dueBalance ?? data.dueBalance;
  const travelers = visa ? VISA_TRAVELLERS : (flight?.travelers ?? data.travelers);
  const title = visa?.visaTitle ?? flight?.routeTitle ?? data.tripTitle;
  const bill = kind === "flight" ? FLIGHT_BILL : PACKAGE_BILL;
  const hasDue = Number(String(dueBalance).replace(/[^\d]/g, "")) > 0;
  const showDueBar = hasDue && !cancelled;

  const services: BookingService[] = flight
    ? [{ id: "flight", label: `Flight — ${flight.fromCode} to ${flight.toCode}`, tone: "aqua", slots: travelers }]
    : visa
      ? [{ id: "visa", label: visa.visaTitle, tone: "lavender", slots: travelers }]
      : TRIP_SERVICES;
  const flightOptions = flight
    ? [`Flight from Delhi to Paris (${flight.fromCode} → ${flight.toCode})`, "Not required"]
    : FLIGHT_OPTIONS;

  const primaryName = [
    primary.gender === "Female" ? "Ms." : "Mr.",
    primary.firstName,
    primary.middleName,
    primary.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  const goToCancellation = () =>
    nav.push(`/bookings/${ref}/cancellation`, {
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
        coTravellers: Object.values(byService).flat().map(toCoTravellerData),
      },
    });

  const payDueBalance = () =>
    nav.push(`/bookings/${ref}/pay`, {
      state: { ref, kind, title, amountPaid, dueBalance, travelers },
    });

  const shareInvite = async () => {
    const url = window.location.href;
    const text = `Join me on "${title}" — add your details for booking ${ref}.`;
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

  /* ── Pieces ──────────────────────────────────────────────────────────── */

  const strip = <div className="mbk-strip" aria-hidden />;

  const rows = (items: Array<[string, ReactNode]>, cls = "") => (
    <div className={`mbk-rows${cls}`}>
      {items.map(([label, value]) => (
        <div className={`mbk-row${Array.isArray(value) ? " mbk-row--top" : ""}`} key={label}>
          <span className="mbk-row-label">{label}</span>
          {Array.isArray(value) ? (
            <span className="mbk-row-value mbk-row-value--multi">
              {value.map((line) => (
                <span key={String(line)}>{line}</span>
              ))}
            </span>
          ) : (
            <span className="mbk-row-value">{value}</span>
          )}
        </div>
      ))}
    </div>
  );

  const summary = (
    <section className={`mbk-summary${kind !== "trip" ? " mbk-summary--compact" : ""}`}>
      <div className="mbk-banner">
        <img src={ICON.banner} alt="" />
        {cancelled && (
          <div className="mbk-cancel-band" role="status">
            Cancellation Requested!
          </div>
        )}
      </div>
      {visa ? (
        <VisaSummary visa={visa} />
      ) : flight ? (
        <FlightSummary flight={flight} />
      ) : (
        <>
          <div className="mbk-trip">
            <p className="mbk-trip-title">{data.tripTitle}</p>
            <div>
              <div className="mbk-trip-route">
                <span className="mbk-trip-loc">
                  <img src={ICON.location} width={10.064} height={12.293} alt="" aria-hidden />
                  Pick Up
                </span>
                <img className="mbk-trip-line" src={ICON.dashLine} alt="" aria-hidden />
                <span className="mbk-trip-loc">
                  <img src={ICON.location} width={10.064} height={12.293} alt="" aria-hidden />
                  Drop
                </span>
                <span className="mbk-trip-dur">{data.durationLabel}</span>
              </div>
              <div className="mbk-trip-places">
                <div className="mbk-trip-place">
                  <span className="mbk-trip-place-name">{data.pickUp}</span>
                  <span>{data.pickUpDate}</span>
                </div>
                <div className="mbk-trip-place mbk-trip-place--right">
                  <span className="mbk-trip-place-name">{data.drop}</span>
                  <span>{data.dropDate}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="mbk-cities">
            {CITIES.map((c, i) => (
              <Fragment key={c}>
                {i > 0 && <img src={ICON.cityDot} width={3} height={3} alt="" aria-hidden />}
                <span>{c}</span>
              </Fragment>
            ))}
          </div>
        </>
      )}
    </section>
  );

  const kycTab = (
    <>
      {summary}
      {strip}
      <section className="mbk-primary">
        <div className="mbk-primary-head">
          <span>Primary Traveller</span>
          <button
            className="mbk-edit"
            type="button"
            aria-label="Edit primary traveller details"
            onClick={() => setEditPrimary(true)}
          >
            <img src={ICON.edit} width={24} height={24} alt="" aria-hidden />
          </button>
        </div>
        {rows([
          ["Name", primaryName],
          ["Gender", primary.gender || "-"],
          ["WhatsApp Number", `${primary.countryCode}-${primary.whatsapp}`],
          ["Alternate Number", primary.altPhone ? `${primary.altCountryCode}-${primary.altPhone}` : "-"],
          ["Email ID", primary.email],
          ["Address", primary.address],
          ["Aadhaar Number", primary.aadhaar || "-"],
          ["Passport Number", primary.passportNo || "-"],
          ["Passport Valid Upto", primary.passportValid || "-"],
        ])}
      </section>

      {kind !== "flight" && (
        <button className="mbk-download" type="button" onClick={() => window.print()}>
          {kind === "visa" ? "Download Your Visa" : "Download Itinerary"}
        </button>
      )}

      {kind === "trip" ? (
        <div className="mbk-actions">
          <div className="mbk-action-row">
            <button className="mbk-action" type="button" onClick={() => nav.push("/support")}>
              Things to Carry
            </button>
            <button className="mbk-action" type="button" onClick={() => nav.push("/support")}>
              FAQ
            </button>
          </div>
          {cancelBtn()}
        </div>
      ) : (
        <div className="mbk-action-row mbk-action-row--even">
          {cancelBtn(" mbk-action--strong")}
          <button className="mbk-action mbk-action--strong" type="button" onClick={() => nav.push("/support")}>
            FAQ
          </button>
        </div>
      )}
      {strip}
    </>
  );

  function cancelBtn(extra = "") {
    return cancelled ? (
      <button className={`mbk-action mbk-action--wide${extra}`} type="button" onClick={() => setTab("payments")}>
        View Cancellation Request
      </button>
    ) : (
      <button className={`mbk-action mbk-action--wide${extra}`} type="button" onClick={() => setCancelOpen(true)}>
        <img src={ICON.bag} width={16} height={16} alt="" aria-hidden />
        <span>Cancel Booking</span>
      </button>
    );
  }

  const coTab = (
    <div className="mbk-co">
      <DesktopBookingTravellers
        bookingRef={ref}
        services={services}
        transportOptions={TRANSPORT_OPTIONS}
        flightOptions={flightOptions}
        passportMinDate="2027-01-03"
        passportMinLabel="3rd January 2027"
        passportRequired
      />
      <div className="mbk-squad">
        <p className="mbk-squad-text">
          Get your squad ready!
          <br />
          Invite your co-travelers to onboard.
        </p>
        <div className="mbk-share">
          <span className="mbk-share-label">Get Your Co-Travelers Onboard!</span>
          <button className="mbk-share-btn" type="button" onClick={shareInvite}>
            <img src={ICON.peopleAdd} width={20} height={20} alt="" aria-hidden />
            <span>{shared ? "Copied!" : "Share"}</span>
          </button>
        </div>
      </div>
    </div>
  );

  const paymentsTab = (
    <>
      {summary}
      {strip}
      <section className="mbk-bill">
        <div className="mbk-bill-head">
          <img src={ICON.receipt} width={16} height={16} alt="" aria-hidden />
          <span>Bill Summary</span>
          <img className="mbk-bill-vrule" src={ICON.vrule} alt="" aria-hidden />
          <span>Travellers: {travelers}</span>
        </div>
        <div className="mbk-bill-lines">
          {bill.items.map((it) => (
            <div className="mbk-bill-line" key={it.label}>
              <span>{it.label}</span>
              <span>{it.value}</span>
            </div>
          ))}
        </div>
        <div className="mbk-bill-line mbk-bill-line--total">
          <span>{kind === "flight" ? "Total Cost" : "Total Trip Cost"}</span>
          <span>{bill.total}</span>
        </div>
        <img className="mbk-rule" src={ICON.payRule} alt="" aria-hidden />
        <div className="mbk-bill-sums">
          <div>
            <span>Amount Paid:</span>
            <span>&#8377;{amountPaid}/-</span>
          </div>
          <div>
            <span>Balance Due:</span>
            <span>&#8377;{dueBalance}/-</span>
          </div>
        </div>
      </section>
      {strip}
      <section className="mbk-txns">
        <div className="mbk-section-head">
          <img src={ICON.bank} width={16} height={16} alt="" aria-hidden />
          <span>Transactions</span>
        </div>
        <div className="mbk-txn-list">
          {TRANSACTIONS.map((t, i) => (
            <button
              className="mbk-txn"
              type="button"
              key={t.ref}
              aria-expanded={openTxn === i}
              onClick={() => setOpenTxn((o) => (o === i ? null : i))}
            >
              <span className="mbk-txn-top">
                <span className="mbk-txn-ref">Reference No. {t.ref}</span>
                <span className="mbk-txn-amount">
                  {t.amount}
                  <img
                    className={`mbk-txn-caret${openTxn === i ? " mbk-txn-caret--open" : ""}`}
                    src={ICON.txnDrop}
                    width={24}
                    height={13.86}
                    alt=""
                    aria-hidden
                  />
                </span>
              </span>
              <span className="mbk-txn-date">{t.date}</span>
              {openTxn === i && (
                <span className="mbk-txn-detail">
                  <span>Payment Mode: {t.mode}</span>
                  <span>Status: {t.status}</span>
                </span>
              )}
            </button>
          ))}
        </div>
      </section>
      {strip}
      <section className="mbk-gst">
        <div className="mbk-section-head">
          <span>GST Details</span>
        </div>
        {rows(
          [
            ["GST Number", GST.number],
            ["Business Name", GST.business],
          ],
          " mbk-rows--gst",
        )}
      </section>
      {strip}
    </>
  );

  const cancelledTab = (
    <>
      {summary}
      {strip}
      <section className="mbk-contacts">
        <div className="mbk-contact-group">
          <span className="mbk-contact-title">Primary Contact:</span>
          <span>{CANCEL_CONTACT.primary.name}</span>
          <span className="mbk-contact-split">
            <span>{CANCEL_CONTACT.primary.phone}</span>
            <span>{CANCEL_CONTACT.primary.email}</span>
          </span>
        </div>
        <div className="mbk-contact-group">
          <span className="mbk-contact-title">Co-Travelers:&nbsp;{travelers}</span>
          {CANCEL_CONTACT.co.map((c, i) => (
            <Fragment key={c.email}>
              {i > 0 && <img className="mbk-rule" src={ICON.contactRule} alt="" aria-hidden />}
              <span className="mbk-contact-person">
                <span>{c.name}</span>
                <span className="mbk-contact-split">
                  <span>{c.phone}</span>
                  <span>{c.email}</span>
                </span>
              </span>
            </Fragment>
          ))}
        </div>
        <img className="mbk-rule" src={ICON.payRule} alt="" aria-hidden />
      </section>
      <section className="mbk-cancel-box">
        <div className="mbk-charges">
          <p className="mbk-charges-title">Cancellation Charges</p>
          <p>Cancellation charges and final settlement will be updated after we process you request.</p>
        </div>
        <button className="mbk-withdraw" type="button" onClick={() => withdrawCancellation(ref)}>
          Withdraw Cancellation Request
        </button>
        <div className="mbk-help">
          <span className="mbk-help-text">Need help with you booking?</span>
          <div className="mbk-help-btns">
            <a className="mbk-help-btn" href={`tel:${SUPPORT_PHONE}`} aria-label="Call support">
              <img src={ICON.call} width={18} height={18} alt="" aria-hidden />
            </a>
            <a
              className="mbk-help-btn mbk-help-btn--wa"
              href={`https://wa.me/${SUPPORT_PHONE.slice(1)}?text=${encodeURIComponent(`Hi, I need help with my booking ${ref}`)}`}
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp support"
            >
              <img src={ICON.whatsapp} width={17.871} height={18} alt="" aria-hidden />
            </a>
          </div>
        </div>
      </section>
      {strip}
    </>
  );

  return (
    <div className={`mbk-page${showDueBar ? " mbk-page--due" : ""}`}>
      <MobileAccountHeader
        title={HEADER_PREFIX[kind]}
        suffix={ref}
        right="close"
        onBack={goBack}
        onClose={() => nav.push("/bookings")}
      />

      <nav className="mbk-tabs" aria-label="Booking sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`mbk-tab${tab === t.key ? " mbk-tab--active" : ""}`}
            aria-current={tab === t.key ? "page" : undefined}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className={`mbk-body${tab === "co" ? " mbk-body--co" : ""}`}>
        {tab === "kyc" && kycTab}
        {tab === "co" && coTab}
        {tab === "payments" && (cancelled ? cancelledTab : paymentsTab)}
        {tab !== "co" && <EndMark variant="watermark" />}
      </div>

      {showDueBar && (
        <div className="mbk-due-bar">
          <div className="mbk-due-info">
            <span className="mbk-due-label">Due Balance</span>
            <span className="mbk-due-amount">&#8377;{dueBalance}/-</span>
          </div>
          <CtaButton className="mbk-due-btn" onClick={payDueBalance}>
            Pay Due Balance
          </CtaButton>
        </div>
      )}

      <CancelBookingSheet
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onRequestCancellation={() => {
          requestCancellation(ref);
          goToCancellation();
        }}
        onContactSupport={() => {
          setCancelOpen(false);
          window.dispatchEvent(new Event("wanderon:open-enquire"));
        }}
      />

      <CoTravellerModal
        key={editPrimary ? "primary-open" : "primary-closed"}
        open={editPrimary}
        initial={primary}
        onSave={(d) => {
          setPrimary((p) => ({ ...p, ...d }));
          setEditPrimary(false);
        }}
        onClose={() => setEditPrimary(false)}
      />
    </div>
  );
}

/** Visa summary under the banner (Figma 10127:39130). */
function VisaSummary({ visa }: { visa: VisaBooking }) {
  return (
    <div className="mbk-visa">
      <p className="mbk-visa-title">{visa.visaTitle}</p>
      <div className="mbk-visa-dur">
        <span className="mbk-visa-dur-label">
          <img src={ICON.calendar} width={16} height={16} alt="" aria-hidden />
          Visa Duration:
        </span>
        <span className="mbk-visa-dur-row">
          <span>{visa.dateRange}</span>
          <span>{visa.visaDuration}</span>
        </span>
      </div>
    </div>
  );
}

/** Flight summary under the banner (Figma 10224:21037). */
function FlightSummary({ flight }: { flight: FlightBooking }) {
  return (
    <div className="mbk-flight">
      <div className="mbl-flight-head">
        <div className="mbl-flight-head-row">
          <span className="mbl-flight-route">
            <span className="mbl-flight-plane">
              <img src={ICON.plane} width={16} height={16} alt="" aria-hidden />
            </span>
            {flight.routeTitle}
          </span>
          <span className="mbl-flight-id">
            <img src={ICON.dot} width={4} height={4} alt="" aria-hidden />
            Booking ID: {flight.ref}
          </span>
        </div>
        <img className="mbk-rule" src={ICON.flightRule} alt="" aria-hidden />
      </div>
      <FlightLeg flight={flight} />
      <div className="mbl-note">
        <img src={ICON.info} width={16} height={16} alt="" aria-hidden />
        <span>{flight.note}</span>
      </div>
    </div>
  );
}

export default MyBookingView;
