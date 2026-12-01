import { useCallback } from "react";
import { STORAGE_KEYS } from "@/repositories";
import { usePersistentState } from "./usePersistentState";
import {
  EMPTY_TRAVELLER,
  PERSONAL_FIELDS,
  type TravellerDetails,
} from "@/components/CoTravellerModal/CoTravellerModal";
import type { CoTravellerData } from "@/components/CoTravellerSheet";

/** A traveller saved in the account's co-traveller collection. */
export interface SavedCoTraveller extends TravellerDetails {
  id: string;
  /** Relationship shown on the card, when known. */
  relation?: string;
}

const base = { ...EMPTY_TRAVELLER };

/** First-visit seed until the profile API exposes saved travellers. */
export const SEED_CO_TRAVELLERS: SavedCoTraveller[] = [
  { ...base, id: "ct-1", firstName: "Priya", lastName: "Trivedi", gender: "Female", dob: "1997-03-14", email: "priya.trivedi@gmail.com", whatsapp: "9812345601", relation: "Spouse" },
  { ...base, id: "ct-2", firstName: "Rakesh", lastName: "Trivedi", gender: "Male", dob: "1968-06-02", email: "rakesh.trivedi@gmail.com", whatsapp: "9812345602", relation: "Father" },
  { ...base, id: "ct-3", firstName: "Meera", lastName: "Trivedi", gender: "Female", dob: "1972-01-21", email: "meera.trivedi@gmail.com", whatsapp: "9812345603", relation: "Mother" },
];

const newId = () => `ct-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const travellerFullName = (t: Pick<TravellerDetails, "firstName" | "middleName" | "lastName">) =>
  [t.firstName, t.middleName, t.lastName].map((x) => (x ?? "").trim()).filter(Boolean).join(" ");

/** "DD-MM-YYYY" / "DD/MM/YYYY" (booking forms) → ISO "YYYY-MM-DD"; ISO passes through. */
function toIsoDate(v: string) {
  const s = (v ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
}

const capitalise = (v: string) => (v ? v[0].toUpperCase() + v.slice(1).toLowerCase() : "");

/** Booking-form traveller → collection fields (booking-only KYC fields such as
 *  address, Aadhaar and passport stay on the booking). */
export function fromBookingTraveller(c: CoTravellerData): TravellerDetails {
  return {
    ...EMPTY_TRAVELLER,
    firstName: c.firstName.trim(),
    middleName: c.middleName.trim(),
    lastName: c.lastName.trim(),
    gender: capitalise(c.gender),
    dob: toIsoDate(c.dob),
    email: c.email.trim(),
    whatsapp: c.whatsapp.replace(/\D/g, "").slice(-10),
    altPhone: c.altNumber.replace(/\D/g, "").slice(-10),
  };
}

/** Find the saved traveller a booking row refers to: same WhatsApp number,
 *  else same full name. */
export function findSavedMatch(list: SavedCoTraveller[], c: CoTravellerData) {
  const phone = c.whatsapp.replace(/\D/g, "").slice(-10);
  const name = travellerFullName(c).toLowerCase();
  return (
    (phone && list.find((t) => t.whatsapp === phone)) ||
    (name && list.find((t) => travellerFullName(t).toLowerCase() === name)) ||
    undefined
  );
}

/**
 * The account's co-traveller collection, saved in the browser (localStorage)
 * and shared by the Co-travellers page and the booking pages.
 */
export function useCoTravellers() {
  const { value: travellers, setValue, ready } = usePersistentState<SavedCoTraveller[]>(
    STORAGE_KEYS.coTravellers,
    SEED_CO_TRAVELLERS
  );

  const add = useCallback(
    (d: TravellerDetails, relation?: string) => {
      const id = newId();
      setValue((list) => [...list, { ...d, id, relation }]);
      return id;
    },
    [setValue]
  );

  const update = useCallback(
    (id: string, d: Partial<SavedCoTraveller>) =>
      setValue((list) => list.map((t) => (t.id === id ? { ...t, ...d, id } : t))),
    [setValue]
  );

  const remove = useCallback(
    (id: string) => setValue((list) => list.filter((t) => t.id !== id)),
    [setValue]
  );

  /** Upsert personal details into the collection: updates `linkedId` (or a
   *  phone/name match), otherwise adds a new co-traveller. Booking-only
   *  fields (services, ID, PAN, passport) are not copied. Returns the id. */
  const saveDetails = useCallback(
    (d: TravellerDetails, linkedId?: string | null) => {
      const personal: TravellerDetails = {
        ...EMPTY_TRAVELLER,
        firstName: d.firstName.trim(),
        middleName: d.middleName.trim(),
        lastName: d.lastName.trim(),
        gender: d.gender,
        nationality: d.nationality,
        dob: d.dob,
        email: d.email.trim(),
        countryCode: d.countryCode,
        whatsapp: d.whatsapp,
        altCountryCode: d.altCountryCode,
        altPhone: d.altPhone,
      };
      let savedId = "";
      setValue((list) => {
        const name = travellerFullName(personal).toLowerCase();
        const target =
          (linkedId && list.find((t) => t.id === linkedId)) ||
          (personal.whatsapp && list.find((t) => t.whatsapp === personal.whatsapp)) ||
          (name && list.find((t) => travellerFullName(t).toLowerCase() === name)) ||
          undefined;
        if (target) {
          savedId = target.id;
          return list.map((t) =>
            t.id === target.id ? { ...t, ...personal, isSelf: t.isSelf, relation: t.relation } : t
          );
        }
        savedId = newId();
        return [...list, { ...personal, id: savedId }];
      });
      return savedId;
    },
    [setValue]
  );

  /** Booking traveller form → collection (the booking flow's rule):
   *  - picked from the collection and left as-is → nothing is written;
   *  - picked and any personal field edited (even one letter) → saved as a
   *    NEW co-traveller, the original stays untouched;
   *  - a brand-new traveller → added.
   *  Booking-only fields (primary, services, ID, PAN, passport) are never
   *  copied into the collection. Returns the collection id it maps to. */
  const saveBookingTraveller = useCallback(
    (d: TravellerDetails, source?: TravellerDetails & { id: string }) => {
      const personal = { ...EMPTY_TRAVELLER } as TravellerDetails;
      for (const k of PERSONAL_FIELDS) personal[k] = d[k] ?? "";
      if (source && PERSONAL_FIELDS.every((k) => (source[k] ?? "") === (personal[k] ?? ""))) {
        return source.id;
      }
      const id = newId();
      setValue((list) => [...list, { ...personal, isSelf: false, id }]);
      return id;
    },
    [setValue]
  );

  /** Save a traveller entered on a booking into the collection: updates the
   *  saved entry it came from (`linkedId`, or a phone/name match), otherwise
   *  adds it as a new co-traveller. Returns the saved id. */
  const saveFromBooking = useCallback(
    (c: CoTravellerData, linkedId?: string | null) => {
      const details = fromBookingTraveller(c);
      let savedId = "";
      setValue((list) => {
        const target =
          (linkedId && list.find((t) => t.id === linkedId)) || findSavedMatch(list, c);
        if (target) {
          savedId = target.id;
          // Keep collection-only fields (nationality, relation…) from the saved copy.
          return list.map((t) =>
            t.id === target.id
              ? { ...t, ...details, nationality: t.nationality, isSelf: t.isSelf, relation: t.relation, dob: details.dob || t.dob }
              : t
          );
        }
        savedId = newId();
        return [...list, { ...details, id: savedId }];
      });
      return savedId;
    },
    [setValue]
  );

  return { travellers, ready, add, update, remove, saveFromBooking, saveDetails, saveBookingTraveller };
}
