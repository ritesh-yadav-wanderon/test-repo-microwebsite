import { describe, expect, it } from "vitest";
import { deriveTripEnds, isCustomisedPackage, mergeProductData } from "./productDetailMapper";
import type { ProductDetail } from "@/repositories";

describe("isCustomisedPackage", () => {
  it("treats private trips (Customised/Customized) as customised", () => {
    expect(isCustomisedPackage("Customised")).toBe(true);
    expect(isCustomisedPackage("customized")).toBe(true);
    expect(isCustomisedPackage("Customised Trip")).toBe(true);
  });
  it("treats group trips and missing values as fixed", () => {
    expect(isCustomisedPackage("Fixed Departure")).toBe(false);
    expect(isCustomisedPackage("")).toBe(false);
    expect(isCustomisedPackage(undefined)).toBe(false);
  });
});

describe("deriveTripEnds", () => {
  const acc = (...cities: string[]) => cities.map((city, i) => ({ day: i + 1, city }));
  const doc = (d: Record<string, unknown>) => d as unknown as ProductDetail;

  it("never returns an Overnight journey night — one-way trip ending on a night bus", () => {
    expect(deriveTripEnds(doc({
      itineraryRoute: ["Srinagar", "Leh", "Manali", "Delhi"],
      departureCityOptions: ["Srinagar"],
      dayWiseAccommodation: acc("Srinagar", "Leh", "Manali", "Overnight", "end"),
      dayWiseTransfer: [{ pickUp: "Leh", dropOff: "Manali" }],
    }))).toEqual({ start: "Srinagar", end: "Delhi" });
  });

  it("round trip starting with an overnight journey: pickup point both ends", () => {
    expect(deriveTripEnds(doc({
      itineraryRoute: ["Delhi", "Kaza", "Delhi"],
      departureCityOptions: ["Delhi"],
      dayWiseAccommodation: acc("Overnight", "Kaza", "Overnight", "end"),
    }))).toEqual({ start: "Delhi", end: "Delhi" });
  });

  it("uses the airport pickup name for round trips", () => {
    expect(deriveTripEnds(doc({
      itineraryRoute: ["Bagdogra", "Thimphu", "Bagdogra"],
      departureCityOptions: ["Bagdogra Airport"],
      dayWiseAccommodation: acc("Phuntsholing", "Thimphu", "end"),
    }))).toEqual({ start: "Bagdogra Airport", end: "Bagdogra Airport" });
  });

  it("falls back to the last stay when the route ends at a sightseeing spot", () => {
    expect(deriveTripEnds(doc({
      itineraryRoute: ["Phuket", "Krabi", "Phi Phi Island"],
      departureCityOptions: ["Phuket Airport"],
      dayWiseAccommodation: acc("Krabi", "Phuket", "end"),
    }))).toEqual({ start: "Phuket Airport", end: "Phuket" });
  });

  it("strips night-count prefixes from route stops", () => {
    expect(deriveTripEnds(doc({
      itineraryRoute: ["3N Paris", "1N Rome"],
      departureCityOptions: ["Paris Airport"],
      dayWiseAccommodation: acc("Paris", "Rome", "end"),
    }))).toEqual({ start: "Paris Airport", end: "Rome" });
  });
});

describe("mergeProductData — optional showcase fields", () => {
  const doc = (d: Record<string, unknown>) => d as unknown as ProductDetail;

  it("maps hotel photos, nights, check-in/out, note, day title and leisure activities", () => {
    const data = mergeProductData(doc({
      dayWiseAccommodation: [
        { day: 1, city: "Paris", accommodationName: "Hotel A", nights: 2, checkIn: "2:00 PM", checkOut: "11:00 AM",
          note: "Or similar", images: ["/a.jpg", "/b.jpg"] },
        { day: 2, city: "Paris", accommodationName: "Same Accommodation as of Day-1" },
      ],
      dayWiseActivities: [
        { day: 1, title: "Arrival in Paris", activities: [{ title: "Evening at leisure", leisure: true, description: "Walk the Seine", images: ["/l.jpg"] }] },
        { day: 2, activities: [{ title: "City tour", image: "/t.jpg" }] },
      ],
      exclusions: ["Lunch"],
    }));
    const [d1, d2] = data.itinerary;
    expect(d1).toMatchObject({
      summary: ["Arrival in Paris"], stayNights: 2, stayCheckIn: "2:00 PM", stayCheckOut: "11:00 AM",
      stayNote: "Or similar", stayPhotos: ["/a.jpg", "/b.jpg"],
    });
    expect(d1.activities?.[0]).toMatchObject({ isLeisure: true, leisureDesc: "Walk the Seine", leisurePhotos: ["/l.jpg"] });
    expect(d2.summary).toBeUndefined();
    expect(d2.stayPhotos).toBeUndefined();
    expect(d2.activities?.[0].isLeisure).toBeUndefined();
    expect(data.exclusions).toEqual(["Lunch"]);
  });
});

describe("mergeProductData — departure transfer and struck price", () => {
  const doc = (d: Record<string, unknown>) => d as unknown as ProductDetail;
  const days = {
    dayWiseAccommodation: [
      { day: 1, city: "Rome", accommodationName: "Hotel Roma" },
      { day: 2, city: "end" },
    ],
    dayWiseActivities: [{ day: 2, activities: [{ title: "Fly home" }] }],
  };

  it("international: last hotel → airport, no activities on the departure day", () => {
    const last = mergeProductData(doc({ ...days, destination: { isInternational: true } })).itinerary.at(-1)!;
    expect(last.departure).toEqual({ from: "Hotel Roma", to: "Rome Airport" });
    expect(last.activities).toBeUndefined();
  });

  it("domestic: last stay → drop point", () => {
    const last = mergeProductData(doc({
      dayWiseAccommodation: [{ day: 1, city: "Manali", accommodationName: "Snow Inn" }, { day: 2, city: "end" }],
      itineraryRoute: ["Delhi", "Manali", "Delhi"],
      departureCityOptions: ["Delhi"],
      destination: { isInternational: false },
    })).itinerary.at(-1)!;
    expect(last.departure).toEqual({ from: "Manali", to: "Delhi" });
  });

  it("struck price = starting price + its fare's discount", () => {
    const data = mergeProductData(doc({
      startingPrice: 41999,
      costing: { prices: [{ cost: 27999, slashedCost: 31999 }, { cost: 41999, slashedCost: 45999 }] },
    }));
    expect(data.slashedPrice).toBe(45999);
    expect(mergeProductData(doc({ startingPrice: 5000, costing: { prices: [{ cost: 5000 }] } })).slashedPrice).toBeUndefined();
  });
});
