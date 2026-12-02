// Showcase trips: one package per destination carrying every data variation
// the trip page and checkout can render (hotel photos, stay nights / check-in /
// note, "Same Accommodation" days, plain stays, leisure day, leisure hours,
// activity photos, day titles, overnight/departure days, exclusions, flights,
// visa, insurance, Flexible Cancellation, offer, room add-ons, upcoming
// batches). Flagged `showcase: true`, which api/_lib/products.ts lists first.
//
//   node --env-file=.env scripts/seedShowcaseTrips.mjs            # dry run
//   node --env-file=.env scripts/seedShowcaseTrips.mjs --apply    # write
//   node --env-file=.env scripts/seedShowcaseTrips.mjs --undo     # restore
//
// Every document is copied, untouched, into BACKUP before its first change,
// and the showcase version is always rebuilt from that original — so re-runs
// are idempotent and --undo restores exactly what was there.

import { MongoClient } from "mongodb";

const DB = "test-trip-data";
const COLLECTION = "new-trip-data";
const BACKUP = "new-trip-data-showcase-backup";
const MODE = process.argv.includes("--apply") ? "apply" : process.argv.includes("--undo") ? "undo" : "dry";
const NOW = new Date();
const TODAY = NOW.toISOString().slice(0, 10);

const HOTEL_SETS = ["d1", "d4", "d5", "d6"].map((d) => [1, 2, 3, 4].map((n) => `/figma/itin-section/${d}-hotel-${n}.jpg`));
/** Carrier icons (Figma 11592:31716, 11592:31667). */
const CARRIERS = {
  IndiGo: { logo: "/figma/checkout/carrier-indigo.png", bg: "#154294" },
  "Air India": { logo: "/figma/checkout/carrier-air-india.png", bg: "#dc0034" },
};
const LEISURE_PHOTO = "/figma/itin-section/d1-leisure.jpg";
const UPCOMING_DATES = ["2026-12-12", "2027-01-16", "2027-02-13", "2027-03-13", "2027-04-10"];

const isPlaceholderCity = (c = "") => /^(end|departure|-)$/i.test(c.trim()) || /^overnight/i.test(c.trim());
const isSame = (name = "") => /^same accommodation/i.test(name);
const clone = (v) => structuredClone(v);

/** Pick one doc per destination: an existing showcase, else a group trip with
 *  checkout data, the longest itinerary, then the most batches. */
function pickPerDestination(docs) {
  const byDest = new Map();
  for (const d of docs) {
    const key = d.destination?.title;
    if (!key) continue;
    (byDest.get(key) ?? byDest.set(key, []).get(key)).push(d);
  }
  const score = (d) =>
    (d.showcase === true ? 1e9 : 0) +
    (/custom/i.test(d.packageType ?? "") ? 0 : 1e6) +
    (d.checkout ? 1e5 : 0) +
    // Long enough for a leisure day between arrival and departure.
    ((d.dayWiseAccommodation?.length ?? 0) >= 4 ? 2e5 : 0) +
    (d.dayWiseAccommodation?.length ?? 0) * 100 +
    (d.batches?.length ?? 0);
  return [...byDest.entries()].map(([dest, list]) => [dest, list.sort((a, b) => score(b) - score(a))[0]]);
}

/** The showcase version of an original product document (pure). */
export function buildShowcase(orig) {
  // `_id` stays out: it's immutable, and structuredClone would turn the
  // ObjectId into a plain object.
  const { _id, ...fields } = orig;
  const d = clone(fields);
  const gallery = (d.productImageGallery?.gallery ?? []).map((g) => g?.link).filter(Boolean);
  const pic = (i) => gallery.length ? gallery[i % gallery.length] : LEISURE_PHOTO;
  const intl = d.destination?.isInternational === true;
  const departure = d.departureCityOptions?.[0] || d.itineraryRoute?.[0] || d.destination?.title || "";

  // ── Stays ──
  const acc = (d.dayWiseAccommodation ?? []).filter((a) => a && typeof a.day === "number").sort((a, b) => a.day - b.day);
  const lastDay = Math.max(d.durationDays ?? 0, ...acc.map((a) => a.day));
  if (!acc.some((a) => a.city === "end") && !acc.some((a) => a.day === lastDay)) acc.push({ day: lastDay, city: "end" });
  for (const a of acc) {
    if (isPlaceholderCity(a.city)) continue;
    if (!a.accommodationName) a.accommodationName = `${a.city} Comfort Stay`;
    if (!Array.isArray(a.meals) || a.meals.length === 0) a.meals = ["Breakfast", "Dinner"];
  }
  // Runs of the same hotel: consecutive nights in the same city.
  const runs = [];
  for (const a of acc) {
    if (isPlaceholderCity(a.city)) continue;
    const run = runs[runs.length - 1];
    const prev = run?.[run.length - 1];
    if (prev && prev.day === a.day - 1 && (a.city === run[0].city || isSame(a.accommodationName))) run.push(a);
    else runs.push([a]);
  }
  runs.forEach((run, i) => {
    const [first, ...rest] = run;
    first.nights = run.length;
    first.checkIn = "2:00 PM";
    first.checkOut = "11:00 AM";
    if (i === 0) first.note = "Stays will be allocated based on availability or similar category.";
    // The last stay keeps the plain name + rating variant (no photos) when
    // there's more than one hotel.
    if (runs.length < 2 || i < runs.length - 1) first.images = HOTEL_SETS[i % HOTEL_SETS.length];
    for (const r of rest) r.accommodationName = `Same Accommodation as of Day-${first.day}`;
  });
  d.dayWiseAccommodation = acc;

  // ── Activities ──
  const cityOf = new Map(acc.map((a) => [a.day, a.city]));
  const acts = new Map((d.dayWiseActivities ?? []).filter((x) => x && typeof x.day === "number").map((x) => [x.day, x]));
  const stayDays = acc.filter((a) => !isPlaceholderCity(a.city)).map((a) => a.day);
  let n = 0;
  for (const day of stayDays) {
    const entry = acts.get(day) ?? { day, activities: [] };
    entry.activities = (entry.activities ?? []).filter((x) => x?.title).map((x) => ({ ...x, image: x.image || pic(n++) }));
    if (entry.activities.length === 0) entry.activities = [{ title: `Explore ${cityOf.get(day)}`, image: pic(n++) }];
    acts.set(day, entry);
  }
  // Leisure day: a middle day (prefer one already about leisure / free time).
  // Short trips (no middle day) use their last stay day.
  const middle = stayDays.length > 2 ? stayDays.slice(1, -1) : stayDays.slice(1);
  const leisureDay =
    middle.find((day) => acts.get(day).activities.every((x) => /leisure|free|relax|own pace|at your own/i.test(x.title))) ??
    [...middle].sort((a, b) => acts.get(a).activities.length - acts.get(b).activities.length)[0];
  if (leisureDay != null) {
    const city = cityOf.get(leisureDay);
    acts.get(leisureDay).activities = [
      {
        title: "Enjoy your time at Leisure",
        leisure: true,
        description: `Take the day at your own pace — wander the local markets of ${city}, find a café with a view, or simply rest before the next leg of the trip.`,
        descriptionBold: `wander the local markets of ${city}`,
        images: [pic(n++), LEISURE_PHOTO],
      },
    ];
  }
  // Leisure hours: arrival-day evening at leisure, after the day's activities.
  const firstDay = stayDays[0];
  if (firstDay != null && firstDay !== leisureDay) {
    acts.get(firstDay).activities.push({
      title: "Evening at leisure",
      leisure: true,
      description: `Settle in and spend the evening exploring ${cityOf.get(firstDay)} on your own.`,
    });
  }
  for (const [day, entry] of acts) {
    const city = cityOf.get(day) ?? "";
    entry.title =
      day === firstDay ? `Arrival in ${city}` : day === leisureDay ? `Leisure Day in ${city}` : city && !isPlaceholderCity(city) ? `${city} Exploration` : entry.title;
  }
  const departDay = acc.find((a) => a.city === "end")?.day;
  if (departDay != null) {
    const entry = acts.get(departDay) ?? { day: departDay, activities: [] };
    entry.title = "Departure";
    if (!entry.activities?.length) entry.activities = [{ title: `Check out and transfer to ${departure} for your onward journey`, image: pic(n++) }];
    acts.set(departDay, entry);
  }
  d.dayWiseActivities = [...acts.values()].sort((a, b) => a.day - b.day);

  // ── Trip page lists ──
  if (!Array.isArray(d.exclusions) || d.exclusions.length === 0) {
    d.exclusions = [
      intl ? "International / domestic flights unless added at checkout" : "Flights or trains to the starting point",
      "Personal expenses such as laundry, phone calls and tips",
      "Meals not mentioned in the itinerary",
      "Entry tickets for optional activities",
      "Anything not listed under inclusions",
    ];
  }
  const tags = d.socialTag ?? [];
  if (!tags.some((t) => t?.type === "soloTravellers")) tags.unshift({ type: "soloTravellers", text: `120+ solo travellers explored ${d.destination?.title ?? "this trip"} with us` });
  if (!tags.some((t) => t?.type === "womenJoined")) tags.push({ type: "womenJoined", text: `60+ women joined this trip` });
  d.socialTag = tags;

  // ── Upcoming batches (cloned from the latest batch's costing) ──
  const batches = d.batches ?? [];
  const template = batches[batches.length - 1];
  for (const date of UPCOMING_DATES) {
    if (batches.filter((b) => b?.date >= TODAY).length >= 4) break;
    if (batches.some((b) => b?.date === date)) continue;
    batches.push({
      date,
      seats: { status: "Open", max: 20, available: 12, booked: 8 },
      ...(template?.costing ? { costing: clone(template.costing) } : {}),
      startingPrice: template?.startingPrice ?? d.startingPrice,
      isDynamicCosting: false,
      seatsLeftManual: 6,
    });
  }
  d.batches = batches.sort((a, b) => (a.date < b.date ? -1 : 1));

  // ── Checkout extras (existing values win) ──
  const co = d.checkout ?? {};
  co.insurance ??= { cost: 5000 };
  co.flexibleCancellation ??= { cost: 5999 };
  co.offer ??= { amountLabel: "Upto ₹5000/-", title: "Early Bird Savings Await!" };
  if (intl) co.visa ??= { cost: 10000 };
  if (!Array.isArray(co.flights) || co.flights.length === 0) {
    const base = intl ? 32000 : 6500;
    co.flights = [
      { id: "flight-1", airline: "IndiGo", logo: CARRIERS.IndiGo.logo, logoBg: CARRIERS.IndiGo.bg, route: `New Delhi - ${departure}`, cabin: "Economy", duration: intl ? "6h 10m" : "1h 35m",
        stops: "Non-stop", from: { airport: "New Delhi (DEL)", time: "06:10" }, to: { airport: departure, time: intl ? "12:20" : "07:45" },
        cost: base, slashedCost: Math.round(base * 1.15) },
      { id: "flight-2", airline: "Air India", logo: CARRIERS["Air India"].logo, logoBg: CARRIERS["Air India"].bg, route: `Mumbai - ${departure}`, cabin: "Economy", duration: intl ? "8h 40m" : "2h 50m",
        stops: "1 Stop", from: { airport: "Mumbai (BOM)", time: "09:30" }, to: { airport: departure, time: intl ? "18:10" : "12:20" },
        cost: base + (intl ? 6000 : 2000), slashedCost: Math.round((base + (intl ? 6000 : 2000)) * 1.15) },
    ];
  }
  if (d.costing?.costingType === "transport" && !co.accommodation) {
    co.accommodation = {
      pricing: "addOn",
      options: [
        { type: "private", sharing: "double", occupancy: 2, cost: 3500 },
        { type: "shared", sharing: "double", occupancy: 2, cost: 3000 },
        { type: "shared", sharing: "triple", occupancy: 3, cost: 0 },
      ],
    };
  }
  d.checkout = co;

  d.showcase = true;
  d.showcaseMeta = {
    addedBy: "showcase-seed",
    addedAt: NOW.toISOString(),
    note: "Dummy data exercising every trip-page / checkout variation. Original in " + BACKUP + ".",
  };
  return d;
}

const client = new MongoClient(process.env.MONGO_CHAT_UX_DB_URI);
await client.connect();
const db = client.db(DB);
const col = db.collection(COLLECTION);
const backup = db.collection(BACKUP);

if (MODE === "undo") {
  const originals = await backup.find().toArray();
  for (const o of originals) await col.replaceOne({ _id: o._id }, o);
  console.log(`restored ${originals.length} documents from ${BACKUP}`);
  await client.close();
  process.exit(0);
}

const all = await col.find({ visibility: { $ne: false } }).toArray();
const picks = pickPerDestination(all);
for (const [dest, doc] of picks) {
  const original = (await backup.findOne({ _id: doc._id })) ?? doc;
  const next = buildShowcase(original);
  const a = next.dayWiseActivities;
  console.log(
    [dest.padEnd(20), doc.packageType?.padEnd(15), doc.slug].join(" | "),
    `\n    stays w/ photos ${next.dayWiseAccommodation.filter((x) => x.images).length}, same-acc ${next.dayWiseAccommodation.filter((x) => isSame(x.accommodationName)).length},` +
      ` leisure day ${a.some((x) => x.activities.length === 1 && x.activities[0].leisure)}, leisure hours ${a.some((x) => x.activities.length > 1 && x.activities.some((y) => y.leisure))},` +
      ` flights ${next.checkout.flights.length}, visa ${!!next.checkout.visa}, rooms add-on ${!!next.checkout.accommodation}, upcoming batches ${next.batches.filter((b) => b.date >= TODAY).length}`
  );
  if (MODE === "apply") {
    if (!(await backup.findOne({ _id: doc._id }))) await backup.insertOne(doc);
    await col.replaceOne({ _id: doc._id }, next);
  }
}
console.log(`\n${picks.length} destinations — ${MODE === "apply" ? "written" : "dry run, nothing written (pass --apply)"}`);
await client.close();
