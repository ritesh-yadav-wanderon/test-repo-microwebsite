import { useCallback } from "react";
import { STORAGE_KEYS } from "@/repositories";
import { usePersistentState } from "./usePersistentState";
import type { TravellerDetails } from "@/components/CoTravellerModal/CoTravellerModal";
import type { CoTravellerData } from "@/components/CoTravellerSheet";

/** A traveller assigned to one of the booking's services. */
export interface BookingTraveller extends TravellerDetails {
  id: string;
  /** Saved co-traveller this entry was picked from / synced to. */
  savedId?: string;
}

interface BookingTravellersState {
  bookedForSelf: boolean;
  /** service id → travellers allocated to it */
  byService: Record<string, BookingTraveller[]>;
}

const EMPTY_STATE: BookingTravellersState = { bookedForSelf: true, byService: {} };

const newId = () => `bt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

/**
 * Travellers allocated to each service of a booking (Figma 11988:35267),
 * saved in the browser per booking ref.
 */
export function useBookingTravellers(ref: string) {
  const { value: all, setValue } = usePersistentState<Record<string, BookingTravellersState>>(
    STORAGE_KEYS.bookingTravellers,
    {}
  );
  const state = all[ref] ?? EMPTY_STATE;

  const patch = useCallback(
    (fn: (s: BookingTravellersState) => BookingTravellersState) =>
      setValue((prev) => ({ ...prev, [ref]: fn(prev[ref] ?? EMPTY_STATE) })),
    [ref, setValue]
  );

  const setBookedForSelf = useCallback(
    (on: boolean) => patch((s) => ({ ...s, bookedForSelf: on })),
    [patch]
  );

  /** Add or update a traveller in a service. Only one traveller per booking
   *  can be the primary traveller. */
  const save = useCallback(
    (serviceId: string, t: Omit<BookingTraveller, "id"> & { id?: string }) =>
      patch((s) => {
        const id = t.id ?? newId();
        const byService: Record<string, BookingTraveller[]> = {};
        for (const [sid, list] of Object.entries(s.byService)) {
          byService[sid] = t.isPrimary ? list.map((x) => ({ ...x, isPrimary: false })) : list;
        }
        const list = byService[serviceId] ?? [];
        const entry = { ...t, id } as BookingTraveller;
        byService[serviceId] = list.some((x) => x.id === id)
          ? list.map((x) => (x.id === id ? entry : x))
          : [...list, entry];
        return { ...s, byService };
      }),
    [patch]
  );

  const remove = useCallback(
    (serviceId: string, id: string) =>
      patch((s) => ({
        ...s,
        byService: { ...s.byService, [serviceId]: (s.byService[serviceId] ?? []).filter((x) => x.id !== id) },
      })),
    [patch]
  );

  return { ...state, setBookedForSelf, save, remove };
}

/** ISO yyyy-mm-dd → DD-MM-YYYY (the booking/cancellation screens' format). */
const toDmy = (iso?: string) => {
  const [y, m, d] = (iso ?? "").split("-");
  return y && m && d ? `${d}-${m}-${y}` : "";
};

/** Booking traveller → the legacy shape used by the cancellation flow. */
export function toCoTravellerData(t: TravellerDetails): CoTravellerData {
  return {
    firstName: t.firstName,
    middleName: t.middleName,
    lastName: t.lastName,
    gender: t.gender.toLowerCase(),
    dob: toDmy(t.dob),
    whatsapp: t.whatsapp,
    altNumber: t.altPhone,
    email: t.email,
    addr1: "",
    addr2: "",
    country: "",
    pincode: "",
    city: "",
    stateName: "",
    aadhaar: t.idType === "Aadhaar Card" ? (t.idNumber ?? "") : "",
    passportNo: t.passportNo ?? "",
    passportValid: toDmy(t.passportValid),
  };
}
