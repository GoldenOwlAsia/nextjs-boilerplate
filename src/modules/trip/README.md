# trip

Reference module: copy its shape when you add a domain. A trip is a journey a customer can book.

## Rules

- A new trip needs a name, a destination and a start date (`YYYY-MM-DD`). The form checks the shape;
  the backend decides whether it is valid, and its field errors appear on the matching input.
- Creating a trip refreshes every cached trip list.

## Backend endpoints

| Call          | Endpoint      | Returns           |
| ------------- | ------------- | ----------------- |
| `searchTrips` | `GET /trips`  | `Paginated<Trip>` |
| `createTrip`  | `POST /trips` | `Trip`            |

## Files

| File                               | Role                                            |
| ---------------------------------- | ----------------------------------------------- |
| `types.ts`                         | `Trip`, `TripFilters`                           |
| `validators/create-trip.schema.ts` | Form schema and `CreateTripInput`               |
| `services/trip.api.ts`             | HTTP calls                                      |
| `services/trip.query.ts`           | `qkTrip` keys, list query, `useCreateTrip`      |
| `hydrate/trip.hydrate.ts`          | Server prefetch of the list                     |
| `components/trip-card.tsx`         | One trip in a list                              |
| `components/create-trip-form.tsx`  | Create form with client and server field errors |
