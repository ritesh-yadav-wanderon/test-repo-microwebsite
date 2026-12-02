import { describe, expect, it } from "vitest";
import { travellerDocs, type BookingTravellerConfig } from "./CoTravellerModal";

const base: BookingTravellerConfig = {
  title: "",
  saved: [],
  transportOptions: [],
  flightOptions: [],
  passportMinDate: "2027-01-01",
  passportMinLabel: "1 January 2027",
  passportRequired: false,
};

describe("travellerDocs", () => {
  it("Indian on a domestic trip: identification proof only", () => {
    expect(travellerDocs("Indian", { ...base, international: false })).toEqual({
      id: true,
      pan: false,
      passport: false,
      required: true,
    });
  });

  it("Indian on an international trip: PAN and passport", () => {
    expect(travellerDocs("Indian", { ...base, international: true })).toMatchObject({ id: false, pan: true, passport: true });
  });

  it("other nationalities: passport only, domestic or international", () => {
    for (const international of [false, true])
      expect(travellerDocs("Nepalese", { ...base, international })).toMatchObject({ id: false, pan: false, passport: true });
  });

  it("without `international` (My Bookings) the old flags apply", () => {
    expect(travellerDocs("Nepalese", { ...base, showPan: false })).toEqual({
      id: true,
      pan: false,
      passport: true,
      required: false,
    });
  });
});
