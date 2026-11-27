import { describe, expect, it } from "vitest";
import { deriveTripEnds, isCustomisedPackage } from "./productDetailMapper";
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
