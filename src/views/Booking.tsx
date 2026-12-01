import LoginSheet from "@/components/LoginSheet";
import { CheckoutTop, BreakupSheet } from "@/components/Checkout/parts";
import ServicesStep from "@/components/Checkout/ServicesStep";
import TravellersStep from "@/components/Checkout/TravellersStep";
import PaymentStep from "@/components/Checkout/PaymentStep";
import { useCheckout, type CheckoutStep } from "@/hooks/useCheckout";
import type { BookingDraft, CheckoutCatalog } from "@/repositories";
import "@/components/Checkout/Checkout.css";

export interface BookingViewProps {
  step: CheckoutStep;
  /** Built server-side from the product (+ batch) — see app/_lib/checkoutServer.ts. */
  catalog: CheckoutCatalog;
  /** The persisted booking for `?orderId=`, when there is one. */
  initialDraftData: BookingDraft | null;
}

/**
 * Checkout: Services → Traveller Details → Payment. Mobile-first; desktop
 * renders the very same components in a centred column.
 */
export function BookingView({ step, catalog, initialDraftData }: BookingViewProps) {
  const co = useCheckout({ step, catalog, draft: initialDraftData });

  return (
    <div className="co-backdrop">
      <div className="co-page">
        <CheckoutTop step={step} onBack={co.back} />
        <main className="co-body">
          {step === "services" && <ServicesStep co={co} />}
          {step === "travellers" && <TravellersStep co={co} />}
          {step === "payment" && <PaymentStep co={co} />}
        </main>
        <BreakupSheet co={co} />
        <LoginSheet isOpen={co.loginOpen} onClose={co.handleLoginClose} onSuccess={co.handleLoginSuccess} />
      </div>
    </div>
  );
}
