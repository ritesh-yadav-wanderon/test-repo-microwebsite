import { useEffect, useRef, useState } from "react";
import { formatINR, type Checkout } from "@/hooks/useCheckout";
import {
  allocated,
  bookingGender,
  bookingNotes,
  type BookingFor,
  hasRequiredServices,
  requiredServicesHint,
  visibleRooms,
  type FlightOption,
  type RoomOption,
  type TransportOption,
} from "@/repositories";
import { C, CtaBar, HintTag, Icon, Price, Qty, SectionHead, SmallCheck, inr } from "./parts";

const ROOM_INFO = {
  private: "A private room is booked only for you and your companions — no other travellers share it.",
  shared: "Room sharing places you with fellow travellers of the same gender in a shared room.",
};

/** "Your Trip" package card + offer strip (Figma 11029:69940). */
export function TripSummary({ co }: { co: Checkout }) {
  const t = co.trip;
  return (
    <section className="co-trip" aria-label="Your trip">
      <SectionHead icon={<Icon name="icon-bag.svg" />} title="Your Trip" />
      <div className="co-trip-cardwrap">
        <div className="co-trip-card">
          <div className="co-trip-top">
            <img className="co-trip-thumb" src={t.image} alt="" width={70} height={70} />
            <p className="co-trip-title">{t.title}</p>
          </div>
          {(t.dateRange || t.durationLabel) && (
            <div className="co-trip-dur">
              <span className="co-label-sm">
                <Icon name="icon-calendar.svg" />
                Trip Duration:
              </span>
              <div className="co-trip-dur-row">
                <span>{t.dateRange}</span>
                <span>{t.durationLabel}</span>
              </div>
            </div>
          )}
          {(t.pickUp || t.drop) && (
            <>
              <img className="co-trip-divider" src={`${C}line-dotted.svg`} alt="" aria-hidden />
              <div className="co-trip-pd">
                <div>
                  <span className="co-label-sm">
                    <Icon name="icon-location.svg" w={10} h={12} />
                    Pick Up
                  </span>
                  <p>{t.pickUp}</p>
                </div>
                <div className="co-trip-pd-right">
                  <span className="co-label-sm">
                    <Icon name="icon-location.svg" w={10} h={12} />
                    Drop
                  </span>
                  <p>{t.drop}</p>
                </div>
              </div>
            </>
          )}
          {t.cities.length > 0 && (
            <div className="co-trip-cities">
              {t.cities.map((c, i) => (
                <span
                  key={`${c}-${i}`}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  {i > 0 && <img src={`${C}dot.svg`} width={3} height={3} alt="" aria-hidden />}
                  {c}
                </span>
              ))}
            </div>
          )}
        </div>
        {t.offer && (
          <div className="co-trip-offer">
            <Icon name="icon-celebrate.svg" size={24} />
            <div>
              <span className="co-trip-offer-amt">{t.offer.amountLabel}</span>
              <span className="co-trip-offer-title">{t.offer.title}</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const BOOKING_FOR: { value: BookingFor; label: string; icon: string }[] = [
  { value: "female", label: "Female Only", icon: "booking-female.png" },
  { value: "male", label: "Male Only", icon: "booking-male.png" },
  { value: "mixed", label: "Mixed Gender", icon: "booking-mixed.png" },
];

/** "Booking For ?" — Female Only / Male Only / Mixed Gender (Figma 12111:38001). */
function BookingForPicker({ value, onChange }: { value: BookingFor; onChange: (v: BookingFor) => void }) {
  return (
    <div className="co-bookfor">
      <span className="co-row-label" id="co-bookfor-label">
        <span className="co-head-icon">
          <Icon name="icon-women.svg" />
        </span>
        Booking For ?
      </span>
      <div className="co-bookfor-opts" role="radiogroup" aria-labelledby="co-bookfor-label">
        {BOOKING_FOR.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            className={`co-bookfor-opt${value === o.value ? " co-bookfor-opt--on" : ""}`}
            onClick={() => onChange(o.value)}
          >
            <span className="co-bookfor-face">
              <span className="co-bookfor-inner">
                <img src={`${C}${o.icon}`} width={20} height={20} alt="" aria-hidden />
                {o.label}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Transport fare (Figma 11029:70031): price · struck price · "per person",
 *  with the rider/fuel note underneath. */
function TransportPrice({ t }: { t: TransportOption }) {
  return (
    <div className="co-tprice">
      <div className="co-tprice-row">
        <span className="co-price-val">{inr(t.cost)}</span>
        {t.slashedCost > t.cost && (
          <span className="co-strike">
            <Icon name="icon-rupee-strike.svg" size={10} />
            {formatINR(t.slashedCost)}/-
          </span>
        )}
        <span className="co-tprice-unit">per person</span>
      </div>
      {t.note && <span className="co-price-unit">{t.note}</span>}
    </div>
  );
}

function TransportRow({ t, co, max }: { t: TransportOption; co: Checkout; max: number }) {
  const n = co.selection.transport[t.id] ?? 0;
  return (
    <div className="co-transport">
      <div className="co-transport-info">
        <img className="co-transport-img" src={t.image} alt="" width={59} height={45} />
        <div className="co-transport-text">
          <span className="co-transport-name">{t.label}</span>
          <TransportPrice t={t} />
        </div>
      </div>
      <Qty
        value={n}
        step={t.riders}
        max={n + max}
        label={`${t.label} riders`}
        onChange={(v) => co.setCount("transport", t.id, v)}
      />
    </div>
  );
}

function RoomCard({ r, co, max }: { r: RoomOption; co: Checkout; max: number }) {
  const [info, setInfo] = useState(false);
  const qty = co.selection.rooms[r.id] ?? 0;
  const isPrivate = r.kind === "private";
  // Transport-priced trips (Ladakh): rooms sit on top of the fare, so each
  // card says whether it's included or an add-on.
  const isAddOn = co.catalog.roomPricing === "addOn";
  const badge = isAddOn ? (r.cost === 0 ? "No Additional Cost" : "Add-On") : null;
  return (
    <div className="co-room">
      <div className="co-room-img">
        <img src={r.image} alt="" loading="lazy" />
        {badge && <span className="co-badge">{badge}</span>}
      </div>
      <div className="co-room-body">
        <div className="co-row">
          <span className="co-room-name">{r.label}</span>
          <span className="co-occ">
            <Icon name="icon-group.svg" />
            Occupancy: {r.occupancy}
          </span>
        </div>
        <div className="co-row">
          <Price value={r.cost} plus inline />
          <Qty
            value={qty}
            max={qty + Math.floor(max / (isPrivate ? r.occupancy : 1))}
            label={r.label}
            unit={isPrivate ? ["Room", "Rooms"] : ["Traveller", "Travellers"]}
            onChange={(v) => co.setCount("rooms", r.id, v)}
          />
        </div>
        {r.note && <p className="co-room-note">{r.note}</p>}
        <button type="button" className="co-info-link" aria-expanded={info} onClick={() => setInfo((v) => !v)}>
          <Icon name="icon-info-yellow.svg" size={14} />
          {isPrivate ? "What’s private room?" : "What’s room sharing?"}
        </button>
        {info && <p className="co-info-text">{isPrivate ? ROOM_INFO.private : ROOM_INFO.shared}</p>}
      </div>
    </div>
  );
}

function FlightCard({ f, co, max }: { f: FlightOption; co: Checkout; max: number }) {
  const n = co.selection.flights[f.id] ?? 0;
  return (
    <div className="co-flight">
      <div className="co-flight-head">
        <span className="co-flight-logo" style={f.logoBg ? { background: f.logoBg } : undefined}>{f.logo && <img src={f.logo} alt="" />}</span>
        <div>
          <div>{f.airline}</div>
          <div>{f.route}</div>
        </div>
      </div>
      <div className="co-flight-path">
        <span className="co-flight-node">
          <Icon name="flight-takeoff.svg" size={12} />
        </span>
        <img className="co-flight-line" src={`${C}flight-line.svg`} alt="" aria-hidden />
        <span className="co-flight-node">
          <Icon name="flight-land.svg" size={12} />
        </span>
        <span className="co-flight-meta">
          <span>{f.duration}</span>
          <span>{f.stops}</span>
        </span>
      </div>
      <div className="co-flight-ends">
        <div>
          <span>{f.from.airport}</span>
          <strong>{f.from.time}</strong>
        </div>
        <div>
          <span>{f.to.airport}</span>
          <strong>{f.to.time}</strong>
        </div>
      </div>
      <div className="co-flight-foot">
        <Price value={f.cost} slashed={f.slashedCost} />
        <Qty
          value={n}
          max={n + max}
          label={`${f.airline} flight travellers`}
          unit={["Traveller", "Travellers"]}
          onChange={(v) => co.setCount("flights", f.id, v)}
        />
      </div>
    </div>
  );
}

/** Step 1 — Services (Figma 11029:69938 with transport, 11592:31311 without). */
export default function ServicesStep({ co }: { co: Checkout }) {
  const { catalog, selection: sel } = co;
  const [open, setOpen] = useState({
    transport: true,
    rooms: true,
    flights: true,
    visa: true,
    insurance: true,
  });
  const [notesOpen, setNotesOpen] = useState(false);
  // "Continue to Book" appears once the Notes (the last section) comes into
  // view — or has been scrolled past — so the services and terms are seen first.
  const notesRef = useRef<HTMLDivElement>(null);
  const [notesReached, setNotesReached] = useState(false);
  useEffect(() => {
    const el = notesRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNotesReached(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setNotesReached(e.isIntersecting || e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const toggle = (k: keyof typeof open) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const a = allocated(catalog, sel);
  const left = {
    transport: Math.max(0, sel.travellers - a.transport),
    rooms: Math.max(0, sel.travellers - a.rooms),
    flights: Math.max(0, sel.travellers - a.flights),
  };
  const rooms = visibleRooms(catalog, sel);
  const errorText = co.errors.transport || co.errors.rooms;
  const canContinue = hasRequiredServices(catalog, sel);
  // Once the end of the page is reached with the button enabled, the button
  // stays in the bar even when scrolling back up.
  const [pinned, setPinned] = useState(false);
  if (notesReached && canContinue && !pinned) setPinned(true);

  // Female / male only drops any rooms of the other gender already picked.
  const setBookingFor = (bookingFor: BookingFor) => {
    const g = bookingGender({ bookingFor });
    const rooms = g
      ? Object.fromEntries(
          Object.entries(sel.rooms).filter(([id]) => {
            const rg = catalog.rooms.find((r) => r.id === id)?.gender;
            return !rg || rg === g;
          }),
        )
      : sel.rooms;
    co.patch({ bookingFor, rooms });
  };

  return (
    <>
      {/* One "Package Details" card on desktop; no box on mobile. */}
      <div className="co-group">
        <TripSummary co={co} />

        <div className="co-strip" />
        <section className="co-general" aria-label="Travellers">
          <BookingForPicker value={sel.bookingFor} onChange={setBookingFor} />
          <div className="co-rule" aria-hidden />
          <div className="co-row co-row--count">
            <span>Add no. of travellers</span>
            <Qty
              value={sel.travellers}
              label="number of travellers"
              onChange={(v) => co.patch({ travellers: Math.max(1, v) })}
            />
          </div>
        </section>
      </div>

      {catalog.transport.length > 0 && (
        <>
          <div className="co-strip" />
          <section aria-label="Select transport">
            <SectionHead
              icon={<Icon name="icon-villa.svg" />}
              title="Select Transport"
              open={open.transport}
              onToggle={() => toggle("transport")}
            />
            {open.transport && (
              <div className="co-list">
                <HintTag error={!!co.errors.transport}>
                  {co.errors.transport ?? "Add total number of travellers per selection"}
                </HintTag>
                {catalog.transport.map((t, i) => (
                  <div key={t.id} style={{ display: "contents" }}>
                    {i > 0 && <div className="co-sep" />}
                    <TransportRow t={t} co={co} max={left.transport} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {rooms.length > 0 && (
        <>
          <div className="co-strip" />
          <section aria-label="Select accommodation type">
            <SectionHead
              compact
              icon={<Icon name="icon-villa.svg" />}
              title="Select Accommodation Type"
              open={open.rooms}
              onToggle={() => toggle("rooms")}
            />
            {open.rooms && (
              <>
                <HintTag error={!!co.errors.rooms}>
                  {co.errors.rooms ?? "Add total number of travellers or rooms"}
                </HintTag>
                <div className="co-cards">
                  {rooms.map((r) => (
                    <RoomCard key={r.id} r={r} co={co} max={left.rooms} />
                  ))}
                </div>
              </>
            )}
          </section>
        </>
      )}

      {catalog.flights.length > 0 && (
        <>
          <div className="co-strip" />
          <section aria-label="Add flight">
            <SectionHead
              compact
              icon={<Icon name="icon-travel.svg" />}
              title="Add Flight"
              open={open.flights}
              onToggle={() => toggle("flights")}
            />
            {open.flights && (
              <>
                <HintTag>Add total number of travellers</HintTag>
                <div className="co-cards">
                  {catalog.flights.map((f) => (
                    <FlightCard key={f.id} f={f} co={co} max={left.flights} />
                  ))}
                  <p className="co-hint">Flight fares rarely stay this low. Add yours now before they go up.</p>
                </div>
              </>
            )}
          </section>
        </>
      )}

      {catalog.visa && (
        <>
          <div className="co-strip" />
          <section aria-label="Visa">
            <SectionHead
              compact
              icon={<Icon name="icon-passport.svg" />}
              title="Visa"
              open={open.visa}
              onToggle={() => toggle("visa")}
            />
            {open.visa && (
              <>
                <HintTag>Add total number of travellers</HintTag>
                <div className="co-addon">
                  <div className="co-row">
                    <Price value={catalog.visa.cost} />
                    <Qty
                      value={sel.visa}
                      max={sel.travellers}
                      label="visa travellers"
                      unit={["Traveller", "Travellers"]}
                      onChange={(v) => co.patch({ visa: v })}
                    />
                  </div>
                </div>
              </>
            )}
          </section>
        </>
      )}

      {catalog.insurance && (
        <>
          <div className="co-strip" />
          <section aria-label="Medical and baggage insurance">
            <SectionHead
              compact
              icon={<Icon name="icon-security.svg" />}
              title="Medical and Baggage Insurance"
              open={open.insurance}
              onToggle={() => toggle("insurance")}
            />
            {open.insurance && (
              <>
                <HintTag>Add total number of travellers</HintTag>
                <div className="co-addon">
                  <p className="co-addon-desc">
                    The price includes Medical and Baggage Insurance which covers all services included in the WanderOn
                    trip. International flights and any arrangements booked independently outside of the WanderOn trip
                    are excluded. Any pre-existing medical condition is also excluded.
                  </p>
                  <div className="co-row">
                    <Price value={catalog.insurance.cost} />
                    <Qty
                      value={sel.insurance}
                      max={sel.travellers}
                      label="insured travellers"
                      unit={["Traveller", "Travellers"]}
                      onChange={(v) => co.patch({ insurance: v })}
                    />
                  </div>
                </div>
              </>
            )}
          </section>
        </>
      )}

      <div className="co-strip" />
      <section aria-label="Flexible cancellation">
        <button
          type="button"
          className="co-flex"
          role="checkbox"
          aria-checked={sel.flexibleCancel}
          onClick={() => co.patch({ flexibleCancel: !sel.flexibleCancel })}
        >
          <span className="co-head-icon">
            <Icon name="icon-bag-inactive.svg" />
          </span>
          <span className="co-flex-text">
            <span>Flexible Cancellation</span>
            <span>{`+ ₹${formatINR(catalog.flexibleCancellation.cost)}/-`}</span>
          </span>
          <SmallCheck on={sel.flexibleCancel} />
        </button>
        <div className="co-addon">
          <p className="co-addon-desc">
            Want more flexibility with your booking? Purchase our Flexible Cancellation to cover your trip up to 1 day
            before departure.
          </p>
        </div>
      </section>

      <div className="co-strip" />
      <div className="co-notes-wrap" ref={notesRef}>
        <div className="co-notes">
          <button
            type="button"
            className="co-notes-toggle"
            aria-expanded={notesOpen}
            onClick={() => setNotesOpen((v) => !v)}
          >
            Notes
            <span className={`co-caret${notesOpen ? "" : " co-caret--closed"}`} aria-hidden>
              <Icon name="icon-caret-down.svg" size={24} />
            </span>
          </button>
          {notesOpen && (
            <ul className="co-notes-list">
              {bookingNotes(catalog).map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <CtaBar
        co={co}
        // Enabled once each offered category (transport, rooms) has a pick.
        label={canContinue ? "Continue to Book" : "Select a service"}
        disabled={!canContinue}
        onClick={co.continueFromServices}
        error={errorText}
        hint={requiredServicesHint(catalog, sel)}
        // Appears once the Notes have come into view.
        showButton={notesReached || pinned}
      />
    </>
  );
}
