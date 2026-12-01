import { getProductListServer } from "../../_lib/productListServer";
import { getIsPrivateMode } from "../../_lib/tripMode";
import DestinationPageClient from "./DestinationPageClient";

// Live per-destination trip data — must not be statically prerendered.
export const dynamic = "force-dynamic";

export default async function DestinationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // The trip strips follow the trip mode: Group mode lists only group (fixed
  // departure) trips — so the first catalogue, Best Summer Deals included, is
  // always group trips — and private mode only private ones (the home page
  // only links destinations that have some). The destination's private trips
  // also feed the "Customise Your Trips" strip.
  const isPrivate = await getIsPrivateMode();
  const [main, custom] = await Promise.all([
    getProductListServer({ destination: slug, tripType: isPrivate ? "private" : "group" }),
    isPrivate ? null : getProductListServer({ destination: slug, tripType: "private" }),
  ]);

  return <DestinationPageClient slug={slug} destTrips={main.items} customTrips={custom?.items ?? main.items} />;
}
