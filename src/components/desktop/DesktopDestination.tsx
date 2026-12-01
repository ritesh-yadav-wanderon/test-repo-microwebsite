import { useState } from "react";
import { useAppNav } from "@/hooks/useAppNav";
import type { Trip } from "@/types";
import DesktopNav from "./DesktopNav";
import DesktopListingStrip from "./DesktopListingStrip";
import DesktopBatchesSheet from "./DesktopBatchesSheet";
import DesktopWhyChooseUs from "./DesktopWhyChooseUs";
import DesktopQuery from "./DesktopQuery";
import EndMark from "@/components/ui/EndMark";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import DesktopPovCarousel, { type PovCard } from "./DesktopPovCarousel";
import PhotoStack from "@/components/PhotoStack";
import { tripHref } from "@/utils/tripUrl";
import "./DesktopDestination.css";

const BASE = "/figma/desktop-dest";

interface Props {
  /** Destination display name, e.g. "Europe". */
  destination: string;
  /** Starting price string, e.g. "₹98,990/-". */
  startingPrice: string;
  /** Travel "vibes"/tags shown in the info bar. */
  vibes: string[];
  /** Destination-filtered trips (already resolved by the page). */
  trips: Trip[];
  loading: boolean;
}

/** Phone-shot travel stories (Figma 5746:7097), rendered with the zoom-in-center
 *  POV carousel (same mechanic as "The Plot"). The centred card reveals a play
 *  button; the featured card also shows a caption. */
const STORIES: PovCard[] = [
  { img: "story-1.jpg" },
  { img: "story-4.jpg" },
  {
    img: "story-1.jpg",
    title: "Monaco F1 Weekend",
    sub: "Singapore Grand Prix Weekend & Curated Luxury Experiences",
  },
  { img: "story-3.jpg" },
  { img: "story-2.jpg" },
];

const FAQS: { q: string; a: string }[] = [
  {
    q: "How do I book a group trip?",
    a: "Pick a batch that suits you, tap Book Now and complete a secure payment. Our travel expert then reaches out to confirm your slot and share the pre-departure details.",
  },
  {
    q: "What is included in the trip cost?",
    a: "Stays, intercity transfers, listed sightseeing, a dedicated trip captain and most meals are included. Flights and personal expenses are shared upfront on every itinerary.",
  },
  {
    q: "Can I customise my itinerary?",
    a: "Yes. For destinations without a scheduled batch — or if you want a private departure — we build a custom itinerary around your dates, group size and budget.",
  },
  {
    q: "What is the cancellation policy?",
    a: "Cancellations are eligible for a partial-to-full refund based on how far you are from departure. The exact slab is listed on each trip's cancellation page.",
  },
];

/** Desktop (≥1024px) Destination landing page — Figma frame 5746:6533.
 *  Rendered by Destination instead of the mobile tree. */
export default function DesktopDestination({
  destination,
  startingPrice,
  vibes,
  trips,
  loading,
}: Props) {
  const [openFaq, setOpenFaq] = useState(0);
  const [batchesTrip, setBatchesTrip] = useState<Trip | null>(null);
  const [showFeatures, setShowFeatures] = useState(true);
  const nav = useAppNav();

  const stripTrips = trips.slice(0, 6);
  const seeAllHref = `/search?destination=${encodeURIComponent(destination)}`;

  return (
    <div className="ddpage">
      <DesktopNav alwaysShowSearch />

      {/* ── Hero (Figma 5746:6534) ── */}
      <section className="ddp-hero">
        <img loading="lazy"
          className="ddp-hero-img"
          src={`${BASE}/hero.jpg`}
          alt={`Group trips to ${destination}`}
        />
      </section>

      {/* ── Sticky info bar (Figma 5965:23863) ── */}
      <section className="ddp-infobar">
        <div className="ddp-infobar-inner">
          <div className="ddp-info-cols">
            <div className="ddp-info-col">
              <span className="ddp-info-label">Group trips:</span>
              <span className="ddp-info-value">{destination}</span>
            </div>
            <div className="ddp-info-col">
              <span className="ddp-info-label">Vibes:</span>
              <span className="ddp-info-vibes">{vibes.slice(0, 3).join(" | ")}</span>
            </div>
          </div>
          <div className="ddp-info-col">
            <span className="ddp-info-label">Starting Price:</span>
            <span className="ddp-info-value">
              {startingPrice} <span className="ddp-info-per">Per Person</span>
            </span>
          </div>
        </div>
      </section>

      {/* ── Breadcrumb under the hero info strip ── */}
      <Breadcrumbs
        className="ddp-crumbs"
        items={[{ label: destination.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) }]}
      />

      {/* ── Trip carousels — listing cards, as on the mobile page ── */}
      <DesktopListingStrip
        title="Best Summer Deals"
        trips={stripTrips}
        loading={loading}
        seeAllHref={seeAllHref}
        onSeeAllDates={setBatchesTrip}
        showFeatures={showFeatures}
        onShowFeaturesChange={setShowFeatures}
      />
      <DesktopListingStrip
        title="Upcoming Group trips"
        trips={stripTrips}
        loading={loading}
        seeAllHref={seeAllHref}
        onSeeAllDates={setBatchesTrip}
        showFeatures={showFeatures}
        onShowFeaturesChange={setShowFeatures}
      />

      <DesktopBatchesSheet
        isOpen={!!batchesTrip}
        onClose={() => setBatchesTrip(null)}
        tripTitle={batchesTrip?.title}
        slug={batchesTrip?.slug}
        nights={batchesTrip?.duration?.nights ?? 7}
        ctaLabel="View Trip"
        onSelectBatch={(batch, start, end) => {
          const trip = batchesTrip;
          setBatchesTrip(null);
          if (!trip) return;
          const fmt = (d: Date, withYear: boolean) =>
            d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });
          const price = Number(String(batch.price).replace(/,/g, "")).toLocaleString("en-IN");
          nav.push(tripHref(trip), {
            state: { from: "batches", selectedBatch: { dateRange: `${fmt(start, false)} - ${fmt(end, true)}`, price: `${price}/-` } },
          });
        }}
      />

      {/* ── Why Choose Us (shared with homepage) ── */}
      <DesktopWhyChooseUs />

      {/* ── Cultural and Local Voices (Figma 5746:7067) ── */}
      <section className="ddp-culture">
        <div className="ddp-sec-head">
          <h2 className="ddp-sec-title">Cultural and Local Voices</h2>
          <p className="ddp-sec-sub">
            Choose from hundreds of destinations – provided by trusted pros
          </p>
        </div>

        <div className="ddp-cult-collage">
          {/* Violin cutout with soft blurred shadow (Figma 6047:20231) */}
          <div className="ddp-cult-violin" aria-hidden>
            <img className="ddp-cult-violin-blur" src={`${BASE}/cult-violin.png`} alt="" loading="lazy" />
            <img className="ddp-cult-violin-img" src={`${BASE}/cult-violin.png`} alt="" loading="lazy" />
          </div>

          {/* Main polaroid — Paris (Figma 5746:7079) */}
          <figure className="ddp-cult-pol ddp-cult-pol--main">
            <img
              className="ddp-cult-pol-photo"
              src={`${BASE}/cult-photo-paris.png`}
              alt="Eiffel Tower over the Seine, Paris"
              loading="lazy"
            />
            <img loading="lazy" className="ddp-cult-pol-frame" src={`${BASE}/cult-frame.png`} alt="" aria-hidden />
            <figcaption className="ddp-cult-pol-caption">
              From Paris cafés to Roman backstreets, travellers arrive chasing
              the postcard and leave with the version no postcard shows.
            </figcaption>
            <img
              className="ddp-cult-stamp"
              src={`${BASE}/cult-stamp.png`}
              alt="WanderOn approved"
              loading="lazy"
            />
          </figure>

          {/* Side polaroid — Seville (Figma 5746:7080) */}
          <figure className="ddp-cult-pol ddp-cult-pol--side">
            <img
              className="ddp-cult-pol-photo"
              src={`${BASE}/cult-photo-flamenco.png`}
              alt="Flamenco dancers in Plaza de España, Seville"
              loading="lazy"
            />
            <img loading="lazy" className="ddp-cult-pol-frame" src={`${BASE}/cult-frame.png`} alt="" aria-hidden />
            <figcaption className="ddp-cult-pol-caption">
              For many, Europe is the first great trip: the continent that
              turns a traveller into a storyteller
            </figcaption>
          </figure>
        </div>

        <p className="ddp-cult-quote">
          Europe is a hundred worlds within walking distance a language, a
          coastline, a way of eating dinner, all changing by the hour. You
          don&rsquo;t tick it off. You wander it slowly, with a group that
          lingers over the long lunch instead of racing to the next stop.
        </p>

        {/* Interactive photo stack — shared with the mobile culture section */}
        <div className="ddp-cult-stack">
          <PhotoStack />
        </div>
      </section>

      {/* ── Stories of our travellers (Figma 5746:7091) ── */}
      <section className="ddp-stories">
        <div className="ddp-sec-head">
          <h2 className="ddp-sec-title">Stories of our travellers</h2>
          <p className="ddp-sec-sub">
            Straight from their phones. Shot mid-trip, not staged.
          </p>
        </div>
        <DesktopPovCarousel
          cards={STORIES}
          base={BASE}
          playIcon={`${BASE}/play-circle.svg`}
          initialCenter={2}
        />
      </section>

      {/* ── FAQs (Figma 5746:7111) ── */}
      <section className="ddp-faq">
        <div className="ddp-sec-head">
          <h2 className="ddp-sec-title">Frequently Asked Questions</h2>
          <p className="ddp-sec-sub">Your Questions, Answered!</p>
        </div>
        <div className="ddp-faq-list">
          {FAQS.map((f, i) => {
            const open = openFaq === i;
            return (
              <div key={f.q} className={`ddp-faq-row${open ? " ddp-faq-row--open" : ""}`}>
                <button
                  type="button"
                  className="ddp-faq-head"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? -1 : i)}
                >
                  <span className="ddp-faq-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="ddp-faq-q">{f.q}</span>
                  <span className="ddp-faq-toggle" aria-hidden>
                    {open ? "\u2212" : "+"}
                  </span>
                </button>
                {open && <p className="ddp-faq-a">{f.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Enquire CTA (Figma 5746:7149) ── */}
      <DesktopQuery
        title="Your next group is forming."
        sub="Tell us where. We'll find your people."
      />

      <EndMark variant="desktop" />
    </div>
  );
}
