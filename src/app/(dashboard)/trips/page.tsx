import type { Metadata } from 'next';
import { HydrationBoundary } from '@tanstack/react-query';

import { hydrateTripList } from '@/modules/trip/hydrate/trip.hydrate';
import { TripSearchScreen } from '@/features/trip-search/components/trip-search-screen';
import { loadTripSearchParams } from '@/features/trip-search/search-params';

export const metadata: Metadata = { title: 'Trips' };

export default async function TripsPage({ searchParams }: PageProps<'/trips'>) {
  const filters = await loadTripSearchParams(searchParams);

  return (
    <HydrationBoundary state={await hydrateTripList(filters)}>
      <TripSearchScreen />
    </HydrationBoundary>
  );
}
