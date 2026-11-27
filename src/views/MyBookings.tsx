import { useState, type KeyboardEvent, type MouseEvent } from "react";
import EndMark from "@/components/ui/EndMark";
import MobileAccountHeader from "@/components/MobileAccountHeader";
import DesktopMyBookings from "@/components/desktop/DesktopMyBookings";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useAppNav } from "@/hooks/useAppNav";
import { useBooking } from "@/context/BookingContext";
import {
  getBookings,
  getVisaBookings,
  getFlightBookings,
  type BookingSummary,
  type BookingsTabKey,
  type VisaBooking,
  type FlightBooking,
} from "@/repositories";
import "./MyBookings.css";

const TRIP_THUMB = "/figma/my-booking/trip-thumb.png";
const MB = "/figma/m-bookings/";
const ICON = {
  luggage: "/figma/desktop-account/icon-luggage.svg",
  location: "/figma/desktop-account/icon-location.svg",
  download: "/figma/desktop-bookings/icon-download.svg",
  calendar: "/figma/desktop-bookings/icon-calendar.svg",
  pin: "/figma/desktop-bookings/icon-pin.svg",
  plane: "/figma/desktop-booking-detail/icon-travel.svg",
  dot: "/figma/desktop-booking-detail/dot-4.svg",
  info: "/figma/booking-travellers/icon-info.svg",
  takeoff: `${MB}icon-takeoff.svg`,
  routeLine: `${MB}route-line.svg`,
  cardRule: `${MB}card-rule.svg`,
  flightRule: `${MB}flight-rule.svg`,
};

/** Booking categories (Figma 10059:19599 / 10059:19919 / 10059:21192). */
const CATEGORIES = ["Trips", "Visa", "Flights"] as const;
type Category = (typeof CATEGORIES)[number];

/** Header title per category, exactly as in the frames. */
const HEADER_TITLE: Record<Category, string> = {
  Trips: "My Bookings",
  Visa: "My Bookings / Visa",
  Flights: "My Bookings / Flights",
};

/** Trip status chips — the frame adds "Ongoing" between Upcoming and Completed. */
type ChipKey = BookingsTabKey | "ongoing";
const CHIPS: { key: ChipKey; label: string }[] = [
  { key: "upcoming", label: "Upcoming" },
  { key: "ongoing", label: "Ongoing" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

/** Invoice / receipt links sit inside a clickable card — don't open the card. */
const stop = (e: MouseEvent) => e.stopPropagation();

/** Mobile "My Bookings" (Figma 10059:19599). Desktop has its own layout. */
export default function MyBookings() {
  const isDesktop = useIsDesktop();
  const nav = useAppNav();
  const { statusOf } = useBooking();
  const [category, setCategory] = useState<Category>("Trips");
  const [chip, setChip] = useState<ChipKey>("upcoming");

  if (isDesktop) return <DesktopMyBookings />;

  const effectiveTab = (b: BookingSummary): BookingsTabKey =>
    statusOf(b.ref) === "cancelled" ? "cancelled" : b.category;

  const bookings = getBookings();
  const inChip = (k: ChipKey) => (k === "ongoing" ? [] : bookings.filter((b) => effectiveTab(b) === k));
  const visible = inChip(chip);

  const openBooking = (b: BookingSummary) => {
    const [pickUpDate, dropDate] = b.dateRange.split(" - ").map((s) => s.trim());
    nav.push(`/bookings/${b.ref}`, {
      state: {
        from: "list",
        ref: b.ref,
        tripTitle: b.tripTitle,
        tripName: b.tripTitle,
        travelers: b.travelers,
        startDate: b.dateRange,
        durationLabel: b.durationLabel,
        pickUp: b.pickUp,
        drop: b.drop,
        pickUpDate: pickUpDate || b.dateRange,
        dropDate: dropDate || "",
        amountPaid: b.amountPaid,
        dueBalance: b.dueBalance,
      },
    });
  };

  /** Visa / flight cards open their booking detail by ref. */
  const openRef = (ref: string) => nav.push(`/bookings/${ref}`, { state: { from: "list", ref } });
  const cardKeys = (open: () => void) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  };

  return (
    <div className="mbl-page">
      <MobileAccountHeader title={HEADER_TITLE[category]} right="menu" />

      <nav className="mbl-tabs" aria-label="Booking type">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            className={`mbl-tab${category === c ? " mbl-tab--active" : ""}`}
            aria-current={category === c ? "page" : undefined}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </nav>

      <div className="mbl-body">
        {category === "Trips" && (
          <>
            <div className="mbl-chips" role="tablist" aria-label="Booking status">
              {CHIPS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  role="tab"
                  aria-selected={chip === c.key}
                  className={`mbl-chip${chip === c.key ? " mbl-chip--active" : ""}`}
                  onClick={() => setChip(c.key)}
                >
                  {c.label} ({inChip(c.key).length})
                </button>
              ))}
            </div>

            {visible.length === 0 ? (
              <p className="mbl-empty">No {chip} trips yet.</p>
            ) : (
              visible.map((b) => {
                const status = statusOf(b.ref);
                const open = () => openBooking(b);
                return (
                  <div
                    key={b.ref + b.dateRange}
                    className="mbl-card"
                    role="link"
                    tabIndex={0}
                    onClick={open}
                    onKeyDown={cardKeys(open)}
                  >
                    <div className="mbl-card-top">
                      <div className="mbl-card-head">
                        <span>Booking ID: {b.ref}</span>
                        <span>Travellers: {b.travelers}</span>
                      </div>
                      <img className="mbl-rule" src={ICON.cardRule} alt="" aria-hidden />
                      <div className="mbl-card-trip">
                        <img className="mbl-card-thumb" src={TRIP_THUMB} alt="" loading="lazy" />
                        <p className="mbl-card-title">{b.tripTitle}</p>
                      </div>
                      <img className="mbl-rule" src={ICON.cardRule} alt="" aria-hidden />
                    </div>

                    <div className="mbl-card-dates">
                      <span className="mbl-card-duration">
                        <img src={ICON.luggage} width={8.205} height={12} alt="" aria-hidden />
                        {b.dateRange}
                      </span>
                      <span>{b.durationLabel}</span>
                    </div>

                    <div className="mbl-card-route">
                      <div className="mbl-card-place">
                        <span className="mbl-card-tag">
                          <img src={ICON.location} width={8} height={10} alt="" aria-hidden />
                          Pick Up
                        </span>
                        <span className="mbl-card-name">{b.pickUp}</span>
                      </div>
                      <div className="mbl-card-place mbl-card-place--right">
                        <span className="mbl-card-tag">
                          <img src={ICON.location} width={8} height={10} alt="" aria-hidden />
                          Drop
                        </span>
                        <span className="mbl-card-name">{b.drop}</span>
                      </div>
                    </div>

                    <div className="mbl-card-foot">
                      {status === "cancellation_requested" && (
                        <span className="mbl-status mbl-status--cancel">Cancel request is in progress</span>
                      )}
                      {status === "cancelled" && (
                        <span className="mbl-status mbl-status--cancel">Booking cancelled</span>
                      )}
                      <button type="button" className="mbl-invoice" onClick={stop}>
                        Download Invoice
                        <img src={ICON.download} width={20} height={20} alt="" aria-hidden />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}

        {category === "Visa" && <VisaList items={getVisaBookings()} onOpen={openRef} onKey={cardKeys} />}
        {category === "Flights" && <FlightList items={getFlightBookings()} onOpen={openRef} onKey={cardKeys} />}
      </div>

      <EndMark variant="watermark" />
    </div>
  );
}

type ListProps<T> = {
  items: T[];
  onOpen: (ref: string) => void;
  onKey: (open: () => void) => (e: KeyboardEvent) => void;
};

/** "Fully Paid" chip + "Download Receipt" row shared by visa and flight cards. */
function ReceiptRow({ status }: { status: string }) {
  return (
    <div className="mbl-rc-foot">
      <span className="mbl-paid">{status}</span>
      <button type="button" className="mbl-receipt" onClick={stop}>
        Download Receipt
        <img src={ICON.download} width={20} height={20} alt="" aria-hidden />
      </button>
    </div>
  );
}

/** Visa tab — Figma 10059:19919 (no status chips). */
function VisaList({ items, onOpen, onKey }: ListProps<VisaBooking>) {
  if (items.length === 0) return <p className="mbl-empty">No visa bookings yet.</p>;
  return (
    <>
      {items.map((v) => (
        <div
          key={v.ref}
          className="mbl-visa"
          role="link"
          tabIndex={0}
          onClick={() => onOpen(v.ref)}
          onKeyDown={onKey(() => onOpen(v.ref))}
        >
          <div className="mbl-visa-top">
            <p className="mbl-visa-title">{v.visaTitle}</p>
            <div className="mbl-visa-meta">
              <span className="mbl-visa-meta-item">
                <img src={ICON.calendar} width={20} height={20} alt="" aria-hidden />
                {v.dateRange.split(" - ")[0]}
              </span>
              <span className="mbl-visa-meta-item">
                <img src={ICON.pin} width={20} height={20} alt="" aria-hidden />
                {v.country}
              </span>
              <span>{v.ref}</span>
            </div>
          </div>
          <p className="mbl-visa-decision">Decision by {v.decisionBy}</p>
          <ReceiptRow status={v.paymentStatus} />
        </div>
      ))}
    </>
  );
}

/** Flights tab — Figma 10059:21192 (no status chips). */
function FlightList({ items, onOpen, onKey }: ListProps<FlightBooking>) {
  if (items.length === 0) return <p className="mbl-empty">No flight bookings yet.</p>;
  return (
    <>
      {items.map((f) => (
        <div
          key={f.ref}
          className="mbl-flight"
          role="link"
          tabIndex={0}
          onClick={() => onOpen(f.ref)}
          onKeyDown={onKey(() => onOpen(f.ref))}
        >
          <div className="mbl-flight-head">
            <div className="mbl-flight-head-row">
              <span className="mbl-flight-route">
                <span className="mbl-flight-plane">
                  <img src={ICON.plane} width={16} height={16} alt="" aria-hidden />
                </span>
                {f.routeTitle}
              </span>
              <span className="mbl-flight-id">
                <img src={ICON.dot} width={4} height={4} alt="" aria-hidden />
                Booking ID: {f.ref}
              </span>
            </div>
            <img className="mbl-rule" src={ICON.flightRule} alt="" aria-hidden />
          </div>
          <FlightLeg flight={f} />
          <div className="mbl-note">
            <img src={ICON.info} width={16} height={16} alt="" aria-hidden />
            <span>{f.note}</span>
          </div>
          <ReceiptRow status={f.paymentStatus} />
        </div>
      ))}
    </>
  );
}

/** IGI ✈ ---- date ---- ✈ CDG with dates and airports underneath. */
export function FlightLeg({ flight: f }: { flight: FlightBooking }) {
  return (
    <div className="mbl-leg">
      <div className="mbl-leg-end">
        <span className="mbl-leg-code-row">
          <span className="mbl-leg-code">{f.fromCode}</span>
          <span className="mbl-leg-icon">
            <img src={ICON.takeoff} width={13.2} height={13.2} alt="" aria-hidden />
          </span>
        </span>
        <span className="mbl-leg-info">
          <span>{f.departDate}</span>
          <span className="mbl-leg-airport">{f.fromAirport}</span>
        </span>
      </div>
      <div className="mbl-leg-mid">
        <img className="mbl-leg-line" src={ICON.routeLine} alt="" aria-hidden />
        <span className="mbl-leg-pill">{f.departDate}</span>
      </div>
      <div className="mbl-leg-end mbl-leg-end--right">
        <span className="mbl-leg-code-row">
          <span className="mbl-leg-icon">
            <img src={ICON.takeoff} width={13.2} height={13.2} alt="" aria-hidden />
          </span>
          <span className="mbl-leg-code">{f.toCode}</span>
        </span>
        <span className="mbl-leg-info">
          <span>{f.arriveDate}</span>
          <span className="mbl-leg-airport">{f.toAirport}</span>
        </span>
      </div>
    </div>
  );
}
