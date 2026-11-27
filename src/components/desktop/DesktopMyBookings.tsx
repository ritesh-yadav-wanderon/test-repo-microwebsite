import { useState, type KeyboardEvent } from "react";
import { useAppNav } from "@/hooks/useAppNav";
import { useBooking } from "@/context/BookingContext";
import { ProfileRail, ProfileHeader, AccountBreadcrumbs } from "./DesktopProfile";
import EndMark from "@/components/ui/EndMark";
import {
  getBookings,
  getVisaBookings,
  getFlightBookings,
  type BookingSummary,
  type BookingsTabKey,
  type VisaBooking,
  type FlightBooking,
} from "@/repositories";
import "./DesktopProfile.css";
import "./DesktopMyBookings.css";

const A = "/figma/booking/";
const DA = "/figma/desktop-account/";
const TRIP_THUMB = "/figma/my-booking/trip-thumb.png";
const DB = "/figma/desktop-bookings/";

/** Booking categories across the top (Figma 7334:27206). Only Trips has data. */
const CATEGORIES = ["Trips", "Visa", "Flights", "Hotels", "Activities"] as const;
type Category = (typeof CATEGORIES)[number];

/** Desktop status chips add an "Ongoing" bucket between Upcoming and Completed. */
type PanelTab = BookingsTabKey | "ongoing";

const PANEL_TABS: { key: PanelTab; label: string }[] = [
  { key: "upcoming", label: "Upcoming" },
  { key: "ongoing", label: "Ongoing" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

/** Desktop "My Bookings" — account shell (header + left menu rail) with the
 *  Trips panel of booking cards on the right. Figma 7334:26892. */
export default function DesktopMyBookings() {
  const nav = useAppNav();
  const { statusOf } = useBooking();
  const [category, setCategory] = useState<Category>("Trips");
  const [tab, setTab] = useState<PanelTab>("upcoming");

  const effectiveTab = (b: BookingSummary): BookingsTabKey =>
    statusOf(b.ref) === "cancelled" ? "cancelled" : b.category;

  const bookings = category === "Trips" ? getBookings() : [];
  const inTab = (t: PanelTab) =>
    t === "ongoing" ? [] : bookings.filter((b) => effectiveTab(b) === t);
  const visible = inTab(tab);
  const cancellationRequests = bookings.filter(
    (b) => statusOf(b.ref) === "cancellation_requested"
  );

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

  /** Visa / flight cards open their booking detail page by ref. */
  const openRef = (ref: string) => nav.push(`/bookings/${ref}`);
  const cardKeys = (ref: string) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openRef(ref);
    }
  };

  const openCancellation = (ref: string) =>
    nav.push(`/bookings/${ref}/cancellation`, { state: { ref } });

  return (
    <div className="dpr dmbl">
      <ProfileHeader />

      <div className="dpr-body">
        <ProfileRail />

        {/* ── Trips panel ────────────────────────────────────── */}
        <div className="dmbl-panel">
          <AccountBreadcrumbs />
          <div className="dmbl-top">
            <div className="dmbl-heading">
              <h1 className="dmbl-title">{category}</h1>
              <p className="dmbl-subtitle">Every booking linked to your verified phone number</p>
            </div>

            <nav className="dmbl-cats" aria-label="Booking type">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`dmbl-cat${category === c ? " dmbl-cat--active" : ""}`}
                  aria-current={category === c ? "page" : undefined}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </nav>
          </div>

          {category === "Visa" ? (
            <VisaList items={getVisaBookings()} onOpen={openRef} onKey={cardKeys} />
          ) : category === "Flights" ? (
            <FlightList items={getFlightBookings()} onOpen={openRef} onKey={cardKeys} />
          ) : (
          <>
          <div className="dmbl-chips" role="tablist" aria-label="Booking status">
            {PANEL_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                className={`dmbl-chip${tab === t.key ? " dmbl-chip--active" : ""}`}
                onClick={() => setTab(t.key)}
              >
                {t.label} ({inTab(t.key).length})
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="dmbl-empty">
              No {tab} {category === "Trips" ? "trips" : category.toLowerCase()} yet.
            </p>
          ) : (
            <div className="dmbl-grid">
              {visible.map((b) => {
                const pendingCancel = statusOf(b.ref) === "cancellation_requested";
                const completed = effectiveTab(b) === "completed";
                return (
                  <div
                    key={b.ref + b.dateRange}
                    className={`dmbl-card${completed ? " dmbl-card--done" : ""}`}
                    role="link"
                    tabIndex={0}
                    onClick={() => openBooking(b)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openBooking(b);
                      }
                    }}
                  >
                    <div className="dmbl-card-head">
                      <span>Booking ID: {b.ref}</span>
                      <span>Travellers: {b.travelers}</span>
                    </div>
                    <img className="dmbl-card-rule" src={`${DA}card-rule.svg`} alt="" aria-hidden />

                    <div className="dmbl-card-trip">
                      <img className="dmbl-card-thumb" src={TRIP_THUMB} alt="" loading="lazy" />
                      <p className="dmbl-card-title">{b.tripTitle}</p>
                    </div>
                    <img className="dmbl-card-rule" src={`${DA}card-rule.svg`} alt="" aria-hidden />

                    <div className="dmbl-card-dates">
                      <span className="dmbl-card-duration">
                        <img loading="lazy" src={`${DA}icon-luggage.svg`} width={8.205} height={12} alt="" aria-hidden />
                        {b.dateRange}
                      </span>
                      <span>{b.durationLabel}</span>
                    </div>

                    <div className="dmbl-card-route">
                      <div className="dmbl-card-place">
                        <span className="dmbl-card-place-tag">
                          <img loading="lazy" src={`${DA}icon-location.svg`} width={8} height={10} alt="" aria-hidden />
                          Pick Up
                        </span>
                        <span className="dmbl-card-place-name">{b.pickUp}</span>
                      </div>
                      <div className="dmbl-card-place dmbl-card-place--right">
                        <span className="dmbl-card-place-tag">
                          <img loading="lazy" src={`${DA}icon-location.svg`} width={8} height={10} alt="" aria-hidden />
                          Drop
                        </span>
                        <span className="dmbl-card-place-name">{b.drop}</span>
                      </div>
                    </div>

                    <div className="dmbl-card-foot">
                      {pendingCancel ? (
                        <span className="dmbl-status dmbl-status--cancel">Cancel request is in progress</span>
                      ) : completed ? (
                        <span className="dmbl-status dmbl-status--done">Trip Completed</span>
                      ) : (
                        <span className="dmbl-status">{b.paymentStatus}</span>
                      )}

                      {/* Invoices are only issued once the trip is completed. */}
                      <button
                        type="button"
                        className="dmbl-invoice"
                        disabled={!completed}
                        onClick={(e) => e.stopPropagation()}
                      >
                        Download Invoice
                        <img src={`${DA}icon-download.svg`} width={20} height={20} alt="" aria-hidden />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {cancellationRequests.length > 0 && (
            <button
              className="dmbl-cancel-btn"
              type="button"
              onClick={() => openCancellation(cancellationRequests[0].ref)}
            >
              <img loading="lazy" src={`${A}icon-bag-inactive.svg`} width={16} height={16} alt="" aria-hidden />
              <span>View Cancellation Request ({cancellationRequests.length})</span>
            </button>
          )}
          </>
          )}
          {/* Grey sign-off closes the content column, not the page */}
          <EndMark variant="watermark" />
        </div>
      </div>

      {/* ── Footer ─────────────────────────────────────────── */}
      <footer className="dpr-footer">
        <p>&copy; WANDERON EXPERIENCES PVT LTD, All rights reserved.</p>
      </footer>
    </div>
  );
}

type CardProps<T> = {
  items: T[];
  onOpen: (ref: string) => void;
  onKey: (ref: string) => (e: KeyboardEvent) => void;
};

/** Paid chip + "Download Receipt" row shared by visa and flight cards. */
function ReceiptRow({ status }: { status: string }) {
  return (
    <div className="dmbl-rc-foot">
      <span className="dmbl-paid">{status}</span>
      <button type="button" className="dmbl-invoice" onClick={(e) => e.stopPropagation()}>
        Download Receipt
        <img src={`${DB}icon-download.svg`} width={20} height={20} alt="" aria-hidden />
      </button>
    </div>
  );
}

/** Visa tab — Figma 7349:19811 (no status chips on this tab). */
function VisaList({ items, onOpen, onKey }: CardProps<VisaBooking>) {
  if (items.length === 0) return <p className="dmbl-empty">No visa bookings yet.</p>;
  return (
    <div className="dmbl-list">
      {items.map((v) => (
        <div
          key={v.ref}
          className="dmbl-visa"
          role="link"
          tabIndex={0}
          onClick={() => onOpen(v.ref)}
          onKeyDown={onKey(v.ref)}
        >
          <div className="dmbl-visa-top">
            <p className="dmbl-visa-title">{v.visaTitle}</p>
            <div className="dmbl-visa-meta">
              <span className="dmbl-visa-meta-item">
                <img src={`${DB}icon-calendar.svg`} width={20} height={20} alt="" aria-hidden />
                {v.dateRange.split(" - ")[0]}
              </span>
              <span className="dmbl-visa-meta-item">
                <img src={`${DB}icon-pin.svg`} width={20} height={20} alt="" aria-hidden />
                {v.country}
              </span>
              <span>Booking ID {v.ref}</span>
            </div>
          </div>
          <p className="dmbl-visa-decision">Decision by {v.decisionBy}</p>
          <ReceiptRow status={v.paymentStatus} />
        </div>
      ))}
    </div>
  );
}

/** Flights tab — Figma 7349:20359 / 10038:11233 (no status chips on this tab). */
function FlightList({ items, onOpen, onKey }: CardProps<FlightBooking>) {
  if (items.length === 0) return <p className="dmbl-empty">No flight bookings yet.</p>;
  return (
    <div className="dmbl-list">
      {items.map((f) => (
        <div
          key={f.ref}
          className="dmbl-flight"
          role="link"
          tabIndex={0}
          onClick={() => onOpen(f.ref)}
          onKeyDown={onKey(f.ref)}
        >
          <div className="dmbl-flight-head">
            <div className="dmbl-flight-head-left">
              <span className="dmbl-flight-route">
                <span className="dmbl-flight-plane">
                  <img src={`${DB}icon-plane.svg`} width={16} height={16} alt="" aria-hidden />
                </span>
                {f.routeTitle}
              </span>
              <img src={`${DB}dot.svg`} width={4} height={4} alt="" aria-hidden />
              <span>Booking ID: {f.ref}</span>
            </div>
            <span>Travellers: {f.travelers}</span>
          </div>
          <img className="dmbl-card-rule" src={`${DB}card-rule.svg`} alt="" aria-hidden />

          <div className="dmbl-flight-body">
            <div className="dmbl-flight-codes">
              <span className="dmbl-flight-end">
                <span className="dmbl-flight-code">{f.fromCode}</span>
                <span className="dmbl-flight-icon">
                  <img src={`${DB}icon-takeoff.svg`} width={24} height={24} alt="" aria-hidden />
                </span>
              </span>
              <span className="dmbl-flight-line">
                <img src={`${DB}route-line.svg`} alt="" aria-hidden />
                <span className="dmbl-flight-pill">{f.departDate}</span>
              </span>
              <span className="dmbl-flight-end">
                <span className="dmbl-flight-icon">
                  <img src={`${DB}icon-land.svg`} width={24} height={24} alt="" aria-hidden />
                </span>
                <span className="dmbl-flight-code">{f.toCode}</span>
              </span>
            </div>
            <div className="dmbl-flight-airports">
              <div className="dmbl-flight-airport">
                <span>{f.departDate}</span>
                <span>{f.fromAirport}</span>
              </div>
              <div className="dmbl-flight-airport dmbl-flight-airport--right">
                <span>{f.arriveDate}</span>
                <span>{f.toAirport}</span>
              </div>
            </div>
          </div>

          <div className="dmbl-flight-note">
            <img src={`${DB}icon-info.svg`} width={16} height={16} alt="" aria-hidden />
            <span>{f.note}</span>
          </div>
          <ReceiptRow status={f.paymentStatus} />
        </div>
      ))}
    </div>
  );
}
