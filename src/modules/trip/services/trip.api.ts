import { type AxiosInstance } from 'axios';

import { api } from '@/shared/lib/api';
import { type ApiResponse, type Paginated } from '@/shared/types';

import { type Trip, type TripFilters } from '../types';
import { type CreateTripInput } from '../validators/create-trip.schema';

type RequestOptions = {
  /** The server passes `getServerApi()`; the browser uses the default. */
  client?: AxiosInstance | undefined;
  signal?: AbortSignal;
};

export const searchTrips = async (
  filters: TripFilters,
  { client = api, signal }: RequestOptions = {},
): Promise<Paginated<Trip>> => {
  const { data } = await client.get<ApiResponse<Paginated<Trip>>>('/trips', {
    params: filters,
    ...(signal ? { signal } : {}),
  });

  return data.data;
};

export const createTrip = async (input: CreateTripInput): Promise<Trip> => {
  const { data } = await api.post<ApiResponse<Trip>>('/trips', input);

  return data.data;
};
