// Server-only data for the three checkout routes (/booking,
// /booking/personal-details, /booking/payment): the persisted draft (by
// `?orderId=`) and the trip's checkout catalog (by `?slug=` or the slug the
// draft was started with). Calls Mongo directly — the `mongodb` driver must
// never reach the client bundle, hence app/_lib.

import "server-only";

import { getProductsCollection } from "../../api/_lib/mongo";
import { findProduct, redactProduct } from "../../api/_lib/products";
import { deriveTripEnds } from "../../src/repositories/productDetailMapper";
import { buildCheckoutCatalog, type CatalogFallback, type CheckoutCatalog } from "../../src/repositories/checkoutCatalog";
import type { BookingDraft } from "../../src/repositories";
import { getBookingDraftServer } from "./bookingDraftServer";

type SearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Never throws: a DB outage degrades to the param-only fallback catalog. */
export async function getCheckoutCatalogServer(
  slug: string,
  batchDate: string,
  fallback: CatalogFallback
): Promise<CheckoutCatalog> {
  if (!slug) return buildCheckoutCatalog(null, batchDate, fallback);
  try {
    const collection = await getProductsCollection();
    const doc = await findProduct(collection, { id: null, slug });
    if (!doc) return buildCheckoutCatalog(null, batchDate, fallback);
    const clean = redactProduct(doc);
    return buildCheckoutCatalog(clean, batchDate, fallback, deriveTripEnds(clean));
  } catch (err) {
    console.error("[checkoutServer] catalog unavailable:", err);
    return buildCheckoutCatalog(null, batchDate, fallback);
  }
}

export interface CheckoutPageData {
  draft: BookingDraft | null;
  catalog: CheckoutCatalog;
}

/** Draft first (it remembers the slug/batch), then the catalog it needs. */
export async function getCheckoutPageData(sp: SearchParams): Promise<CheckoutPageData> {
  const orderId = one(sp.orderId);
  const draft = orderId ? await getBookingDraftServer(orderId) : null;
  const slug = one(sp.slug) || draft?.slug || "";
  const batchDate = one(sp.batch) || draft?.batchDate || "";
  const catalog = await getCheckoutCatalogServer(slug, batchDate, {
    title: one(sp.tripTitle) || draft?.tripTitle,
    dateRange: one(sp.dateRange) || draft?.dateRange,
    durationLabel: one(sp.duration) || draft?.durationLabel,
    perPerson: one(sp.perPerson) || draft?.perPerson,
  });
  return { draft, catalog };
}
