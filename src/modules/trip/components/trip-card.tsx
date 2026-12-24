import { Card, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';

import { type Trip } from '../types';

export function TripCard({ trip }: { trip: Trip }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{trip.name}</CardTitle>
        <CardDescription>
          {trip.destination} · <time dateTime={trip.startDate}>{trip.startDate}</time>
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
