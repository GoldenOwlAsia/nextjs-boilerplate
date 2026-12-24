import { type PaginationParams, type SortOrder } from '@/shared/types';

export type Trip = {
  id: string;
  name: string;
  destination: string;
  /** Calendar date, `YYYY-MM-DD`. */
  startDate: string;
};

export type TripFilters = PaginationParams & {
  q: string;
  destination: string;
  sort: string;
  order: SortOrder;
};
