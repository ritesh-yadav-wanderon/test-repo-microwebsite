import { memo } from "react";
import { useAppNav } from "@/hooks/useAppNav";
import type { Trip } from "@/types";
import { IMAGE_WIDTHS, sizedImageUrl } from "@/repositories";
import { tripHref } from "@/utils/tripUrl";
import { isPrivateTrip, PRIVATE_DATES_LABEL } from "@/utils/tripType";

const T = "/figma/trips";

function fmtDate(raw: string): string {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export interface DesktopTripCardProps {
  trip: Trip;
  onMoreDates: (trip: Trip) => void;
}

/** Trip card used by the desktop carousels (Figma 3394:11786). */
const DesktopTripCard = memo(function DesktopTripCard({ trip, onMoreDates }: DesktopTripCardProps) {
  const nav = useAppNav();
  const batches = trip.batches ?? [];
  const shown = batches.slice(0, 2).map(fmtDate).join(", ");
  const extra = Math.max(batches.length - 2, 0);

  const priceNum = trip.startingPrice
    ? Number(String(trip.startingPrice).replace(/[₹,\s/-]/g, ""))
    : 0;
  const price = priceNum ? priceNum.toLocaleString("en-IN") : String(trip.startingPrice ?? "");

  return (
    <article className="dtrips__card" onClick={() => nav.push(tripHref(trip))}>
      <div className="dtrips__img">
        <img
          src={trip.image ? sizedImageUrl(trip.image, IMAGE_WIDTHS.carousel) : `${T}/trip-1.jpg`}
          alt={trip.title}
          loading="lazy"
        />
      </div>
      <h3 className="dtrips__card-title">{trip.title}</h3>
      {trip.duration && (
        <p className="dtrips__duration">
          <img loading="lazy" src={`${T}/icon-calendar-clock.svg`} alt="" />
          {trip.duration.nights}N/{trip.duration.days}D
        </p>
      )}
      {isPrivateTrip(trip) ? (
        <p className="dtrips__duration">
          <img loading="lazy" src="/figma/compare/v2/icon-calendar.svg" alt="" />
          {PRIVATE_DATES_LABEL}
        </p>
      ) : shown && (
        <p className="dtrips__dates">
          <span className="dtrips__dates-list">
            {shown}
            {extra > 0 && "..."}
          </span>
          {extra > 0 && (
            <button
              className="dtrips__dates-more"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMoreDates(trip);
              }}
            >
              +{extra} More
            </button>
          )}
        </p>
      )}
      <div className="dtrips__price-row">
        <span className="dtrips__price-now">₹{price}/-</span>
      </div>
      <p className="dtrips__price-sub">Onwards per person</p>
    </article>
  );
});

export default DesktopTripCard;
