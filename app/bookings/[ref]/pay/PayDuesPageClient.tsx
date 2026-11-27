"use client";

import PayDues from "../../../../src/views/PayDues";

export default function PayDuesPageClient({ refParam }: { refParam: string }) {
  return <PayDues bookingRef={refParam} />;
}
