import { describe, expect, it } from 'vitest';

import { loadTripSearchParams } from '@/features/trip-search/search-params';

describe('loadTripSearchParams', () => {
  it('parses the URL and fills in defaults', async () => {
    const filters = await loadTripSearchParams(Promise.resolve({ page: '3', destination: 'Hue' }));

    expect(filters).toEqual({
      page: 3,
      limit: 20,
      q: '',
      sort: '',
      order: 'desc',
      destination: 'Hue',
    });
  });
});
