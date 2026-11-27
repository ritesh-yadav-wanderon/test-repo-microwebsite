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
  // Private-trip mode lists only that destination's private trips (the home
  // page only links destinations that have some).
  const isPrivate = await getIsPrivateMode();
  const { items } = await getProductListServer({ destination: slug, tripType: isPrivate ? "private" : undefined });

  return <DestinationPageClient slug={slug} destTrips={items} />;
}
