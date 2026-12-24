import { cn } from '@/shared/lib/utils';
import { CreateTripForm } from '@/modules/trip/components/create-trip-form';

import { TripFilters } from './trip-filters';
import { TripResults } from './trip-results';

export function TripSearchScreen() {
  return (
    <main className={cn('flex flex-col', 'mx-auto w-full max-w-4xl', 'gap-8 p-8')}>
      <h1 className="text-2xl font-semibold tracking-tight">Trips</h1>
      <TripFilters />
      <TripResults />

      <section aria-labelledby="new-trip" className={cn('flex flex-col', 'gap-4')}>
        <h2 id="new-trip" className="text-lg font-semibold">
          New trip
        </h2>
        <CreateTripForm />
      </section>
    </main>
  );
}
