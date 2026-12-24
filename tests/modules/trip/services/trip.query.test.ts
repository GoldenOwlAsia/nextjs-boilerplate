import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { createApiClient } from '@/shared/lib/api';
import { qkTrip, tripListQueryOptions } from '@/modules/trip/services/trip.query';

const FILTERS = { page: 2, limit: 20, q: 'sea', destination: '', sort: '', order: 'desc' } as const;

describe('tripListQueryOptions', () => {
  it('sends the filters through the given client and unwraps the envelope', async () => {
    const page = { items: [], meta: { page: 2, limit: 20, total: 0, totalPages: 0 } };
    const client = createApiClient('http://backend');
    const get = vi.spyOn(client, 'get').mockResolvedValue({ data: { data: page } });

    const result = await new QueryClient().fetchQuery(tripListQueryOptions(FILTERS, client));

    expect(result).toEqual(page);
    expect(get).toHaveBeenCalledWith('/trips', expect.objectContaining({ params: FILTERS }));
  });

  it('keys the list under the domain root, so invalidating the root reaches it', () => {
    expect(tripListQueryOptions(FILTERS).queryKey).toEqual([...qkTrip.root, 'list', FILTERS]);
  });
});
