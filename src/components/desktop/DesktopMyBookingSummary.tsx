import type { FlightBooking, VisaBooking } from "@/repositories";

const D = "/figma/desktop-booking-detail/";
const CAL = "/figma/payments/icon-calendar.svg";
/* Same Prague photo in every booking-detail frame. */
export const BOOKING_THUMB = "/figma/my-booking/trip-thumb.png";

export interface TripSummaryData {
  tripTitle: string;
  pickUp: string;
  drop: string;
  pickUpDate: string;
  dropDate: string;
  durationLabel: string;
  cities: string[];
}

export type BookingSummaryProps =
  | { kind: "trip"; trip: TripSummaryData }
  | { kind: "visa"; visa: VisaBooking }
  | { kind: "flight"; flight: FlightBooking };

/** Kind-specific booking summary — trip (6219:25591), visa (10105:44431),
 *  flight (10110:46428). */
export default function BookingSummary(props: BookingSummaryProps) {
  if (props.kind === "trip") {
    const t = props.trip;
    return (
      <>
        <div className="dmb-sum">
          <div className="dmb-sum-thumb dmb-sum-thumb--square">
            <img src={BOOKING_THUMB} alt="" loading="lazy" />
          </div>
          <div className="dmb-sum-info">
            <p className="dmb-sum-title">{t.tripTitle}</p>
            <div className="dmb-sum-dur">
              <span className="dmb-sum-label">
                <img src={CAL} width={16} height={16} alt="" aria-hidden />
                Trip Duration:
              </span>
              <span className="dmb-sum-split">
                <span>
                  {t.pickUpDate} - {t.dropDate}
                </span>
                <span>{t.durationLabel}</span>
              </span>
            </div>
            <div className="dmb-sum-split">
              <div className="dmb-sum-pd">
                <span className="dmb-sum-label">
                  <img src={`${D}icon-location.svg`} width={10} height={12} alt="" aria-hidden />
                  Pick Up
                </span>
                <span className="dmb-sum-value">{t.pickUp}</span>
              </div>
              <div className="dmb-sum-pd dmb-sum-pd--end">
                <span className="dmb-sum-label">
                  <img src={`${D}icon-location.svg`} width={10} height={12} alt="" aria-hidden />
                  Drop
                </span>
                <span className="dmb-sum-value">{t.drop}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="dmb-cities">
          {t.cities.map((c, i) => (
            <span className="dmb-city" key={c}>
              {i > 0 && <img src={`${D}dot.svg`} width={3} height={3} alt="" aria-hidden />}
              {c}
            </span>
          ))}
        </div>
      </>
    );
  }

  if (props.kind === "visa") {
    const v = props.visa;
    return (
      <div className="dmb-sum">
        <div className="dmb-sum-thumb">
          <img src={BOOKING_THUMB} alt="" loading="lazy" />
        </div>
        <div className="dmb-sum-info">
          <p className="dmb-sum-title dmb-sum-title--lg">{v.visaTitle}</p>
          <div className="dmb-sum-dur">
            <span className="dmb-sum-label">
              <img src={CAL} width={16} height={16} alt="" aria-hidden />
              Visa Duration:
            </span>
            <span className="dmb-sum-split">
              <span>{v.dateRange}</span>
              <span>{v.visaDuration}</span>
            </span>
          </div>
        </div>
      </div>
    );
  }

  const f = props.flight;
  return (
    <div className="dmb-sum">
      <div className="dmb-sum-thumb">
        <img src={BOOKING_THUMB} alt="" loading="lazy" />
      </div>
      <div className="dmb-sum-info">
        <div className="dmb-fl-head">
          <div className="dmb-fl-route">
            <img src={`${D}icon-travel.svg`} width={16} height={16} alt="" aria-hidden />
            <span className="dmb-fl-title">{f.routeTitle}</span>
            <img src={`${D}dot-4.svg`} width={4} height={4} alt="" aria-hidden />
            <span className="dmb-fl-meta">Booking ID: {f.ref}</span>
          </div>
          <span className="dmb-fl-meta">Travellers: {f.travelers}</span>
        </div>
        <div className="dmb-fl-body">
          <div className="dmb-fl-codes">
            <span className="dmb-fl-code">{f.fromCode}</span>
            <span className="dmb-fl-plane">
              <img src={`${D}icon-takeoff.svg`} width={24} height={24} alt="" aria-hidden />
            </span>
            <span className="dmb-fl-line">
              <img src={`${D}route-line.svg`} alt="" aria-hidden />
              <span className="dmb-fl-date-pill">{f.departDate}</span>
            </span>
            <span className="dmb-fl-plane">
              <img src={`${D}icon-land.svg`} width={24} height={24} alt="" aria-hidden />
            </span>
            <span className="dmb-fl-code">{f.toCode}</span>
          </div>
          <div className="dmb-fl-ends">
            <div className="dmb-fl-end">
              <span>{f.departDate}</span>
              <span>{f.fromAirport}</span>
            </div>
            <div className="dmb-fl-end dmb-fl-end--right">
              <span>{f.arriveDate}</span>
              <span>{f.toAirport}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
