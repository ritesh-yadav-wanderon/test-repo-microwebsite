import { getCheckoutPageData } from "../../_lib/checkoutServer";
import BookingPageClient from "../BookingPageClient";

// Step 3 — Payment, for the draft in `?orderId=` (login required).
export const dynamic = "force-dynamic";

export default async function BookingPaymentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { draft, catalog } = await getCheckoutPageData(await searchParams);
  return <BookingPageClient step="payment" catalog={catalog} initialDraftData={draft} />;
}
