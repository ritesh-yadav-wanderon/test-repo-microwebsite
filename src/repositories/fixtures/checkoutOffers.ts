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
