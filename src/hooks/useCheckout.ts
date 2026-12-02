import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAppNav } from "@/hooks/useAppNav";
import { useAppSearchParams } from "@/hooks/useAppSearchParams";
import { useBookingTravellers, type BookingTraveller } from "@/hooks/useBookingTravellers";
import { travellerFullName } from "@/hooks/useCoTravellers";
import { useLinkedVouchers } from "@/hooks/useLinkedVouchers";
import {
  WALLET_BALANCE,
  allocationGroups,
  createBookingDraft,
  newOrderId,
  pricing as computePricing,
  selectionErrors,
  startTripPayment,
  toSelection,
  updateBookingDraft,
  type BookingDraft,
  type CheckoutCatalog,
  type CheckoutSelection,
} from "@/repositories";
import { isValidEmail, isValidPhone, normalizeEmail, normalizePhone } from "@/utils/contact";

export const formatINR = (n: number) => Math.round(n).toLocaleString("en-IN");

export type CheckoutStep = "services" | "travellers" | "payment";

const STEP_PATH: Record<CheckoutStep, string> = {
  services: "/booking",
  travellers: "/booking/personal-details",
  payment: "/booking/payment",
};

export type PayOption = "full" | "book";

/**
 * State + pricing for the 3-step checkout (Services → Traveller Details →
 * Payment). The Services step is open to everyone; continuing needs a login.
 * The selection, the travellers allocated per service and the billing details
 * are saved on the booking draft (keyed by `?orderId=`), so each step — and a
 * reload of any of them — rebuilds from the server.
 */
export function useCheckout({
  step,
  catalog,
  draft,
}: {
  step: CheckoutStep;
  catalog: CheckoutCatalog;
  draft: BookingDraft | null;
}) {
  const nav = useAppNav();
  const sp = useAppSearchParams();
  const { isLoggedIn, authReady, user } = useAuth();
  const [orderId] = useState(() => draft?.orderId || sp.get("orderId") || newOrderId());
  const trip = catalog.trip;

  // ── Step 1: services ──
  const [selection, setSelection] = useState<CheckoutSelection>(() => {
    if (draft?.selection) return toSelection(draft.selection);
    const pax = Number(sp.get("travelers")) || 1;
    return toSelection({ travellers: pax });
  });
  const patch = (p: Partial<CheckoutSelection>) => setSelection((s) => ({ ...s, ...p }));
  const setCount = (kind: "transport" | "rooms" | "flights", id: string, n: number) =>
    setSelection((s) => ({ ...s, [kind]: { ...s[kind], [id]: Math.max(0, n) } }));
  const [showErrors, setShowErrors] = useState(false);
  const errors = selectionErrors(catalog, selection);

  // ── Step 2: travellers ──
  const allocation = useBookingTravellers(orderId);
  const groups = useMemo(() => allocationGroups(catalog, selection), [catalog, selection]);
  const travellersAdded = groups.reduce(
    (n, g) => n + Math.min(g.slots, allocation.byService[g.id]?.length ?? 0),
    0
  );
  const allTravellers: BookingTraveller[] = groups.flatMap((g) => allocation.byService[g.id] ?? []);
  const primary = allTravellers.find((t) => t.isPrimary);

  // ── Step 3: payment ──
  // null = untouched → falls back to the primary traveller / account holder.
  const [nameInput, setBillingName] = useState<string | null>(draft?.billing?.name ?? null);
  const [emailInput, setEmail] = useState<string | null>(draft?.email ?? null);
  const [phoneInput, setPhone] = useState<string | null>(draft?.phone ?? null);
  const [gstState, setGstState] = useState(draft?.billing?.gstState ?? "");
  const [agreed, setAgreed] = useState(false);
  const [couponCode, setCouponCode] = useState<string | null>(draft?.appliedVoucher?.code ?? null);
  const [ebCode, setEbCode] = useState<string | null>(null);
  const [useWallet, setUseWallet] = useState(false);
  const [payOption, setPayOption] = useState<PayOption>("full");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Offers come from the vouchers linked to the account.
  const vouchers = useLinkedVouchers();
  const coupon = vouchers.coupon.find((c) => c.code === couponCode) ?? null;
  const ebPass = vouchers.eb.find((c) => c.code === ebCode) ?? null;
  const price = useMemo(
    () =>
      computePricing(catalog, selection, {
        coupon: coupon?.amount ?? 0,
        ebPass: ebPass?.amount ?? 0,
        wallet: useWallet ? WALLET_BALANCE : 0,
      }),
    [catalog, selection, coupon, ebPass, useWallet]
  );

  // Billing defaults: the primary traveller, else the first one added, else
  // the account holder.
  const billingSrc = primary ?? allTravellers[0];
  const billingName = nameInput ?? (billingSrc ? travellerFullName(billingSrc) : user?.name ?? "");
  const email = emailInput ?? billingSrc?.email ?? "";
  const phone = phoneInput ?? (billingSrc?.whatsapp || user?.phone || "");

  // ── Shared ──
  const [loginRequested, setLoginOpen] = useState(false);
  // Steps 2 and 3 are behind the login: a logged-out visit opens it.
  const loginOpen = loginRequested || (step !== "services" && authReady && !isLoggedIn);
  const loginOkRef = useRef(false);
  const [breakupOpen, setBreakupOpen] = useState(false);

  const tripFields = {
    slug: trip.slug,
    batchDate: trip.batchDate,
    tripTitle: trip.title,
    tripName: trip.tripName,
    dateRange: trip.dateRange,
    durationLabel: trip.durationLabel,
    pickUp: trip.pickUp,
    drop: trip.drop,
    cities: trip.cities,
  };

  // Persist the draft as soon as this order exists (idempotent server-side).
  const createdRef = useRef(false);
  useEffect(() => {
    if (step !== "services" || createdRef.current) return;
    createdRef.current = true;
    createBookingDraft(orderId, { ...tripFields, travelers: selection.travellers });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (to: CheckoutStep) => nav.push(`${STEP_PATH[to]}?orderId=${encodeURIComponent(orderId)}`);

  /** Save the services selection, then on to Traveller Details. */
  const saveSelection = () =>
    updateBookingDraft(orderId, {
      ...tripFields,
      selection: selection as unknown as Record<string, unknown>,
      travelers: selection.travellers,
      flexibleCancel: selection.flexibleCancel,
    });

  const continueFromServices = async () => {
    setShowErrors(true);
    if (Object.keys(errors).length) return;
    if (!isLoggedIn) {
      setLoginOpen(true);
      return;
    }
    await saveSelection();
    go("travellers");
  };

  const handleLoginSuccess = async () => {
    loginOkRef.current = true;
    setLoginOpen(false);
    if (step === "services") {
      await saveSelection();
      go("travellers");
    }
  };

  const handleLoginClose = () => {
    setLoginOpen(false);
    if (loginOkRef.current) {
      loginOkRef.current = false;
      return;
    }
    // Dismissing the login on a gated step returns to Services.
    if (step !== "services" && !isLoggedIn) nav.replace(`${STEP_PATH.services}?orderId=${encodeURIComponent(orderId)}`);
  };

  const allocationsPayload = () =>
    Object.fromEntries(groups.map((g) => [g.id, allocation.byService[g.id] ?? []])) as Record<string, unknown>;

  const travellersPending = groups.reduce(
    (n, g) => n + Math.max(0, g.slots - (allocation.byService[g.id]?.length ?? 0)),
    0
  );

  const continueFromTravellers = async (later = false) => {
    if (!later && travellersPending > 0) {
      setShowErrors(true);
      return;
    }
    await updateBookingDraft(orderId, { allocations: allocationsPayload() });
    go("payment");
  };

  const back = () => {
    if (step === "payment") go("travellers");
    else if (step === "travellers") go("services");
    else nav.back();
  };

  const billingErrors = {
    name: billingName.trim() ? "" : "Enter the billing name",
    email: isValidEmail(normalizeEmail(email)) ? "" : "Enter a valid email",
    phone: isValidPhone(normalizePhone(phone)) ? "" : "Enter a valid WhatsApp number",
    gstState: gstState ? "" : "Select your GST state",
  };
  const billingValid = !Object.values(billingErrors).some(Boolean);
  const payAmount = payOption === "full" ? price.toPay : price.advance || price.toPay;

  const pay = async () => {
    setSubmitted(true);
    if (!billingValid || !agreed || paying || payAmount <= 0) return;
    setPayError(null);
    const contact = normalizePhone(phone);
    const mail = normalizeEmail(email);
    await updateBookingDraft(orderId, {
      phone: contact,
      email: mail,
      billing: { name: billingName.trim(), gstState },
      appliedVoucher: coupon ? { code: coupon.code, amount: coupon.amount } : null,
      allocations: allocationsPayload(),
    });
    startTripPayment({
      orderId,
      amount: payAmount,
      description: trip.title,
      prefill: { name: billingName.trim(), email: mail, contact },
      setLoading: setPaying,
      onSuccess: () => onPaid(),
      onError: (err) => setPayError(err.message),
    });
  };

  const onPaid = () => {
    const now = new Date();
    const [pickUpDate, dropDate] = trip.dateRange.split(" - ").map((s) => s.trim());
    const paidAt =
      now.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) +
      ", " +
      now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
    const amountPaid = formatINR(payAmount);
    const dueBalance = formatINR(Math.max(0, price.toPay - payAmount));
    const travellerName = billingName.trim() || "Traveller";
    const fields = {
      ...tripFields,
      travelers: selection.travellers,
      travellerName,
      amountPaid,
      dueBalance,
      paymentMethod: "UPI",
      paidAt,
      pickUpDate: pickUpDate || trip.dateRange,
      dropDate: dropDate || "",
    };
    // Fire-and-forget: the money is already captured; the confirmation page
    // falls back to fetching this record by ref.
    updateBookingDraft(orderId, { ...fields, status: "paid", phone: normalizePhone(phone), email: normalizeEmail(email) });
    nav.push(`/bookings/${orderId}/success`, { state: { ref: orderId, ...fields, startDate: trip.dateRange } });
  };

  return {
    step,
    orderId,
    catalog,
    trip,
    // services
    selection,
    patch,
    setCount,
    errors: showErrors ? errors : {},
    continueFromServices,
    // travellers
    allocation,
    groups,
    travellersAdded,
    travellersPending,
    showTravellerErrors: showErrors && step === "travellers",
    continueFromTravellers,
    // payment
    billing: {
      name: billingName,
      setName: setBillingName,
      email,
      setEmail,
      phone,
      setPhone,
      gstState,
      setGstState,
      errors: submitted ? billingErrors : { name: "", email: "", phone: "", gstState: "" },
      nameOptions: Array.from(
        new Set([...allTravellers.map(travellerFullName), user?.name ?? ""].filter(Boolean))
      ),
    },
    agreed,
    setAgreed,
    agreeError: submitted && !agreed,
    vouchers,
    couponCode,
    setCouponCode,
    ebCode,
    setEbCode,
    useWallet,
    setUseWallet,
    payOption,
    setPayOption,
    payAmount,
    paying,
    payError,
    pay,
    // shared
    price,
    breakupOpen,
    setBreakupOpen,
    loginOpen,
    handleLoginSuccess,
    handleLoginClose,
    back,
  };
}

export type Checkout = ReturnType<typeof useCheckout>;
