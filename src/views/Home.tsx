import { useMemo, useState } from "react";
import type { ApiSource, TripGroup } from "@/types";
import HeroSection from "@/components/HeroSection";
import DestinationStrip from "@/components/DestinationStrip";
import UpcomingTrips from "@/components/UpcomingTrips";
import OriginalsSection from "@/components/OriginalsSection";
import TribeStories from "@/components/TribeStories";
import PlotBanner from "@/components/PlotBanner";
import WhyWanderon from "@/components/WhyWanderon";
import QueryBanner from "@/components/QueryBanner";
import EndMark from "@/components/ui/EndMark";
import Footer from "@/components/Footer";
import BottomNav from "@/components/BottomNav";
import { useProductList } from "@/hooks/useProductList";
import DesktopHome from "@/components/desktop/DesktopHome";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useTripMode } from "@/context/TripModeContext";
import "./Home.css";

export interface HomeViewProps {
  trips: TripGroup[];
  loading: boolean;
  source: ApiSource | null;
  isDesktop: boolean;
  /** Destinations with at least one private trip; in private-trip mode only
   *  these are shown. null/undefined = show all. */
  privateDestinations?: string[] | null;
}

/** Pure presentational shell — no data-fetching, no react-router/next
 *  imports — shared as-is between the Vite app (via the default export
 *  below) and Next.js (web-next/app/page.tsx + HomePageClient.tsx), which
 *  fetches `trips` server-side instead of via useProductList. */
export function HomeView({ trips, loading, source, isDesktop, privateDestinations }: HomeViewProps) {
  const [activeCategory, setActiveCategory] = useState(0);
  // Private-trip mode: no category tabs, trips section is "Top picked choices".
  const { isPrivate } = useTripMode();
  const onlyDestinations = isPrivate ? privateDestinations ?? null : null;

  if (isDesktop) {
    return <DesktopHome trips={trips} loading={loading} source={source} onlyDestinations={onlyDestinations} />;
  }

  return (
    <>
      <HeroSection
        onSearchClick={() => window.dispatchEvent(new CustomEvent("wanderon:open-search"))}
      />
      <DestinationStrip activeCategory={activeCategory} onCategoryChange={setActiveCategory} hideCategories={isPrivate} onlyDestinations={onlyDestinations} />
      <UpcomingTrips
        trips={trips}
        loading={loading}
        source={source}
        activeCategory={isPrivate ? 0 : activeCategory}
        title={isPrivate ? "Top picked choices" : undefined}
      />
      <OriginalsSection />
      <TribeStories />
      <PlotBanner />
      <WhyWanderon />
      <QueryBanner />
      <EndMark variant="mobile" />
      <Footer />
      <BottomNav />
    </>
  );
}

// ── Vite / React Router wrapper — unchanged route, unchanged behavior ──────
export default function Home() {
  const isDesktop = useIsDesktop();

  // Homepage's "Upcoming Group trips" grid — one page (6 items) from the same
  // product-list service the listing/destination pages use. Wrapped as a
  // single TripGroup since UpcomingTrips flattens groups immediately anyway.
  const { items, loading } = useProductList({});
  const trips: TripGroup[] = useMemo(
    () => (items.length ? [{ title: "Upcoming", year: "", month: "", tripsArray: items }] : []),
    [items]
  );
  const source: ApiSource | null = loading ? null : items.length ? "live" : "sample";

  return <HomeView trips={trips} loading={loading} source={source} isDesktop={isDesktop} />;
}
