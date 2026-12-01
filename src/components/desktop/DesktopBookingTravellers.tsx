import { useState } from "react";
import PillSwitch from "@/components/ui/PillSwitch";
import CoTravellerModal, {
  EMPTY_TRAVELLER,
  type BookingTravellerConfig,
  type TravellerDetails,
} from "@/components/CoTravellerModal/CoTravellerModal";
import { useCoTravellers, travellerFullName } from "@/hooks/useCoTravellers";
import { useBookingTravellers, type BookingTraveller } from "@/hooks/useBookingTravellers";
import { useAuth } from "@/context/AuthContext";
import "./DesktopBookingTravellers.css";

const BT = "/figma/booking-travellers/";

/** A bookable service travellers are allocated against (room type, flight…). */
export interface BookingService {
  id: string;
  label: string;
  /** Chip colour from the design (Figma 11988:35280 / 35289 / 35298). */
  tone: "peach" | "lavender" | "aqua";
  /** How many travellers this service holds. */
  slots: number;
}

/**
 * Co-Travellers tab of the desktop booking detail (Figma 9070:23382 empty,
 * 11029:76904 with a traveller added). Travellers are allocated per service and
 * added / viewed through the Traveller Details overlay (Figma 11988:35736).
 */
export default function DesktopBookingTravellers({
  bookingRef,
  services,
  transportOptions,
  flightOptions,
  passportMinDate,
  passportMinLabel,
  passportRequired,
}: {
  bookingRef: string;
  services: BookingService[];
  transportOptions: string[];
  flightOptions: string[];
  passportMinDate: string;
  passportMinLabel: string;
  passportRequired: boolean;
}) {
  const { user } = useAuth();
  const { travellers: saved, saveBookingTraveller } = useCoTravellers();
  const { bookedForSelf, byService, setBookedForSelf, save, remove } = useBookingTravellers(bookingRef);

  /** Open form: which service, and the traveller being viewed (or a new one). */
  const [form, setForm] = useState<{ serviceId: string; traveller?: BookingTraveller } | null>(null);

  // "Have you booked for yourself?" → offer the account holder in the picker.
  const [selfFirst, ...selfRest] = (user?.name ?? "").split(" ");
  const selfOption =
    bookedForSelf && user
      ? [
          {
            ...EMPTY_TRAVELLER,
            id: "self",
            firstName: selfFirst ?? "",
            lastName: selfRest.join(" "),
            countryCode: user.countryCode ?? "+91",
            whatsapp: user.phone ?? "",
          },
        ]
      : [];

  const allAllocated = Object.values(byService).flat();
  const travellerNumber = (t?: BookingTraveller) =>
    t ? allAllocated.findIndex((x) => x.id === t.id) + 1 : allAllocated.length + 1;

  const config: BookingTravellerConfig | undefined = form
    ? {
        title: `Traveller ${travellerNumber(form.traveller)}: Personal Details`,
        // Empty co-traveller collection → no saved-traveller picker.
        saved: saved.length === 0 ? [] : [...selfOption, ...saved.filter((s) => !selfOption.some((o) => o.whatsapp && o.whatsapp === s.whatsapp))],
        transportOptions,
        flightOptions,
        passportMinDate,
        passportMinLabel,
        passportRequired,
      }
    : undefined;

  const onSave = (d: TravellerDetails, sourceId?: string) => {
    if (!form) return;
    // Collection rule: unedited pick → no write; any edit or a new
    // traveller → a new co-traveller (booking-only fields never copied).
    const source = sourceId ? config?.saved.find((x) => x.id === sourceId) : undefined;
    const savedId = saveBookingTraveller(d, source);
    save(form.serviceId, { ...d, id: form.traveller?.id, savedId });
    setForm(null);
  };

  return (
    <div className="dbt">
      <div className="dbt-self">
        <p className="dbt-self-q">Have you booked for yourself?</p>
        <PillSwitch on={bookedForSelf} label="Have you booked for yourself?" onChange={() => setBookedForSelf(!bookedForSelf)} />
      </div>

      <p className="dbt-tip">
        <img src={`${BT}icon-info.svg`} width={16} height={16} alt="" aria-hidden />
        Fill traveller details against the appropriate services.
      </p>

      {services.map((svc) => {
        const list = byService[svc.id] ?? [];
        const pending = Math.max(0, svc.slots - list.length);
        return (
          <section className="dbt-card" key={svc.id} aria-label={svc.label}>
            <div className="dbt-card-head">
              <span className={`dbt-chip dbt-chip--${svc.tone}`}>{svc.label}</span>
              <span className="dbt-status">{pending === 0 ? `${svc.slots} Completed` : `${pending} Pending`}</span>
            </div>

            {list.map((t) => (
              <div className="dbt-row" key={t.id}>
                <button
                  type="button"
                  className="dbt-traveller"
                  aria-label={`View ${travellerFullName(t)}'s details`}
                  onClick={() => setForm({ serviceId: svc.id, traveller: t })}
                >
                  <span className="dbt-traveller-name">
                    {travellerFullName(t)}
                    {t.isPrimary && <span className="dbt-primary">Primary</span>}
                  </span>
                  <img src={`${BT}icon-view.svg`} width={24} height={24} alt="" aria-hidden />
                </button>
                <button
                  type="button"
                  className="dbt-delete"
                  aria-label={`Remove ${travellerFullName(t)}`}
                  onClick={() => remove(svc.id, t.id)}
                >
                  <img src={`${BT}icon-delete.svg`} width={20} height={20} alt="" aria-hidden />
                </button>
              </div>
            ))}

            {pending > 0 && (
              <button type="button" className="dbt-add" onClick={() => setForm({ serviceId: svc.id })}>
                <img src={`${BT}icon-plus.svg`} width={20} height={20} alt="" aria-hidden />
                Add Traveller
              </button>
            )}
          </section>
        );
      })}

      <CoTravellerModal
        key={form ? `${form.serviceId}-${form.traveller?.id ?? "new"}` : "closed"}
        open={!!form}
        initial={
          form?.traveller ?? {
            ...EMPTY_TRAVELLER,
            // New travellers start on the booking's default services.
            transport: transportOptions[0] ?? "",
            flight: flightOptions[0] ?? "",
          }
        }
        booking={config}
        onSave={onSave}
        onClose={() => setForm(null)}
      />
    </div>
  );
}
