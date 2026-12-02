// Checkout catalog: everything the 3-step booking flow (Services → Traveller
// Details → Payment) can sell for one trip, mapped from a product document.
//
// Prices come from the chosen batch's `costing` when it has one, else the
// product's own `costing`. Two costing shapes exist in `new-trip-data`:
//  - "transport" (Ladakh & other bike trips): the fare is per mode of
//    transport (RE Himalayan, self bike, seat-in-coach…); rooms are add-ons
//    on top of it, described by the product's `checkout.accommodation`.
//  - "accommodation" (everything else): the fare is per room-sharing type.
// Optional extras (flights, visa, insurance, flexible cancellation, the offer
// banner) live under the product's `checkout` object; a section only renders
// when its data exists.

import { isRecord } from "./core/http";
import { IMAGE_WIDTHS, sizedImageUrl } from "./core/images";
import { FLEX_CANCEL_PP, GST_RATE, TCS_RATE, WANDERON_DISCOUNT } from "./bookingRepository";

export {
  CHECKOUT_COUPONS,
  EB_PASSES,
  WALLET_BALANCE,
  GST_STATES,
  PIN_VOUCHERS,
  verifyVoucher,
  type CheckoutCoupon,
  type PinVoucher,
  type VoucherKind,
  type VoucherCheck,
} from "./fixtures/checkoutOffers";

const C = "/figma/checkout/";

export interface CheckoutTrip {
  slug: string;
  title: string;
  /** Short name for the CTA tag, e.g. "Ladakh Trip". */
  tripName: string;
  image: string;
  /** ISO start date of the chosen batch, when known. */
  batchDate: string;
  dateRange: string;
  /** "9 Aug - 19 Aug 2026" — the sticky CTA tag. */
  shortDateRange: string;
  durationLabel: string;
  pickUp: string;
  drop: string;
  /** "3N Paris", "3N Amsterdam"… */
  cities: string[];
  isInternational: boolean;
  offer: { amountLabel: string; title: string } | null;
}

export interface TransportOption {
  /** Costing code, e.g. "himalayan1". */
  id: string;
  label: string;
  /** "1 rider per bike · fuel included" ("" for shared vehicles). */
  note: string;
  image: string;
  /** Riders per vehicle — the stepper moves in these steps. */
  riders: number;
  cost: number;
  slashedCost: number;
}

export interface RoomOption {
  id: string;
  /** Step 1 card title, e.g. "Room Sharing — Double (Female)". */
  label: string;
  /** Step 2 chip / bill label, e.g. "Sharing — Double (Female)". */
  shortLabel: string;
  kind: "private" | "shared";
  gender: "Female" | "Male" | null;
  occupancy: number;
  /** Per person. An add-on on top of the transport fare when
   *  `catalog.roomPricing` is "addOn", else the trip's base fare. */
  cost: number;
  slashedCost: number;
  /** Grey note under the price (e.g. a foreign-currency conversion). */
  note: string;
  image: string;
}

export interface FlightOption {
  id: string;
  airline: string;
  logo: string;
  /** Carrier icon background (Figma 11592:31716 IndiGo, 11592:31667 Air India). */
  logoBg: string;
  /** "Bengaluru to Paris | Economy" */
  route: string;
  duration: string;
  stops: string;
  from: { airport: string; time: string };
  to: { airport: string; time: string };
  cost: number;
  slashedCost: number;
}

export interface CheckoutCatalog {
  trip: CheckoutTrip;
  transport: TransportOption[];
  rooms: RoomOption[];
  roomPricing: "base" | "addOn";
  flights: FlightOption[];
  visa: { cost: number } | null;
  insurance: { cost: number } | null;
  flexibleCancellation: { cost: number };
  /** Non-refundable booking amount per traveller ("Pay to Book"). */
  advancePerPerson: number;
  /** The balance is due this many days before departure (`costing.priorDays`). */
  balanceDueDays: number;
  /** Trip-specific booking notes (`costing.notes`): deposits, surcharges… */
  tripNotes: string[];
  gstRate: number;
  /** TCS applies to overseas tour packages only. */
  tcsRate: number;
}

/** Quantities picked on the Services step. */
/** "Booking For ?" on the Services step (Figma 12111:38001). */
export type BookingFor = "female" | "male" | "mixed";

export interface CheckoutSelection {
  travellers: number;
  /** Female / male only: rooms of the other gender are hidden and every
   *  traveller allocation is for that gender. */
  bookingFor: BookingFor;
  /** transport id → travellers */
  transport: Record<string, number>;
  /** room id → rooms (private) or travellers (shared) */
  rooms: Record<string, number>;
  /** flight id → travellers */
  flights: Record<string, number>;
  visa: number;
  insurance: number;
  flexibleCancel: boolean;
}

export const EMPTY_SELECTION: CheckoutSelection = {
  travellers: 1,
  bookingFor: "mixed",
  transport: {},
  rooms: {},
  flights: {},
  visa: 0,
  insurance: 0,
  flexibleCancel: false,
};

// ── Mapping helpers ──────────────────────────────────────────────────────

const num = (v: unknown): number => (typeof v === "number" && isFinite(v) ? v : Number(v) || 0);
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];

/** Transport costing codes → labels (legacy WanderOn-Website _costing-map). */
const TRANSPORT_CODES: Record<string, { label: string; riders: number; kind: "rental" | "self" | "vehicle" }> = {
  tempoTraveler: { label: "Seat-in-Coach", riders: 1, kind: "vehicle" },
  suv: { label: "SUV", riders: 1, kind: "vehicle" },
  himalayan1: { label: "RE Himalayan(solo)", riders: 1, kind: "rental" },
  himalayan2: { label: "RE Himalayan(with pillion)", riders: 2, kind: "rental" },
  himalayan3: { label: "RE Himalayan 450(solo)", riders: 1, kind: "rental" },
  himalayan4: { label: "RE Himalayan 450(with pillion)", riders: 2, kind: "rental" },
  re350cc1: { label: "RE Classic 350(solo)", riders: 1, kind: "rental" },
  re350cc2: { label: "RE Classic 350(with pillion)", riders: 2, kind: "rental" },
  re500cc1: { label: "RE Classic 500(solo)", riders: 1, kind: "rental" },
  re500cc2: { label: "RE Classic 500(with pillion)", riders: 2, kind: "rental" },
  ktm390cc1: { label: "KTM 390(solo)", riders: 1, kind: "rental" },
  ktm390cc2: { label: "KTM 390(with pillion)", riders: 2, kind: "rental" },
  self1: { label: "Self Bike(solo)", riders: 1, kind: "self" },
  self2: { label: "Self Bike (with pillion)", riders: 2, kind: "self" },
};

const SHARING_WORD: Record<string, { word: string; occupancy: number }> = {
  singleSharing: { word: "Single", occupancy: 1 },
  doubleSharing: { word: "Double", occupancy: 2 },
  tripleSharing: { word: "Triple", occupancy: 3 },
  quadSharing: { word: "Quad", occupancy: 4 },
};

const titleCase = (s: string) =>
  s.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\b\w/g, (c) => c.toUpperCase());

function transportOption(p: Record<string, unknown>, fuelIncluded: boolean): TransportOption | null {
  const id = str(p.title);
  if (!id) return null;
  const meta = TRANSPORT_CODES[id] ?? { label: titleCase(id), riders: 1, kind: "vehicle" as const };
  const riderNote = meta.riders === 2 ? "2 riders per bike" : "1 rider per bike";
  const note =
    meta.kind === "vehicle"
      ? ""
      : meta.kind === "rental" && fuelIncluded
        ? `${riderNote} · fuel included`
        : riderNote;
  const image =
    meta.kind === "vehicle" ? `${C}transport-coach.png` : meta.kind === "self" ? `${C}transport-self-bike.png` : `${C}transport-himalayan.png`;
  return { id, label: meta.label, note, image, riders: meta.riders, cost: num(p.cost), slashedCost: num(p.slashedCost) };
}

/** One room-sharing type → the gendered/private cards the design shows. */
function roomsFor(
  sharing: string,
  occupancy: number,
  type: "private" | "shared" | "both",
  cost: number,
  slashedCost: number,
  note = ""
): RoomOption[] {
  const out: RoomOption[] = [];
  const base = { occupancy, cost, slashedCost, note, image: `${C}room.jpg` };
  if (type !== "shared") {
    out.push({
      ...base,
      id: `private-${sharing.toLowerCase()}`,
      label: `Private Room (${sharing} Sharing)`,
      shortLabel: `Private Room (${sharing} Sharing)`,
      kind: "private",
      gender: null,
    });
  }
  if (type !== "private") {
    for (const gender of ["Female", "Male"] as const) {
      out.push({
        ...base,
        id: `shared-${sharing.toLowerCase()}-${gender.toLowerCase()}`,
        label: `Room Sharing — ${sharing} (${gender})`,
        shortLabel: `Sharing — ${sharing} (${gender})`,
        kind: "shared",
        gender,
      });
    }
  }
  return out;
}

/** Rooms priced as the trip's base fare, from an accommodation costing. */
function baseRooms(prices: Record<string, unknown>[]): RoomOption[] {
  return prices.flatMap((p) => {
    const title = str(p.title);
    const known = SHARING_WORD[title];
    if (known) {
      // Single sharing is a private room; double is offered both as a private
      // room (couples/friends) and as a gendered shared room.
      const type = title === "singleSharing" ? "private" : title === "doubleSharing" ? "both" : "shared";
      return roomsFor(known.word, known.occupancy, type, num(p.cost), num(p.slashedCost));
    }
    const label = title.startsWith("dorm") ? "Dorm Sharing (Mixed 4-6)" : titleCase(title);
    return [{
      id: `shared-${title}`,
      label,
      shortLabel: label,
      kind: "shared" as const,
      gender: null,
      occupancy: 1,
      cost: num(p.cost),
      slashedCost: num(p.slashedCost),
      note: "",
      image: `${C}room.jpg`,
    }];
  });
}

/** Room add-ons on top of a transport fare, from `checkout.accommodation`. */
function addOnRooms(options: unknown[]): RoomOption[] {
  return options.filter(isRecord).flatMap((o) => {
    const word = titleCase(str(o.sharing) || "double");
    const occupancy = num(o.occupancy) || SHARING_WORD[`${str(o.sharing)}Sharing`]?.occupancy || 2;
    const type = o.type === "private" ? "private" : "shared";
    return roomsFor(word, occupancy, type, num(o.cost), num(o.slashedCost), str(o.note));
  });
}

function flightOption(f: Record<string, unknown>, i: number): FlightOption {
  const from = isRecord(f.from) ? f.from : {};
  const to = isRecord(f.to) ? f.to : {};
  return {
    id: str(f.id) || `flight-${i + 1}`,
    airline: str(f.airline),
    logo: str(f.logo),
    logoBg: str(f.logoBg),
    route: [str(f.route), str(f.cabin)].filter(Boolean).join(" | "),
    duration: str(f.duration),
    stops: str(f.stops),
    from: { airport: str(from.airport), time: str(from.time) },
    to: { airport: str(to.airport), time: str(to.time) },
    cost: num(f.cost),
    slashedCost: num(f.slashedCost),
  };
}

/** "2026-07-23" + 11 days → "23 July 2026 - 2 Aug 2026" (or, `short`,
 *  "23 Jul - 2 Aug 2026"). */
export function batchDateRange(iso: string, days: number, short = false): string {
  const start = new Date(`${iso}T00:00:00`);
  if (!iso || isNaN(start.getTime())) return "";
  const end = new Date(start);
  end.setDate(start.getDate() + Math.max(0, days - 1));
  const fmt = (d: Date, month: "long" | "short", year = true) =>
    d.toLocaleDateString("en-GB", { day: "numeric", month, ...(year ? { year: "numeric" } : {}) });
  return short ? `${fmt(start, "short", false)} - ${fmt(end, "short")}` : `${fmt(start, "long")} - ${fmt(end, "short")}`;
}

/** "3N Leh", "2N Nubra"… from the day-wise stays. */
function cityNights(doc: Record<string, unknown>): string[] {
  const stays = (Array.isArray(doc.dayWiseAccommodation) ? doc.dayWiseAccommodation : [])
    .filter(isRecord)
    .map((a) => str(a.city))
    .filter((c) => c && !/^(overnight|end|departure|-)/i.test(c));
  const out: { city: string; n: number }[] = [];
  for (const c of stays) {
    const last = out[out.length - 1];
    if (last && last.city === c) last.n++;
    else out.push({ city: c, n: 1 });
  }
  return out.map((x) => `${x.n}N ${x.city}`);
}

export interface CatalogFallback {
  title?: string;
  dateRange?: string;
  durationLabel?: string;
  perPerson?: string;
}

/**
 * Product document (+ chosen batch date) → checkout catalog. With no
 * document (a legacy link carrying only a title and price) it degrades to a
 * single double-sharing room at that price.
 */
export function buildCheckoutCatalog(
  doc: Record<string, unknown> | null,
  batchDate = "",
  fallback: CatalogFallback = {},
  tripEnds?: { start: string; end: string }
): CheckoutCatalog {
  const checkout = doc && isRecord(doc.checkout) ? doc.checkout : {};
  const batches = doc && Array.isArray(doc.batches) ? doc.batches.filter(isRecord) : [];
  const batch = batchDate ? batches.find((b) => str(b.date) === batchDate) : undefined;
  const costing =
    (batch && isRecord(batch.costing) && batch.costing) || (doc && isRecord(doc.costing) && doc.costing) || {};
  const prices = Array.isArray(costing.prices) ? costing.prices.filter(isRecord) : [];
  const isTransport = costing.costingType === "transport";

  const destination = doc && isRecord(doc.destination) ? doc.destination : {};
  const days = num(doc?.durationDays);
  const nights = num(doc?.durationNights);
  const gallery = doc && isRecord(doc.productImageGallery) ? doc.productImageGallery : {};
  const cover = (isRecord(gallery.card) && str(gallery.card.link)) || (isRecord(gallery.cover) && str(gallery.cover.link)) || "";
  const inclusionsText = JSON.stringify([doc?.inclusions, doc?.tripHighlightInclusions]);
  const offer = isRecord(checkout.offer) && str(checkout.offer.title)
    ? { amountLabel: str(checkout.offer.amountLabel), title: str(checkout.offer.title) }
    : null;
  const destTitle = str(destination.title);

  const trip: CheckoutTrip = {
    slug: str(doc?.slug),
    title: str(doc?.title) || fallback.title || "Your Trip",
    tripName: destTitle ? `${destTitle.replace(/ Trips?$/i, "")} Trip` : fallback.title || "Your Trip",
    image: cover ? sizedImageUrl(cover, IMAGE_WIDTHS.card) : "/figma/trip-hero/hero-bg.png",
    batchDate,
    dateRange: (batchDate && days ? batchDateRange(batchDate, days) : "") || fallback.dateRange || "",
    shortDateRange: (batchDate && days ? batchDateRange(batchDate, days, true) : "") || fallback.dateRange || "",
    durationLabel: nights && days ? `${nights}N/${days}D` : fallback.durationLabel || "",
    pickUp: tripEnds?.start || strings(doc?.departureCityOptions)[0] || "",
    drop: tripEnds?.end || "",
    cities: doc ? cityNights(doc) : [],
    isInternational: Boolean(destination.isInternational),
    offer,
  };

  // Design order: rental bikes, then self bikes, then shared vehicles.
  const kindRank = (t: TransportOption) => ({ rental: 0, self: 1, vehicle: 2 })[TRANSPORT_CODES[t.id]?.kind ?? "vehicle"];
  const transport = isTransport
    ? prices
        .map((p) => transportOption(p, /fuel/i.test(inclusionsText)))
        .filter((t): t is TransportOption => !!t)
        .sort((a, b) => kindRank(a) - kindRank(b))
    : [];

  const accommodation = isRecord(checkout.accommodation) ? checkout.accommodation : null;
  let rooms: RoomOption[];
  let roomPricing: CheckoutCatalog["roomPricing"];
  if (isTransport) {
    rooms = accommodation && Array.isArray(accommodation.options) ? addOnRooms(accommodation.options) : [];
    roomPricing = "addOn";
  } else if (prices.length) {
    rooms = baseRooms(prices);
    roomPricing = "base";
  } else {
    const pp = Number(String(fallback.perPerson ?? "").replace(/[^\d]/g, "")) || 0;
    rooms = roomsFor("Double", 2, "shared", pp, 0);
    roomPricing = "base";
  }

  const flights = Array.isArray(checkout.flights) ? checkout.flights.filter(isRecord).map(flightOption) : [];
  const visa = isRecord(checkout.visa) && num(checkout.visa.cost) > 0 ? { cost: num(checkout.visa.cost) } : null;
  const insurance =
    isRecord(checkout.insurance) && num(checkout.insurance.cost) > 0 ? { cost: num(checkout.insurance.cost) } : null;
  const flexCost = isRecord(checkout.flexibleCancellation) ? num(checkout.flexibleCancellation.cost) : 0;

  return {
    trip,
    transport,
    rooms,
    roomPricing,
    flights,
    visa,
    insurance,
    flexibleCancellation: { cost: flexCost || FLEX_CANCEL_PP },
    advancePerPerson: num(costing.advance),
    balanceDueDays: num(costing.priorDays),
    tripNotes: [...new Set(strings(costing.notes).map((n) => n.trim()))],
    gstRate: GST_RATE,
    tcsRate: trip.isInternational ? TCS_RATE : 0,
  };
}

// ── Allocation & pricing ─────────────────────────────────────────────────

/** Travellers a room selection holds (private rooms count rooms). */
export function roomTravellers(room: RoomOption, qty: number): number {
  return room.kind === "private" ? qty * room.occupancy : qty;
}

/** The gender a female-/male-only booking is for (null when mixed). */
export function bookingGender(sel: Pick<CheckoutSelection, "bookingFor">): "Female" | "Male" | null {
  return sel.bookingFor === "female" ? "Female" : sel.bookingFor === "male" ? "Male" : null;
}

export function visibleRooms(catalog: CheckoutCatalog, sel: CheckoutSelection): RoomOption[] {
  const g = bookingGender(sel);
  return g ? catalog.rooms.filter((r) => !r.gender || r.gender === g) : catalog.rooms;
}

export function allocated(catalog: CheckoutCatalog, sel: CheckoutSelection) {
  const transport = catalog.transport.reduce((s, t) => s + (sel.transport[t.id] ?? 0), 0);
  const rooms = visibleRooms(catalog, sel).reduce((s, r) => s + roomTravellers(r, sel.rooms[r.id] ?? 0), 0);
  const flights = catalog.flights.reduce((s, f) => s + (sel.flights[f.id] ?? 0), 0);
  return { transport, rooms, flights };
}

/** "Continue to Book" needs at least one choice in each service category the
 *  trip offers: a transport option (transport-priced trips) and a room
 *  (whenever rooms are offered). Free rooms count — it's the choice, not the
 *  bill line, that matters. */
export function hasRequiredServices(catalog: CheckoutCatalog, sel: CheckoutSelection): boolean {
  const pickedTransport = catalog.transport.some((t) => (sel.transport[t.id] ?? 0) > 0);
  const rooms = visibleRooms(catalog, sel);
  const pickedRoom = rooms.some((r) => (sel.rooms[r.id] ?? 0) > 0);
  return (catalog.transport.length === 0 || pickedTransport) && (rooms.length === 0 || pickedRoom);
}

/**
 * Disclaimer under a disabled "Continue": names only the mandatory categories
 * this trip offers. Null once every one of them has a pick.
 */
export function requiredServicesHint(catalog: CheckoutCatalog, sel: CheckoutSelection): string | null {
  if (hasRequiredServices(catalog, sel)) return null;
  const needs: string[] = [];
  if (catalog.transport.length > 0) needs.push("transport");
  if (visibleRooms(catalog, sel).length > 0) needs.push("accommodation");
  const what = needs.length === 2 ? "at least one transport and one accommodation option" : `at least one ${needs[0]} option`;
  return `Selecting ${what} is mandatory to continue.`;
}

/** Problems blocking "Continue to Book", in display order. */
export function selectionErrors(catalog: CheckoutCatalog, sel: CheckoutSelection): {
  transport?: string;
  rooms?: string;
} {
  const a = allocated(catalog, sel);
  const n = sel.travellers;
  const out: { transport?: string; rooms?: string } = {};
  if (catalog.transport.length && a.transport !== n) out.transport = `Select transport for all ${n} travellers (${a.transport} added)`;
  if (catalog.rooms.length && a.rooms !== n) out.rooms = `Select rooms for all ${n} travellers (${a.rooms} added)`;
  return out;
}

export interface BillLine {
  label: string;
  /** Per-unit price */
  unit: number;
  qty: number;
}

export interface Adjustments {
  coupon?: number;
  ebPass?: number;
  wallet?: number;
}

export interface CheckoutPricing {
  lines: BillLine[];
  gross: number;
  /** Sum of struck-through list prices − actual prices. */
  strikeSavings: number;
  discount: number;
  coupon: number;
  ebPass: number;
  wallet: number;
  /** taxes = gst + tcs (TCS only on international trips). */
  taxes: number;
  gst: number;
  tcs: number;
  toPay: number;
  /** Pre-discount, pre-strike total — the CTA's struck price. */
  listTotal: number;
  saved: number;
  advance: number;
}

export function pricing(catalog: CheckoutCatalog, sel: CheckoutSelection, adj: Adjustments = {}): CheckoutPricing {
  const lines: BillLine[] = [];
  let strikeSavings = 0;
  const add = (label: string, unit: number, qty: number, slashed = 0) => {
    if (qty <= 0) return;
    lines.push({ label, unit, qty });
    if (slashed > unit) strikeSavings += (slashed - unit) * qty;
  };

  for (const t of catalog.transport) add(t.label, t.cost, sel.transport[t.id] ?? 0, t.slashedCost);
  for (const r of visibleRooms(catalog, sel)) {
    const qty = sel.rooms[r.id] ?? 0;
    // Free add-ons (no extra cost) aren't billed.
    if (catalog.roomPricing === "addOn" && r.cost === 0) continue;
    add(r.shortLabel, r.cost, roomTravellers(r, qty), r.slashedCost);
  }
  for (const f of catalog.flights) add("Flight", f.cost, sel.flights[f.id] ?? 0, f.slashedCost);
  if (catalog.visa) add("Visa", catalog.visa.cost, sel.visa);
  if (catalog.insurance) add("Insurance", catalog.insurance.cost, sel.insurance);
  if (sel.flexibleCancel) add("Flexible Cancellation", catalog.flexibleCancellation.cost, sel.travellers);

  const gross = lines.reduce((s, l) => s + l.unit * l.qty, 0);
  const discount = gross > 0 ? Math.min(WANDERON_DISCOUNT, gross) : 0;
  const coupon = Math.min(adj.coupon ?? 0, Math.max(0, gross - discount));
  const ebPass = Math.min(adj.ebPass ?? 0, Math.max(0, gross - discount - coupon));
  const net = Math.max(0, gross - discount - coupon - ebPass);
  const gst = Math.round(net * catalog.gstRate);
  const tcs = Math.round(net * catalog.tcsRate);
  const taxes = gst + tcs;
  const wallet = Math.min(adj.wallet ?? 0, net + taxes);
  const toPay = net + taxes - wallet;
  const saved = strikeSavings + discount + coupon + ebPass;
  const advance = Math.min(toPay, catalog.advancePerPerson * sel.travellers);
  return {
    lines,
    gross,
    strikeSavings,
    discount,
    coupon,
    ebPass,
    wallet,
    taxes,
    gst,
    tcs,
    toPay,
    listTotal: toPay + saved,
    saved,
    advance,
  };
}

// ── Traveller allocation (step 2) ────────────────────────────────────────

export interface AllocationGroup {
  id: string;
  label: string;
  tone: "lavender" | "aqua" | "peach";
  slots: number;
  gender: "Female" | "Male" | null;
}

/** Selected services travellers are filled against — one group per shared
 *  room type and one per private room. Transport-only trips group by mode. */
export function allocationGroups(catalog: CheckoutCatalog, sel: CheckoutSelection): AllocationGroup[] {
  const groups: AllocationGroup[] = [];
  const rooms = visibleRooms(catalog, sel).filter((r) => (sel.rooms[r.id] ?? 0) > 0);
  if (rooms.length) {
    for (const r of rooms) {
      const qty = sel.rooms[r.id] ?? 0;
      if (r.kind === "private") {
        for (let i = 1; i <= qty; i++) {
          groups.push({
            id: `${r.id}#${i}`,
            label: r.shortLabel.replace("Private Room", `Private Room:${i}`),
            tone: "peach",
            slots: r.occupancy,
            // Female-/male-only booking: every allocation is for that gender.
            gender: bookingGender(sel),
          });
        }
      } else {
        groups.push({
          id: r.id,
          label: r.shortLabel,
          tone: r.gender === "Male" ? "aqua" : "lavender",
          slots: qty,
          gender: r.gender,
        });
      }
    }
    return groups;
  }
  for (const t of catalog.transport) {
    const qty = sel.transport[t.id] ?? 0;
    if (qty > 0)
      groups.push({ id: t.id, label: t.label, tone: "lavender", slots: qty, gender: bookingGender(sel) });
  }
  return groups;
}

/** Labels offered in the traveller form's Transport / Flight selects. */
export function selectedTransportLabels(catalog: CheckoutCatalog, sel: CheckoutSelection): string[] {
  return catalog.transport.filter((t) => (sel.transport[t.id] ?? 0) > 0).map((t) => t.label);
}

export function selectedFlightLabels(catalog: CheckoutCatalog, sel: CheckoutSelection): string[] {
  return catalog.flights
    .filter((f) => (sel.flights[f.id] ?? 0) > 0)
    .map((f) => `${f.airline} · ${f.route.split(" | ")[0]}`);
}

/** Parse a persisted selection defensively (drafts are client-written). */
export function toSelection(raw: unknown): CheckoutSelection {
  if (!isRecord(raw)) return { ...EMPTY_SELECTION };
  const counts = (v: unknown): Record<string, number> =>
    isRecord(v)
      ? Object.fromEntries(Object.entries(v).filter(([, n]) => typeof n === "number" && n > 0)) as Record<string, number>
      : {};
  return {
    travellers: Math.max(1, num(raw.travellers) || 1),
    // Older drafts stored `womenOnly: boolean`.
    bookingFor:
      raw.bookingFor === "female" || raw.bookingFor === "male" || raw.bookingFor === "mixed"
        ? raw.bookingFor
        : raw.womenOnly
          ? "female"
          : "mixed",
    transport: counts(raw.transport),
    rooms: counts(raw.rooms),
    flights: counts(raw.flights),
    visa: num(raw.visa),
    insurance: num(raw.insurance),
    flexibleCancel: Boolean(raw.flexibleCancel),
  };
}

// ── Booking & payment notes ──────────────────────────────────────────────

const pct = (r: number) => `${Math.round(r * 100)}%`;

/**
 * The Services step's "Notes": the trip's own booking notes followed by the
 * payment terms — taxes, PAN/TCS rules and the booking-amount schedule.
 * The trip's own GST lines are dropped (the tax note below covers them).
 */
export function bookingNotes(catalog: CheckoutCatalog): string[] {
  const out = catalog.tripNotes.filter((n) => !/^\W*\d+\s*%\s*gst\b/i.test(n));
  out.push(`GST @ ${pct(catalog.gstRate)} is applicable on the total trip cost and is included in "Taxes & Charges".`);
  if (catalog.tcsRate > 0) {
    out.push(
      `TCS @ ${pct(catalog.tcsRate)} is collected on international tour packages under the Income Tax Act and is included in "Taxes & Charges". It is not an extra cost — it can be claimed against your income tax.`,
      "PAN is mandatory for every traveller on an international booking, to be shared before payment.",
      "TCS is distributed equally across all PAN numbers provided on this booking, so each traveller can claim their share."
    );
  } else {
    out.push("No TCS applies to domestic trips, and PAN is not required.");
  }
  if (catalog.advancePerPerson > 0) {
    const due = catalog.balanceDueDays > 0 ? ` The balance is payable ${catalog.balanceDueDays} days before departure.` : "";
    out.push(`Pay to Book: ₹${catalog.advancePerPerson.toLocaleString("en-IN")}/- per traveller (non-refundable) confirms your booking.${due}`);
  }
  out.push("Charges for optional services (flights, visa, insurance, Flexible Cancellation) are billed per traveller as selected, and applied at payment along with any coupon, EB Pass credit or wallet balance.");
  return out;
}
