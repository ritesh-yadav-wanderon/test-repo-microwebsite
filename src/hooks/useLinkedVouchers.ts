import { useCallback } from "react";
import { usePersistentState } from "./usePersistentState";
import { CHECKOUT_COUPONS, EB_PASSES, STORAGE_KEYS, type CheckoutCoupon, type VoucherKind } from "@/repositories";

/** Coupons and Early Bird vouchers linked to the account. */
export interface LinkedVouchers {
  coupon: CheckoutCoupon[];
  eb: CheckoutCoupon[];
}

/** Until the vouchers service exists, accounts start with the fixture offers;
 *  set `wanderon_vouchers` to `{"coupon":[...],"eb":[]}` to see an account
 *  without Early Bird vouchers. */
const SEED: LinkedVouchers = { coupon: CHECKOUT_COUPONS, eb: EB_PASSES };

export function useLinkedVouchers() {
  const { value: linked, setValue: setLinked } = usePersistentState<LinkedVouchers>(STORAGE_KEYS.vouchers, SEED);

  /** Link a verified voucher to the account (no-op when already linked). */
  const link = useCallback(
    (kind: VoucherKind, v: CheckoutCoupon) =>
      setLinked((prev) => {
        const list = prev[kind] ?? [];
        if (list.some((x) => x.code === v.code)) return prev;
        const { code, amount, title, note } = v;
        return { ...prev, [kind]: [...list, { code, amount, title, ...(note ? { note } : {}) }] };
      }),
    [setLinked],
  );

  return { coupon: linked.coupon ?? [], eb: linked.eb ?? [], link };
}
