import { useState } from "react";
import CoTravellerModal, {
  EMPTY_TRAVELLER,
  type BookingTravellerConfig,
  type TravellerDetails,
} from "@/components/CoTravellerModal/CoTravellerModal";
import { useAuth } from "@/context/AuthContext";
import type { Checkout } from "@/hooks/useCheckout";
import type { BookingTraveller } from "@/hooks/useBookingTravellers";
import { travellerFullName, useCoTravellers, type SavedCoTraveller } from "@/hooks/useCoTravellers";
import { selectedFlightLabels, selectedTransportLabels, type AllocationGroup } from "@/repositories";
import { C, CtaBar, Icon, useCheckoutLayout } from "./parts";

const BT = "/figma/booking-travellers/";

/** "6 January 2027" from an ISO date. */
const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/** Step 2 — Traveller Details (Figma 11029:71786 empty, 11417:10203 filled). */
export default function TravellersStep({ co }: { co: Checkout }) {
  const { user } = useAuth();
  const { travellers: collection, saveBookingTraveller } = useCoTravellers();
  const { byService, bookedForSelf, setBookedForSelf, save, remove } = co.allocation;
  const [form, setForm] = useState<{
    group: AllocationGroup;
    traveller?: BookingTraveller;
  } | null>(null);
  const { desktop } = useCheckoutLayout();
  // Desktop: "Fill Details Later" is a checkbox the CTA honours (Figma 12079:14089).
  const [fillLater, setFillLater] = useState(false);

  const allocatedList = co.groups.flatMap((g) => byService[g.id] ?? []);
  const usedSavedIds = new Set(allocatedList.map((t) => t.savedId).filter(Boolean));

  // Picker options: the account holder first when booking for yourself, then
  // the saved co-travellers not already on this booking.
  const [selfFirst, ...selfRest] = (user?.name ?? "").split(" ");
  const selfEntry: SavedCoTraveller | null = bookedForSelf
    ? (collection.find((t) => t.isSelf) ??
      (user
        ? {
            ...EMPTY_TRAVELLER,
            id: "self",
            isSelf: true,
            firstName: selfFirst ?? "",
            lastName: selfRest.join(" "),
            countryCode: user.countryCode ?? "+91",
            whatsapp: user.phone ?? "",
          }
        : null))
    : null;
  const pickable = (t: SavedCoTraveller) => t.id === form?.traveller?.savedId || !usedSavedIds.has(t.id);
  // No co-travellers in the account's collection → no picker at all (the
  // form starts blank), even when booking for yourself.
  const saved =
    collection.length === 0
      ? []
      : [selfEntry, ...collection.filter((t) => t.id !== selfEntry?.id)].filter(
          (t): t is SavedCoTraveller => !!t && pickable(t),
        );

  const travellerNo = (t?: BookingTraveller) =>
    t ? allocatedList.findIndex((x) => x.id === t.id) + 1 : allocatedList.length + 1;
  const otherPrimary = allocatedList.some((t) => t.isPrimary && t.id !== form?.traveller?.id);
  // Booking for yourself: one traveller can be marked as you (and is primary).
  const otherSelf = allocatedList.some((t) => t.isSelf && t.id !== form?.traveller?.id);
  const showSelf = bookedForSelf && !otherSelf;

  const passportMin = (() => {
    // Passport must be valid 6 months past the trip's start.
    const start = co.trip.batchDate ? new Date(`${co.trip.batchDate}T00:00:00`) : new Date();
    start.setMonth(start.getMonth() + 6);
    return start.toISOString().slice(0, 10);
  })();

  const config: BookingTravellerConfig | undefined = form
    ? {
        title: `Traveller ${travellerNo(form.traveller)}: Personal Details`,
        saved,
        transportOptions: selectedTransportLabels(co.catalog, co.selection),
        flightOptions: selectedFlightLabels(co.catalog, co.selection),
        passportMinDate: passportMin,
        passportMinLabel: longDate(passportMin),
        passportRequired: co.trip.isInternational,
        // Documents follow nationality × destination (travellerDocs).
        international: co.trip.isInternational,
        showPrimary: !otherPrimary,
        showSelf,
        gender: form.group.gender ?? undefined,
        lockGender: co.selection.bookingFor !== "mixed",
      }
    : undefined;

  const onSave = (d: TravellerDetails, sourceId?: string) => {
    if (!form) return;
    const source = sourceId ? saved.find((t) => t.id === sourceId) : undefined;
    const savedId = saveBookingTraveller(d, source);
    save(form.group.id, { ...d, id: form.traveller?.id, savedId });
    setForm(null);
  };

  const nothingAdded = allocatedList.length === 0;

  return (
    <>
      <div className="co-tr">
        <div className="co-row">
          <span className="co-row-label">Are you booking for yourself?</span>
          <button
            type="button"
            className="co-switch"
            role="switch"
            aria-checked={bookedForSelf}
            aria-label="Are you booking for yourself?"
            onClick={() => setBookedForSelf(!bookedForSelf)}
          >
            <img src={`/figma/listing/toggle/toggle-${bookedForSelf ? "on" : "off"}.svg`} alt="" aria-hidden />
          </button>
        </div>
        <p className="co-note">
          <Icon name="icon-info-yellow-16.svg" />
          Fill traveller details against the appropriate services.
        </p>

        {co.groups.map((g) => {
          const list = byService[g.id] ?? [];
          const pending = Math.max(0, g.slots - list.length);
          return (
            <section key={g.id} aria-label={g.label} className="co-tr-group">
              <div className="co-strip co-bleed" />
              <div className="co-row">
                <span className={`co-chip co-chip--${g.tone}`}>{g.label}</span>
                <span className={`co-status${pending && co.showTravellerErrors ? " co-status--pending" : ""}`}>
                  {pending ? `${pending} Pending` : `${g.slots} Completed`}
                </span>
              </div>
              {list.map((t) => (
                <div className="co-person" key={t.id}>
                  <button
                    type="button"
                    className="co-person-card"
                    aria-label={`View ${travellerFullName(t)}'s details`}
                    onClick={() => setForm({ group: g, traveller: t })}
                  >
                    <span>
                      {travellerFullName(t)}
                      {t.isPrimary && <em className="co-primary">Primary</em>}
                    </span>
                    <Icon name="icon-view.svg" size={20} />
                  </button>
                  <button
                    type="button"
                    className="co-icon-btn"
                    aria-label={`Remove ${travellerFullName(t)}`}
                    onClick={() => remove(g.id, t.id)}
                  >
                    <img src={`${BT}icon-delete.svg`} width={20} height={20} alt="" aria-hidden />
                  </button>
                </div>
              ))}
              {pending > 0 && (
                <button type="button" className="co-add" onClick={() => setForm({ group: g })}>
                  <img src={`${BT}icon-plus.svg`} width={20} height={20} alt="" aria-hidden />
                  {list.length > 0 && !g.id.startsWith("private") ? "Add Co-Traveller" : "Add Traveller"}
                </button>
              )}
            </section>
          );
        })}

        {nothingAdded && (
          <>
            <div className="co-strip co-bleed" />
            {desktop ? (
              <button
                type="button"
                className="co-add co-filllater"
                role="checkbox"
                aria-checked={fillLater}
                onClick={() => setFillLater((v) => !v)}
              >
                <img
                  src={fillLater ? `${C}checkbox-24-checked.svg` : `${C}checkbox.svg`}
                  width={24}
                  height={24}
                  alt=""
                  aria-hidden
                />
                Fill Details Later
              </button>
            ) : (
              <button type="button" className="co-add" onClick={() => co.continueFromTravellers(true)}>
                Fill Details Later
              </button>
            )}
          </>
        )}
      </div>

      <CtaBar
        co={co}
        label="Continue to Pay"
        onClick={() => co.continueFromTravellers(desktop && fillLater && nothingAdded)}
        error={
          co.showTravellerErrors && co.travellersPending > 0 && !(desktop && fillLater && nothingAdded)
            ? `Add details for ${co.travellersPending} more traveller${co.travellersPending === 1 ? "" : "s"}${nothingAdded ? ", or fill them later" : ""}`
            : undefined
        }
      />

      <CoTravellerModal
        key={form ? `${form.group.id}-${form.traveller?.id ?? "new"}` : "closed"}
        open={!!form}
        initial={
          form?.traveller ?? {
            ...EMPTY_TRAVELLER,
            gender: form?.group.gender ?? "",
            // Booking for yourself → the first form is you, and you're primary.
            ...(showSelf
              ? { isSelf: true, isPrimary: true }
              : { isPrimary: !otherPrimary && allocatedList.length === 0 }),
            transport: config?.transportOptions.length === 1 ? config.transportOptions[0] : "",
            flight: config?.flightOptions.length === 1 ? config.flightOptions[0] : "",
          }
        }
        booking={config}
        onSave={onSave}
        onClose={() => setForm(null)}
      />
    </>
  );
}
