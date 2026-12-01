import { getCheckoutPageData } from "../../_lib/checkoutServer";
import BookingPageClient from "../BookingPageClient";

// Step 2 — Traveller Details, for the draft in `?orderId=` (login required).
export const dynamic = "force-dynamic";

export default async function BookingTravellersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { draft, catalog } = await getCheckoutPageData(await searchParams);
  return <BookingPageClient step="travellers" catalog={catalog} initialDraftData={draft} />;
}
