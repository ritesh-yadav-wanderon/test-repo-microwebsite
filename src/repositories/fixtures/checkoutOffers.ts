/**
 * Checkout-step fixtures (Figma 11029:71675) until the offers / wallet /
 * profile services exist: the coupons offered at payment, the Early Bird
 * Pass credit, the wallet balance (shared with the Wallet page) and the GST
 * states for invoicing.
 */

export interface CheckoutCoupon {
  code: string;
  amount: number;
  /** Row text in the coupons / vouchers sheet. */
  title: string;
  /** Secondary line (Early Bird vouchers). */
  note?: string;
}

/** First one is featured on the card; all show in the Coupons sheet
 *  (Figma 11616:10008). */
export const CHECKOUT_COUPONS: CheckoutCoupon[] = [
  { code: "WON1234", amount: 1500, title: "Save ₹1500 off, with your coupon." },
  { code: "WANDER1000", amount: 1000, title: "Save ₹1000 off, with your loyalty coupon." },
  { code: "FIRSTTRIP500", amount: 500, title: "Save ₹500 off, on your first trip." },
];

const EB_NOTE = "applicable to one person on one booking only.";

/** Early Bird vouchers redeemable against a booking (Figma 11707:33426).
 *  First one is featured on the card. */
export const EB_PASSES: CheckoutCoupon[] = [
  { code: "EB25K", amount: 7500, title: "₹25K - Voucher, additional 7500/- off", note: EB_NOTE },
  { code: "EB15K", amount: 3500, title: "₹15K - Voucher, additional 3500/- off", note: EB_NOTE },
  { code: "EB10K", amount: 1500, title: "₹10K - Voucher, additional 1500/- off", note: EB_NOTE },
];

export type VoucherKind = "coupon" | "eb";

/** A voucher that isn't linked to the account yet: redeemed with its code +
 *  4-digit PIN (Figma 12111:37039), which links it and applies it. */
export interface PinVoucher extends CheckoutCoupon {
  kind: VoucherKind;
  pin: string;
}

export const PIN_VOUCHERS: PinVoucher[] = [
  { kind: "eb", code: "EB20K", pin: "0462", amount: 5000, title: "₹20K - Voucher, additional 5000/- off", note: EB_NOTE },
  { kind: "eb", code: "EB5K", pin: "1234", amount: 1000, title: "₹5K - Voucher, additional 1000/- off", note: EB_NOTE },
  { kind: "coupon", code: "GIFT750", pin: "7500", amount: 750, title: "Save ₹750 off, with your gift voucher." },
];

export type VoucherCheck = { ok: true; voucher: PinVoucher } | { ok: false; field: "code" | "pin"; error: string };

/** Verify a code + PIN against the voucher registry. `only` limits the kind
 *  (the Early Bird sheet only takes Early Bird vouchers). */
export function verifyVoucher(code: string, pin: string, only?: VoucherKind): VoucherCheck {
  const c = code.trim().toUpperCase();
  if (!c) return { ok: false, field: "code", error: "Enter the voucher code." };
  const v = PIN_VOUCHERS.find((x) => x.code === c);
  if (!v) return { ok: false, field: "code", error: "This voucher code isn't valid." };
  if (only && v.kind !== only)
    return { ok: false, field: "code", error: "This isn't an Early Bird voucher. Add it from Add Vouchers." };
  if (!/^\d{4}$/.test(pin)) return { ok: false, field: "pin", error: "Enter the 4-digit PIN." };
  if (pin !== v.pin) return { ok: false, field: "pin", error: "Incorrect PIN. Please try again." };
  return { ok: true, voucher: v };
}

/** Company-credited wallet balance (also the Wallet page's opening balance). */
export const WALLET_BALANCE = 14100;

export const GST_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
];
