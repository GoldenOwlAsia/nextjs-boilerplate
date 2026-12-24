/** In-memory backend for the e2e tests. Everything outside /v1 is off limits to the app. */
import { createServer } from 'node:http';

const PAGE_SIZE = 2;
const trips = ['Hue', 'Da Nang', 'Hanoi'].map((destination, index) => ({
  id: String(index + 1),
  name: `Trip to ${destination}`,
  destination,
  startDate: '2027-06-01',
}));

const readBody = async (request) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString());
};

const listTrips = (params) => {
  const page = Number(params.get('page') ?? 1);
  const matches = trips.filter(
    (trip) =>
      trip.name.toLowerCase().includes((params.get('q') ?? '').toLowerCase()) &&
      trip.destination.toLowerCase().includes((params.get('destination') ?? '').toLowerCase()),
  );
  const items = matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = Math.ceil(matches.length / PAGE_SIZE);
  return { items, meta: { page, limit: PAGE_SIZE, total: matches.length, totalPages } };
};

createServer(async (request, response) => {
  const { pathname, searchParams } = new URL(request.url, 'http://stub');
  const send = (status, body) => {
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(body));
  };

  if (pathname !== '/v1/trips') return send(404, { message: `No route for ${pathname}` });
  if (request.method === 'GET') return send(200, { data: listTrips(searchParams) });

  const input = await readBody(request);
  if (trips.some((trip) => trip.name === input.name)) {
    return send(422, { message: 'Invalid', details: { name: ['Name is taken'] } });
  }

  const trip = { ...input, id: String(trips.length + 1) };
  trips.push(trip);
  return send(201, { data: trip });
}).listen(Number(process.argv[2]), '127.0.0.1');
