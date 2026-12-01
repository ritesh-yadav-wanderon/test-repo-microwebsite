"use client";

import { BookingView } from "../../src/views/Booking";
import type { BookingDraft, CheckoutCatalog } from "../../src/repositories";
import type { CheckoutStep } from "../../src/hooks/useCheckout";
import NextSearchParamsProvider from "../NextSearchParamsProvider";

export default function BookingPageClient({
  step,
  catalog,
  initialDraftData,
}: {
  step: CheckoutStep;
  catalog: CheckoutCatalog;
  initialDraftData: BookingDraft | null;
}) {
  return (
    <NextSearchParamsProvider>
      <BookingView step={step} catalog={catalog} initialDraftData={initialDraftData} />
    </NextSearchParamsProvider>
  );
}
