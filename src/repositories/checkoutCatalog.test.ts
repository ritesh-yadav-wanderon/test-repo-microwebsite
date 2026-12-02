import { describe, expect, it } from "vitest";
import {
  EMPTY_SELECTION,
  allocationGroups,
  bookingNotes,
  buildCheckoutCatalog,
  hasRequiredServices,
  requiredServicesHint,
  pricing,
  selectionErrors,
  toSelection,
  verifyVoucher,
  visibleRooms,
} from "./checkoutCatalog";
import { GST_RATE, TCS_RATE, WANDERON_DISCOUNT } from "./bookingRepository";

// Shapes mirror real `new-trip-data` documents (Ladakh = transport costing).
const ladakh = {
  slug: "leh-to-leh-7n-umlingla",
  title: "8 Days Thrilling Leh Ladakh Tour Package with Umling La",
  destination: { title: "Leh Ladakh", isInternational: false },
  durationNights: 7,
  durationDays: 8,
  departureCityOptions: ["Leh"],
  tripHighlightInclusions: ["Bike Rent and fuel for the Leh-to-Leh route"],
  costing: {
    costingType: "transport",
    advance: 8000,
    prices: [
      { title: "tempoTraveler", cost: 30999, slashedCost: 35999 },
      { title: "himalayan1", cost: 43999, slashedCost: 48999 },
      { title: "himalayan2", cost: 31999, slashedCost: 36999 },
      { title: "self1", cost: 37999, slashedCost: 0 },
    ],
  },
  batches: [
    { date: "2026-10-10", costing: { costingType: "transport", advance: 8000, prices: [{ title: "tempoTraveler", cost: 32999 }] } },
  ],
  checkout: {
    accommodation: {
      pricing: "addOn",
      options: [
        { type: "private", sharing: "double", occupancy: 2, cost: 3500 },
        { type: "shared", sharing: "double", occupancy: 2, cost: 3000 },
        { type: "shared", sharing: "triple", occupancy: 3, cost: 0 },
      ],
    },
    insurance: { cost: 5000 },
    flexibleCancellation: { cost: 5999 },
    offer: { amountLabel: "Upto ₹5000/-", title: "Christmas and New Year Savings Await!" },
  },
};

const europe = {
  slug: "europe-trip",
  title: "Europe Trip",
  destination: { title: "Europe", isInternational: true },
  durationNights: 10,
  durationDays: 11,
  costing: {
    costingType: "accommodation",
    advance: 35000,
    prices: [
      { title: "doubleSharing", cost: 180000, slashedCost: 200000 },
      { title: "tripleSharing", cost: 170000 },
    ],
  },
};

describe("buildCheckoutCatalog — transport trips (Ladakh)", () => {
  const cat = buildCheckoutCatalog(ladakh);

  it("labels transport codes and notes fuel/riders", () => {
    expect(cat.transport.map((t) => t.label)).toEqual([
      "RE Himalayan(solo)",
      "RE Himalayan(with pillion)",
      "Self Bike(solo)",
      "Seat-in-Coach",
    ]);
    expect(cat.transport[0].note).toBe("1 rider per bike · fuel included");
    expect(cat.transport[1]).toMatchObject({ riders: 2, note: "2 riders per bike · fuel included" });
    expect(cat.transport[2].note).toBe("1 rider per bike");
    expect(cat.transport[3].note).toBe("");
  });

  it("maps checkout.accommodation to add-on room cards", () => {
    expect(cat.roomPricing).toBe("addOn");
    expect(cat.rooms.map((r) => r.label)).toEqual([
      "Private Room (Double Sharing)",
      "Room Sharing — Double (Female)",
      "Room Sharing — Double (Male)",
      "Room Sharing — Triple (Female)",
      "Room Sharing — Triple (Male)",
    ]);
    expect(cat.insurance).toEqual({ cost: 5000 });
    expect(cat.trip.offer?.title).toMatch(/Christmas/);
    expect(cat.tcsRate).toBe(0); // domestic: no TCS
  });

  it("prices off the chosen batch when it has its own costing", () => {
    expect(buildCheckoutCatalog(ladakh, "2026-10-10").transport[0].cost).toBe(32999);
    expect(buildCheckoutCatalog(ladakh, "2026-10-10").trip.dateRange).toBe("10 October 2026 - 17 Oct 2026");
  });

  it("requires transport and rooms to cover every traveller", () => {
    const sel = { ...EMPTY_SELECTION, travellers: 2, transport: { himalayan2: 2 } };
    expect(selectionErrors(cat, sel).rooms).toBeDefined();
    expect(selectionErrors(cat, { ...sel, rooms: { "private-double": 1 } })).toEqual({});
  });

  it("bills transport + paid add-ons; free triple sharing isn't billed", () => {
    const sel = {
      ...EMPTY_SELECTION,
      travellers: 3,
      transport: { tempoTraveler: 3 },
      rooms: { "shared-triple-female": 3 },
      insurance: 2,
      flexibleCancel: true,
    };
    const p = pricing(cat, sel);
    expect(p.lines.map((l) => [l.label, l.qty])).toEqual([
      ["Seat-in-Coach", 3],
      ["Insurance", 2],
      ["Flexible Cancellation", 3],
    ]);
    const gross = 30999 * 3 + 5000 * 2 + 5999 * 3;
    expect(p.gross).toBe(gross);
    const net = gross - WANDERON_DISCOUNT;
    expect(p.taxes).toBe(Math.round(net * GST_RATE));
    expect(p.toPay).toBe(net + p.taxes);
    expect(p.strikeSavings).toBe((35999 - 30999) * 3);
    expect(p.advance).toBe(8000 * 3);
  });

  it("groups step-2 travellers per shared room type and per private room", () => {
    const sel = { ...EMPTY_SELECTION, travellers: 5, rooms: { "private-double": 1, "shared-triple-female": 3 } };
    expect(allocationGroups(cat, sel).map((g) => [g.label, g.slots, g.gender])).toEqual([
      ["Private Room:1 (Double Sharing)", 2, null],
      ["Sharing — Triple (Female)", 3, "Female"],
    ]);
  });

  it("female-/male-only bookings make every allocation that gender", () => {
    const sel = { ...EMPTY_SELECTION, travellers: 2, bookingFor: "female" as const, rooms: { "private-double": 1 } };
    expect(allocationGroups(cat, sel).map((g) => g.gender)).toEqual(["Female"]);
    expect(allocationGroups(cat, { ...sel, bookingFor: "male" }).map((g) => g.gender)).toEqual(["Male"]);
    expect(allocationGroups(cat, { ...sel, bookingFor: "mixed" }).map((g) => g.gender)).toEqual([null]);
  });

  it("male-only hides female rooms", () => {
    const sel = { ...EMPTY_SELECTION, bookingFor: "male" as const };
    expect(visibleRooms(cat, sel).some((r) => r.gender === "Female")).toBe(false);
    expect(visibleRooms(cat, sel).some((r) => r.kind === "private")).toBe(true);
  });

  it("women-only hides male rooms from selection, billing and groups", () => {
    const sel = { ...EMPTY_SELECTION, bookingFor: "female" as const, rooms: { "shared-double-male": 2 } };
    expect(allocationGroups(cat, sel)).toEqual([]);
    expect(pricing(cat, sel).lines).toEqual([]);
  });
});

describe("buildCheckoutCatalog — accommodation trips", () => {
  const cat = buildCheckoutCatalog(europe);

  it("uses room sharing as the base fare, double also as a private room", () => {
    expect(cat.transport).toEqual([]);
    expect(cat.roomPricing).toBe("base");
    expect(cat.rooms.map((r) => r.id)).toEqual([
      "private-double",
      "shared-double-female",
      "shared-double-male",
      "shared-triple-female",
      "shared-triple-male",
    ]);
    expect(cat.tcsRate).toBe(TCS_RATE); // international
    expect(cat.insurance).toBeNull();
    expect(cat.flights).toEqual([]);
  });

  it("applies coupon, EB pass and wallet in order", () => {
    const sel = { ...EMPTY_SELECTION, travellers: 1, rooms: { "shared-triple-male": 1 } };
    const p = pricing(cat, sel, { coupon: 1500, ebPass: 1500, wallet: 500 });
    const net = 170000 - WANDERON_DISCOUNT - 1500 - 1500;
    const taxes = Math.round(net * GST_RATE) + Math.round(net * TCS_RATE);
    expect(p.toPay).toBe(net + taxes - 500);
    expect(p.gst).toBe(Math.round(net * GST_RATE));
    expect(p.tcs).toBe(Math.round(net * TCS_RATE));
    expect(p.gst + p.tcs).toBe(p.taxes);
  });
});

describe("hasRequiredServices", () => {
  it("transport trips need a transport and a room pick (a free room counts)", () => {
    const cat = buildCheckoutCatalog(ladakh);
    const base = { ...EMPTY_SELECTION, travellers: 2 };
    expect(hasRequiredServices(cat, base)).toBe(false);
    expect(hasRequiredServices(cat, { ...base, transport: { himalayan1: 1 } })).toBe(false);
    expect(hasRequiredServices(cat, { ...base, rooms: { "shared-triple-male": 1 } })).toBe(false);
    expect(hasRequiredServices(cat, { ...base, transport: { himalayan1: 1 }, rooms: { "shared-triple-male": 1 } })).toBe(true);
    // add-ons alone don't count
    expect(hasRequiredServices(cat, { ...base, insurance: 2, flexibleCancel: true })).toBe(false);
  });

  it("room-only trips need just a room", () => {
    const cat = buildCheckoutCatalog(europe);
    expect(hasRequiredServices(cat, { ...EMPTY_SELECTION })).toBe(false);
    expect(hasRequiredServices(cat, { ...EMPTY_SELECTION, rooms: { "shared-double-female": 1 } })).toBe(true);
  });

  it("a room hidden by women-only no longer counts", () => {
    const cat = buildCheckoutCatalog(europe);
    expect(hasRequiredServices(cat, { ...EMPTY_SELECTION, bookingFor: "female" as const, rooms: { "shared-double-male": 1 } })).toBe(false);
  });
});

describe("requiredServicesHint", () => {
  it("names only the categories the trip offers, and clears once satisfied", () => {
    const ladakhCat = buildCheckoutCatalog(ladakh);
    expect(requiredServicesHint(ladakhCat, EMPTY_SELECTION)).toBe(
      "Selecting at least one transport and one accommodation option is mandatory to continue."
    );
    expect(
      requiredServicesHint(ladakhCat, { ...EMPTY_SELECTION, transport: { himalayan1: 1 }, rooms: { "shared-triple-male": 1 } })
    ).toBeNull();
    expect(requiredServicesHint(buildCheckoutCatalog(europe), EMPTY_SELECTION)).toBe(
      "Selecting at least one accommodation option is mandatory to continue."
    );
  });
});

describe("bookingNotes", () => {
  it("domestic: trip notes (minus its GST line), GST, no TCS/PAN, booking amount", () => {
    const doc = {
      ...ladakh,
      costing: {
        ...ladakh.costing,
        priorDays: 15,
        notes: ["INR 5,000/- needs to be submitted as security for the bike.", " 5% GST will be applicable", "INR 5,000/- needs to be submitted as security for the bike."],
      },
    };
    const notes = bookingNotes(buildCheckoutCatalog(doc));
    expect(notes[0]).toMatch(/security for the bike/);
    expect(notes.filter((n) => /security/.test(n))).toHaveLength(1);
    expect(notes.some((n) => /^\s*5% GST will/.test(n))).toBe(false);
    expect(notes).toContain('GST @ 5% is applicable on the total trip cost and is included in "Taxes & Charges".');
    expect(notes).toContain("No TCS applies to domestic trips, and PAN is not required.");
    expect(notes.find((n) => n.startsWith("Pay to Book"))).toMatch(/₹8,000\/- per traveller.*15 days before departure/);
  });

  it("international: TCS, PAN requirement and TCS split across PANs", () => {
    const notes = bookingNotes(buildCheckoutCatalog(europe));
    expect(notes.some((n) => /TCS @ 5% is collected on international/.test(n))).toBe(true);
    expect(notes.some((n) => /PAN is mandatory for every traveller/.test(n))).toBe(true);
    expect(notes.some((n) => /distributed equally across all PAN numbers/.test(n))).toBe(true);
  });
});

describe("fallbacks", () => {
  it("a legacy link without a product still prices a double-sharing room", () => {
    const cat = buildCheckoutCatalog(null, "", { title: "Some Trip", perPerson: "₹62,999" });
    expect(cat.trip.title).toBe("Some Trip");
    expect(cat.rooms[0]).toMatchObject({ cost: 62999, kind: "shared" });
  });

  it("toSelection maps an old women-only draft to a female-only booking", () => {
    expect(toSelection({ womenOnly: true }).bookingFor).toBe("female");
    expect(toSelection({ bookingFor: "male" }).bookingFor).toBe("male");
    expect(toSelection({ bookingFor: "nope" }).bookingFor).toBe("mixed");
  });

  it("toSelection drops junk from a client-written draft", () => {
    expect(toSelection({ travellers: 0, rooms: { a: 2, b: -1, c: "x" } })).toMatchObject({
      travellers: 1,
      rooms: { a: 2 },
    });
  });
});

describe("verifyVoucher", () => {
  it("needs a known code and its 4-digit PIN", () => {
    expect(verifyVoucher("", "")).toMatchObject({ ok: false, field: "code" });
    expect(verifyVoucher("NOPE", "1234")).toMatchObject({ ok: false, field: "code" });
    expect(verifyVoucher("eb20k", "12")).toMatchObject({ ok: false, field: "pin", error: "Enter the 4-digit PIN." });
    expect(verifyVoucher("EB20K", "9999")).toMatchObject({ ok: false, field: "pin" });
    expect(verifyVoucher(" eb20k ", "0462")).toMatchObject({ ok: true, voucher: { code: "EB20K", kind: "eb" } });
  });

  it("the Early Bird sheet only takes Early Bird vouchers", () => {
    expect(verifyVoucher("GIFT750", "7500", "eb")).toMatchObject({ ok: false, field: "code" });
    expect(verifyVoucher("GIFT750", "7500")).toMatchObject({ ok: true, voucher: { kind: "coupon" } });
  });
});
