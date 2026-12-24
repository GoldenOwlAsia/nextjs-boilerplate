'use client';

import { useQuery } from '@tanstack/react-query';
import { useQueryStates } from 'nuqs';

import { Button } from '@/shared/components/ui/button';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { cn } from '@/shared/lib/utils';
import { TripCard } from '@/modules/trip/components/trip-card';
import { tripListQueryOptions } from '@/modules/trip/services/trip.query';

import { tripSearchParams } from '../search-params';

export function TripResults() {
  const [filters, setFilters] = useQueryStates(tripSearchParams);
  const { data, isPending, isError, refetch } = useQuery(tripListQueryOptions(filters));

  if (isPending) return <Skeleton className="h-40" />;

  if (isError) {
    return (
      <div role="alert" className={cn('flex flex-col items-start', 'gap-4')}>
        <p>Could not load trips.</p>
        <Button type="button" variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (data.items.length === 0) return <p>No trips match your search.</p>;

  const { page, totalPages } = data.meta;

  return (
    <div className={cn('flex flex-col', 'gap-4')}>
      <ul className={cn('grid', 'gap-4', 'sm:grid-cols-2')}>
        {data.items.map((trip) => (
          <li key={trip.id}>
            <TripCard trip={trip} />
          </li>
        ))}
      </ul>

      <nav aria-label="Pagination" className={cn('flex items-center justify-between', 'gap-4')}>
        <Button
          type="button"
          variant="outline"
          disabled={page <= 1}
          onClick={() => setFilters({ page: page - 1 })}
        >
          Previous
        </Button>
        <p>
          Page {page} of {totalPages}
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => setFilters({ page: page + 1 })}
        >
          Next
        </Button>
      </nav>
    </div>
  );
}
