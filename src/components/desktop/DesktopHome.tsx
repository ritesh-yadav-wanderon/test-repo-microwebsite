import { useState } from "react";
import type { ApiSource, TripGroup } from "@/types";
import DesktopNav from "./DesktopNav";
import DesktopHero from "./DesktopHero";
import DesktopCategoryTabs from "./DesktopCategoryTabs";
import DesktopDestinations from "./DesktopDestinations";
import DesktopTrips from "./DesktopTrips";
import DesktopWhyChooseUs from "./DesktopWhyChooseUs";
import DesktopPlot from "./DesktopPlot";
import DesktopWhyTravellers from "./DesktopWhyTravellers";
import DesktopOriginals from "./DesktopOriginals";
import DesktopQuery from "./DesktopQuery";
import EndMark from "@/components/ui/EndMark";
import DesktopFooter from "./DesktopFooter";
import { useTripMode } from "@/context/TripModeContext";
import "./DesktopHome.css";

interface Props {
  trips: TripGroup[];
  loading: boolean;
  source: ApiSource | null;
  /** Private-trip mode: only these destinations are shown (null = all). */
  onlyDestinations?: string[] | null;
}

/** Desktop (≥1024px) homepage — Figma frame 3394:11762. Rendered by Home
 *  instead of the mobile tree; the mobile layout is untouched. */
export default function DesktopHome({ trips, loading, onlyDestinations }: Props) {
  const [category, setCategory] = useState(1);
  // Private-trip mode: no category tabs, trips section is "Top picked choices".
  const { isPrivate } = useTripMode();

  return (
    <div className="dhome">
      <DesktopNav />
      <DesktopHero />
      {!isPrivate && <DesktopCategoryTabs active={category} onChange={setCategory} />}
      <DesktopDestinations only={onlyDestinations} />
      <DesktopTrips trips={trips} loading={loading} title={isPrivate ? "Top picked choices" : undefined} />
      <DesktopWhyChooseUs />
      <DesktopOriginals />
      <DesktopPlot />
      <DesktopWhyTravellers />
      <DesktopQuery />
      <EndMark variant="desktop" />
      <DesktopFooter />
    </div>
  );
}
