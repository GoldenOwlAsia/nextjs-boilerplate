import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { type AxiosInstance } from 'axios';

import { type TripFilters } from '../types';
import { createTrip, searchTrips } from './trip.api';

export const qkTrip = {
  root: ['qk_trip'] as const,
  list: (filters: TripFilters) => [...qkTrip.root, 'list', filters] as const,
};

/** `client` is for the server prefetch only, so it is not part of the key. */
export const tripListQueryOptions = (filters: TripFilters, client?: AxiosInstance) =>
  queryOptions({
    queryKey: qkTrip.list(filters),
    queryFn: ({ signal }) => searchTrips(filters, { client, signal }),
    // Keeps the current page visible while the next one loads.
    placeholderData: keepPreviousData,
  });

export const useCreateTrip = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTrip,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qkTrip.root }),
  });
};
