/** Shared "My Bookings" list data used by the mobile page and desktop layout. */

export type BookingsTabKey = "upcoming" | "completed" | "cancelled";

export interface BookingSummary {
  ref: string;
  tripTitle: string;
  travelers: number;
  dateRange: string;
  durationLabel: string;
  pickUp: string;
  drop: string;
  paymentStatus: string;
  amountPaid: string;
  dueBalance: string;
  /** Base bucket before any cancellation status is applied. */
  category: "upcoming" | "completed";
}

export const SAMPLE_BOOKINGS: BookingSummary[] = [
  {
    ref: "WON457896",
    tripTitle:
      "11 Days Wanderon Backpacking Trip to Europe - France, Netherlands, Germany, Czechia",
    travelers: 4,
    dateRange: "23 July 2026 - 3 Aug 2026",
    durationLabel: "10N/11D",
    pickUp: "Paris Airport",
    drop: "Prague Airport",
    paymentStatus: "Partially Paid",
    amountPaid: "8,00,000",
    dueBalance: "7,95,116",
    category: "upcoming",
  },
  {
    ref: "WON451288",
    tripTitle: "7 Days Wanderon Bali Escape - Ubud, Seminyak & Nusa Penida",
    travelers: 2,
    dateRange: "12 Sep 2026 - 18 Sep 2026",
    durationLabel: "6N/7D",
    pickUp: "Denpasar Airport",
    drop: "Denpasar Airport",
    paymentStatus: "Partially Paid",
    amountPaid: "1,20,000",
    dueBalance: "1,45,000",
    category: "upcoming",
  },
];

export const BOOKINGS_TABS: { key: BookingsTabKey; label: string }[] = [
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

// ── Visa & flight bookings (desktop "My Bookings" Visa / Flights tabs) ──
// Kept separate from SAMPLE_BOOKINGS so the trip lists stay unchanged.

export type BookingKind = "trip" | "visa" | "flight";

export interface VisaBooking {
  ref: string;
  kind: "visa";
  visaTitle: string;
  country: string;
  dateRange: string;
  visaDuration: string;
  decisionBy: string;
  paymentStatus: string;
  amountPaid: string;
  dueBalance: string;
  category: BookingsTabKey;
}

export interface FlightBooking {
  ref: string;
  kind: "flight";
  routeTitle: string;
  travelers: number;
  fromCode: string;
  fromAirport: string;
  toCode: string;
  toAirport: string;
  departDate: string;
  arriveDate: string;
  note: string;
  paymentStatus: string;
  amountPaid: string;
  dueBalance: string;
  category: BookingsTabKey;
}

export const SAMPLE_VISA_BOOKINGS: VisaBooking[] = [
  {
    ref: "WONV202610412",
    kind: "visa",
    visaTitle: "Schengen Tourist Visa",
    country: "Europe",
    dateRange: "23 July 2026 - 3 Aug 2026",
    visaDuration: "30 Days",
    decisionBy: "05 Sep 2026",
    paymentStatus: "Fully Paid",
    amountPaid: "8,00,000",
    dueBalance: "4,73,535",
    category: "upcoming",
  },
];

export const SAMPLE_FLIGHT_BOOKINGS: FlightBooking[] = [
  {
    ref: "WONF457896",
    kind: "flight",
    routeTitle: "Delhi to Paris",
    travelers: 4,
    fromCode: "IGI",
    fromAirport: "Indira Gandhi International Airport, New Delhi",
    toCode: "CDG",
    toAirport: "Paris- Charles De Gaulle Airport, Paris",
    departDate: "Wed, 16 Sept",
    arriveDate: "Wed, 16 Sept",
    note: "Confirm flight timings with your PNR.",
    paymentStatus: "Fully Paid",
    amountPaid: "8,00,000",
    dueBalance: "4,73,535",
    category: "upcoming",
  },
];
