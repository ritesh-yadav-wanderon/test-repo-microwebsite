// Pure mapping from a raw product document (as returned by /api/product or a
// direct Mongo lookup) onto the trip-detail page's display model. No React/
// browser dependency — shared by the client hook (useProductData) and the
// Next.js server-side fetch (web-next/app/_lib/productDetailServer.ts), so
// there's exactly one place this mapping logic lives.

import { formatPrice, STATIC_DATA, type ProductDetail, type ProductData, type DayItinerary } from "@/repositories";
import { toGumletUrl } from "./core/images";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isEndMarker(city: string): boolean {
  return city.trim().toLowerCase() === "end";
}

function mapTransferLegs(raw: unknown): NonNullable<ProductData["transferLegs"]> {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isRecord).flatMap((t) =>
    typeof t.mode === "string" && t.mode && typeof t.pickUp === "string" && typeof t.dropOff === "string"
      ? [{ mode: t.mode, from: t.pickUp, to: t.dropOff }]
      : []
  );
}

function mapSocialTags(raw: unknown): NonNullable<ProductData["socialTags"]> {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isRecord).flatMap((t) =>
    typeof t.text === "string" && t.text ? [{ type: typeof t.type === "string" ? t.type : "", text: t.text }] : []
  );
}

/** Consecutive same-city days in dayWiseAccommodation, collapsed into
 *  {city, nights} — a real (not fabricated) per-city night breakdown. */
function deriveStays(accommodation: unknown): { city: string; nights: number }[] {
  if (!Array.isArray(accommodation)) return [];
  const stays: { city: string; nights: number }[] = [];
  for (const entry of accommodation) {
    if (!isRecord(entry) || typeof entry.city !== "string" || !entry.city) continue;
    // The departure day is stored as city "end" — it isn't a night anywhere.
    if (isEndMarker(entry.city)) continue;
    const last = stays[stays.length - 1];
    if (last && last.city === entry.city) last.nights += 1;
    else stays.push({ city: entry.city, nights: 1 });
  }
  return stays;
}

/** Accommodation "cities" that aren't places: the departure-day marker and
 *  overnight-journey nights (bus/train/flight between stops). */
export function isPlaceholderCity(city: string): boolean {
  const c = city.trim().toLowerCase();
  return c === "end" || c === "departure" || c.startsWith("overnight");
}

/** "3N Paris" / "Phuket (2N)" / "Srinagar drop" / "Colombo." -> "paris"… —
 *  just for comparing route stops, never displayed. */
function placeKey(place: string): string {
  return place
    .toLowerCase()
    .replace(/^\s*\d+\s*n\s+/, "")
    .replace(/\(\s*\d+\s*n\s*\)/g, "")
    .replace(/\bdrop\b|\bpick\s*-?up\b/g, "")
    .replace(/[^a-z]/g, "");
}

function cleanPlace(place: string): string {
  return place
    .replace(/^\s*\d+\s*N\s+/i, "")
    .replace(/\(\s*\d+\s*N\s*\)/gi, "")
    .replace(/\s+drop\s*$/i, "")
    .replace(/[\s.]+$/, "")
    .trim();
}

function strings(raw: unknown): string[] {
  return Array.isArray(raw)
    ? raw.filter((s): s is string => typeof s === "string" && s.trim() !== "").map((s) => s.trim())
    : [];
}

/** Trip Start / Trip End: always a real pickup/drop place, never an
 *  "Overnight" journey night or the "end" marker.
 *
 *  - Start: the product's pickup point (`departureCityOptions[0]`, e.g.
 *    "Bagdogra Airport"), else the first route stop / stay city.
 *  - End, round trip (route starts and ends at the same place): the same
 *    pickup point — that's where the group is dropped back.
 *  - End, one-way: the last route stop when it's a real stop (a stay or
 *    transfer point, or reached by a closing overnight journey — Manali →
 *    Delhi by night bus); otherwise the last stay city, since the route's
 *    tail can be a sightseeing spot (Phi Phi Island, Cu Chi Tunnels). */
export function deriveTripEnds(doc: ProductDetail): { start: string; end: string } {
  const route = strings(doc.itineraryRoute);
  const departure = strings(doc.departureCityOptions)[0] ?? "";
  const accCities = (Array.isArray(doc.dayWiseAccommodation) ? doc.dayWiseAccommodation : [])
    .filter(isRecord)
    .map((a) => (typeof a.city === "string" ? a.city.trim() : ""))
    .filter(Boolean);
  const stays = accCities.filter((c) => !isPlaceholderCity(c));
  const endsOnOvernight = (() => {
    const real = accCities.filter((c) => !isEndMarker(c));
    const last = real[real.length - 1];
    return !!last && isPlaceholderCity(last);
  })();
  const transferPlaces = (Array.isArray(doc.dayWiseTransfer) ? doc.dayWiseTransfer : [])
    .filter(isRecord)
    .flatMap((t) => [t.pickUp, t.dropOff])
    .filter((p): p is string => typeof p === "string" && p.trim() !== "");

  const firstRoute = route[0] ? cleanPlace(route[0]) : "";
  const lastRoute = route.length ? cleanPlace(route[route.length - 1]) : "";
  const firstStay = stays[0] ? cleanPlace(stays[0]) : "";
  const lastStay = stays.length ? cleanPlace(stays[stays.length - 1]) : "";

  const start = departure || firstRoute || firstStay;

  const isLoop = route.length > 1 && placeKey(route[0]) === placeKey(route[route.length - 1]);
  if (isLoop) return { start, end: start };

  const known = new Set([...stays, ...transferPlaces].map(placeKey));
  const lastRouteIsStop = !!lastRoute && !/^overnight/i.test(lastRoute) && (known.has(placeKey(lastRoute)) || endsOnOvernight);
  const end = (lastRouteIsStop ? lastRoute : lastStay) || lastRoute || start;
  return { start, end };
}

const optStr = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const optList = (v: unknown): string[] | undefined => {
  const list = strings(v);
  return list.length ? list.map(toGumletUrl) : undefined;
};

/**
 * Optional, additive day fields (all absent on most products, so those keep
 * rendering exactly as before):
 * - `dayWiseAccommodation[]`: `images: string[]` (hotel photos), `nights`,
 *   `checkIn`, `checkOut`, `note`.
 * - `dayWiseActivities[]`: `title` (the day's heading); per activity
 *   `leisure: true` (leisure card — a day whose only activity is leisure is a
 *   leisure day, one alongside other activities is leisure hours),
 *   `description`, `descriptionBold`, `images: string[]`.
 */
function mapItinerary(doc: ProductDetail): DayItinerary[] {
  const accByDay = new Map<number, Record<string, unknown>>();
  for (const entry of Array.isArray(doc.dayWiseAccommodation) ? doc.dayWiseAccommodation : []) {
    if (isRecord(entry) && typeof entry.day === "number") accByDay.set(entry.day, entry);
  }
  const actByDay = new Map<number, Record<string, unknown>>();
  for (const entry of Array.isArray(doc.dayWiseActivities) ? doc.dayWiseActivities : []) {
    if (isRecord(entry) && typeof entry.day === "number") actByDay.set(entry.day, entry);
  }
  const days = [...new Set([...accByDay.keys(), ...actByDay.keys()])].sort((a, b) => a - b);

  return days.map((day) => {
    const acc = accByDay.get(day);
    const act = actByDay.get(day);
    const rawActivities = isRecord(act) && Array.isArray(act.activities) ? act.activities : [];
    const activities = rawActivities
      .filter(isRecord)
      .map((a) => ({
        title: typeof a.title === "string" ? a.title : "",
        photos: typeof a.image === "string" ? [toGumletUrl(a.image)] : undefined,
        ...(a.leisure === true
          ? {
              isLeisure: true,
              leisureDesc: optStr(a.description),
              leisureDescBold: optStr(a.descriptionBold),
              leisurePhotos: optList(a.images),
            }
          : {}),
      }));
    const nights = isRecord(acc) && typeof acc.nights === "number" && acc.nights > 0 ? acc.nights : undefined;
    const dayTitle = isRecord(act) ? optStr(act.title) : undefined;

    return {
      days: `Day ${day}`,
      city: isRecord(acc) && typeof acc.city === "string" ? (isEndMarker(acc.city) ? "Departure" : acc.city) : "",
      photo: activities.find((a) => a.photos?.[0])?.photos?.[0] ?? "",
      items: activities.map((a) => a.title).filter(Boolean),
      stayName: isRecord(acc) && typeof acc.accommodationName === "string" ? acc.accommodationName : undefined,
      stayMeals: isRecord(acc) && Array.isArray(acc.meals) ? (acc.meals as string[]) : undefined,
      stayPhotos: isRecord(acc) ? optList(acc.images) : undefined,
      stayNights: nights,
      stayCheckIn: isRecord(acc) ? optStr(acc.checkIn) : undefined,
      stayCheckOut: isRecord(acc) ? optStr(acc.checkOut) : undefined,
      stayNote: isRecord(acc) ? optStr(acc.note) : undefined,
      summary: dayTitle ? [dayTitle] : undefined,
      activities: activities.length ? activities : undefined,
    };
  });
}

/** The departure day ("end") shows a drop transfer instead of activities:
 *  last hotel → airport on international trips, last stay → the drop point
 *  (Delhi, the airport town…) in India. */
function withDepartureTransfer(days: DayItinerary[], doc: ProductDetail, ends: { start: string; end: string }): DayItinerary[] {
  const last = days[days.length - 1];
  if (!last || last.city !== "Departure") return days;
  const stays = days.slice(0, -1).filter((d) => d.city && !isPlaceholderCity(d.city));
  const lastStay = stays[stays.length - 1];
  if (!lastStay) return days;
  const intl = isRecord(doc.destination) && doc.destination.isInternational === true;
  const hotel = [...stays].reverse().find((d) => d.stayName && !d.stayName.startsWith("Same Accommodation"))?.stayName;
  const drop = cleanPlace(ends.end || lastStay.city);
  const departure = intl
    ? { from: hotel ?? `${lastStay.city} Hotel`, to: `${drop} Airport` }
    : { from: lastStay.city, to: placeKey(drop) === placeKey(lastStay.city) ? `${drop} Airport` : drop };
  return [...days.slice(0, -1), { ...last, departure, activities: undefined, items: [] }];
}

/** The struck "list" price for the starting price: the fare priced at
 *  `startingPrice` (else the cheapest) keeps its `slashedCost − cost`
 *  discount, added onto the starting price. */
function startingSlashedCost(doc: ProductDetail): number | undefined {
  const costing = isRecord(doc.costing) ? doc.costing : null;
  const prices = (Array.isArray(costing?.prices) ? costing.prices : []).filter(isRecord);
  const fares = prices
    .map((p) => ({ cost: Number(p.cost), slashed: Number(p.slashedCost) }))
    .filter((p) => p.cost > 0 && p.slashed > p.cost)
    .sort((a, b) => a.cost - b.cost);
  const start = Number(doc.startingPrice);
  const fare = fares.find((f) => f.cost === start) ?? fares[0];
  if (!fare || !(start > 0)) return undefined;
  return start + (fare.slashed - fare.cost);
}

/** Overlay real product fields onto the static Figma fixture wherever they
 *  map cleanly. Fields with no real equivalent (exclusions, effort,
 *  groupSize, bestMonths, womenBadge, map image, pickUp/drop) keep their
 *  static content — see the sanitization notes for why. */
/** Private trips come from the API as "Customised" (any spelling); group
 *  trips as "Fixed Departure". */
export function isCustomisedPackage(packageType: unknown): boolean {
  return typeof packageType === "string" && /custom/i.test(packageType);
}

export function mergeProductData(doc: ProductDetail): ProductData {
  const stays = deriveStays(doc.dayWiseAccommodation);
  const gallery = Array.isArray(doc.productImageGallery && (doc.productImageGallery as Record<string, unknown>).gallery)
    ? ((doc.productImageGallery as Record<string, unknown>).gallery as unknown[])
        .filter(isRecord)
        .map((g) => (typeof g.link === "string" ? toGumletUrl(g.link) : ""))
        .filter(Boolean)
    : [];

  const destination = isRecord(doc.destination) ? doc.destination : null;
  const vibe = Array.isArray(doc.productVibe) ? doc.productVibe : [];
  const captain = isRecord(doc.tripCaptainHost) ? doc.tripCaptainHost : null;
  const itinerary = withDepartureTransfer(mapItinerary(doc), doc, deriveTripEnds(doc));
  const batches = Array.isArray(doc.batches) ? doc.batches : [];
  const ends = deriveTripEnds(doc);

  return {
    ...STATIC_DATA,
    title: typeof doc.title === "string" ? doc.title : STATIC_DATA.title,
    heroImages: gallery.length ? gallery : STATIC_DATA.heroImages,
    gallery: gallery.length ? gallery : STATIC_DATA.gallery,
    displayPrice:
      doc.startingPrice != null ? `${formatPrice(doc.startingPrice).replace("₹", "")}/-` : STATIC_DATA.displayPrice,
    slashedPrice: startingSlashedCost(doc),
    breadcrumbs: destination && typeof destination.title === "string" ? [destination.title] : STATIC_DATA.breadcrumbs,
    totalBatches: batches.length ? `${batches.length} Batches` : STATIC_DATA.totalBatches,
    inclusions: Array.isArray(doc.inclusions) && doc.inclusions.length ? (doc.inclusions as string[]) : STATIC_DATA.inclusions,
    exclusions: strings(doc.exclusions).length ? strings(doc.exclusions) : STATIC_DATA.exclusions,
    itinerary: itinerary.length ? itinerary : STATIC_DATA.itinerary,
    duration:
      typeof doc.durationNights === "number" && typeof doc.durationDays === "number"
        ? `${doc.durationNights}N · ${doc.durationDays}D`
        : STATIC_DATA.duration,
    cityStrip: stays.length ? stays.map((s) => `${s.nights}N ${s.city}`) : STATIC_DATA.cityStrip,
    motherItinerary: stays.length ? stays.map((s) => s.city) : STATIC_DATA.motherItinerary,
    motherNights: stays.length ? stays.map((s) => s.nights) : STATIC_DATA.motherNights,
    pickUp: ends.start || STATIC_DATA.pickUp,
    drop: ends.end || STATIC_DATA.drop,
    transferLegs: mapTransferLegs(doc.dayWiseTransfer),
    socialTags: mapSocialTags(doc.socialTag),
    isCustomised: isCustomisedPackage(doc.packageType),
    fitTags: vibe.length
      ? vibe.filter(isRecord).map((v) => ({ label: String(v.label ?? ""), rating: Number(v.rating ?? 0) }))
      : STATIC_DATA.fitTags,
    captain: captain
      ? {
          name: typeof captain.name === "string" ? captain.name : STATIC_DATA.captain.name,
          photo: STATIC_DATA.captain.photo, // no real captain photo exists
          reviews: typeof captain.reviews === "number" ? captain.reviews : STATIC_DATA.captain.reviews,
          years: typeof captain.years === "number" ? captain.years : STATIC_DATA.captain.years,
          rating: typeof captain.rating === "number" ? captain.rating : STATIC_DATA.captain.rating,
        }
      : STATIC_DATA.captain,
  };
}
