import { getCheckoutPageData } from "../_lib/checkoutServer";
import BookingPageClient from "./BookingPageClient";

// Step 1 — Services. Reads `?slug=&batch=` (from the trip page) or
// `?orderId=` (a reload / coming back from a later step).
export const dynamic = "force-dynamic";

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { draft, catalog } = await getCheckoutPageData(await searchParams);
  return <BookingPageClient step="services" catalog={catalog} initialDraftData={draft} />;
}
