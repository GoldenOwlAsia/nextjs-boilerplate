import 'server-only';

import { dehydrate } from '@tanstack/react-query';

import { getServerApi } from '@/shared/lib/api.server';
import { getQueryClient } from '@/shared/lib/query-client';

import { tripListQueryOptions } from '../services/trip.query';
import { type TripFilters } from '../types';

export const hydrateTripList = async (filters: TripFilters) => {
  const queryClient = getQueryClient();

  // The server client is required: the browser's relative `/api` has no origin here.
  await queryClient.prefetchQuery(tripListQueryOptions(filters, await getServerApi()));

  return dehydrate(queryClient);
};
