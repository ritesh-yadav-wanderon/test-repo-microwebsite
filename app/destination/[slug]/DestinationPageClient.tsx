"use client";

import { DestinationView } from "../../../src/views/Destination";
import type { Trip } from "../../../src/types";

export interface DestinationPageClientProps {
  slug: string;
  destTrips: Trip[];
  /** The destination's private trips, for "Customise Your Trips". */
  customTrips: Trip[];
}

export default function DestinationPageClient({ slug, destTrips, customTrips }: DestinationPageClientProps) {
  return <DestinationView slug={slug} destTrips={destTrips} customTrips={customTrips} loading={false} />;
}
