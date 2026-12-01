import { useState } from "react";
import LoginSheet from "@/components/LoginSheet";
import { CheckoutTop, BreakupSheet, CheckoutLayoutProvider } from "@/components/Checkout/parts";
import ServicesStep from "@/components/Checkout/ServicesStep";
import TravellersStep from "@/components/Checkout/TravellersStep";
import PaymentStep from "@/components/Checkout/PaymentStep";
import { useCheckout, type CheckoutStep } from "@/hooks/useCheckout";
import { useIsDesktop } from "@/hooks/useIsDesktop";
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
 * (Figma 11630:13463 / 11029:73692 / 11029:73967) renders the very same step
 * components in a left column, with the bill summary and CTA in a sticky
 * right-hand column (see CtaBar / DesktopAside).
 */
export function BookingView({ step, catalog, initialDraftData }: BookingViewProps) {
  const co = useCheckout({ step, catalog, draft: initialDraftData });
  const desktop = useIsDesktop();
  const [aside, setAside] = useState<HTMLElement | null>(null);

  if (desktop) {
    return (
      <CheckoutLayoutProvider value={{ desktop, aside }}>
        <div className="co-dpage">
          <CheckoutTop step={step} onBack={co.back} />
          <div className={`co-dgrid co-dgrid--${step}`}>
            <main className="co-body">
              {step === "services" && <ServicesStep co={co} />}
              {step === "travellers" && <TravellersStep co={co} />}
              {step === "payment" && <PaymentStep co={co} />}
            </main>
            <aside className="co-daside" ref={setAside} aria-label="Bill summary" />
          </div>
          <footer className="co-dfoot">
            <p>&copy; WANDERON EXPERIENCES PVT LTD, All rights reserved.</p>
          </footer>
          <LoginSheet isOpen={co.loginOpen} onClose={co.handleLoginClose} onSuccess={co.handleLoginSuccess} />
        </div>
      </CheckoutLayoutProvider>
    );
  }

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
