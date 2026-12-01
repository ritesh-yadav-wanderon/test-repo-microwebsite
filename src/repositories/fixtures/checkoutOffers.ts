/**
 * Checkout-step fixtures (Figma 11029:71675) until the offers / wallet /
 * profile services exist: the coupons offered at payment, the Early Bird
 * Pass credit, the wallet balance (shared with the Wallet page) and the GST
 * states for invoicing.
 */

export interface CheckoutCoupon {
  code: string;
  amount: number;
}

/** First one is featured on the card; the rest show under "View all coupons". */
export const CHECKOUT_COUPONS: CheckoutCoupon[] = [
  { code: "WON1234", amount: 1500 },
  { code: "WANDER1000", amount: 1000 },
  { code: "FIRSTTRIP500", amount: 500 },
];

/** Early Bird Pass credit redeemable against a booking. */
export const EB_PASS_CREDIT: CheckoutCoupon = { code: "EBPASS", amount: 1500 };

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
