# trip-search

Reference feature, served at `/trips`: find trips by text and destination, page through them, and
create a new one.

## Behaviour

- The URL holds the search text, destination and page, so a search can be shared and survives a
  refresh. The parsed URL is also the query key.
- Changing a filter goes back to page 1.
- The server loads the first result. If that fails, the browser tries again and then shows a retry
  button.

## Files

| File                                | Role                                            |
| ----------------------------------- | ----------------------------------------------- |
| `search-params.ts`                  | URL parsers shared by the server and the client |
| `components/trip-search-screen.tsx` | Composes the page                               |
| `components/trip-filters.tsx`       | Search and destination inputs                   |
| `components/trip-results.tsx`       | List, empty, error and pagination states        |
