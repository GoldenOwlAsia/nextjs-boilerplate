'use client';

import { throttle, useQueryStates } from 'nuqs';

import { Input } from '@/shared/components/ui/input';
import { cn } from '@/shared/lib/utils';

import { tripSearchParams } from '../search-params';

export function TripFilters() {
  const [filters, setFilters] = useQueryStates(tripSearchParams, {
    limitUrlUpdates: throttle(300),
  });

  // Every filter change goes back to page 1, or the user lands past the last page.
  return (
    <div role="search" className={cn('grid', 'gap-4', 'sm:grid-cols-2')}>
      <Input
        type="search"
        aria-label="Search trips"
        placeholder="Search"
        value={filters.q}
        onChange={(event) => setFilters({ q: event.target.value, page: 1 })}
      />
      <Input
        type="search"
        aria-label="Destination"
        placeholder="Destination"
        value={filters.destination}
        onChange={(event) => setFilters({ destination: event.target.value, page: 1 })}
      />
    </div>
  );
}
