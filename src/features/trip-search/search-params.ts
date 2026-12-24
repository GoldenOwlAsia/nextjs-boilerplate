import { createLoader, parseAsString } from 'nuqs/server';

import { listSearchParams } from '@/shared/lib/search-params';

/** Shared by the server loader and the client `useQueryStates`. */
export const tripSearchParams = {
  ...listSearchParams,
  destination: parseAsString.withDefault(''),
};

export const loadTripSearchParams = createLoader(tripSearchParams);
