'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@/shared/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/components/ui/form';
import { Input } from '@/shared/components/ui/input';
import { applyApiErrorToForm } from '@/shared/lib/form';
import { cn } from '@/shared/lib/utils';

import { useCreateTrip } from '../services/trip.query';
import { createTripSchema, type CreateTripInput } from '../validators/create-trip.schema';

const FIELDS = [
  { name: 'name', label: 'Name', type: 'text' },
  { name: 'destination', label: 'Destination', type: 'text' },
  { name: 'startDate', label: 'Start date', type: 'date' },
] as const;

export function CreateTripForm() {
  const form = useForm<CreateTripInput>({
    resolver: zodResolver(createTripSchema),
    defaultValues: { name: '', destination: '', startDate: '' },
  });
  const { mutate, isPending } = useCreateTrip();

  const handleSubmit = form.handleSubmit((values) =>
    mutate(values, {
      onSuccess: () => {
        form.reset();
        toast.success('Trip created');
      },
      onError: (error) => {
        if (!applyApiErrorToForm(error, form.setError)) toast.error('Could not create the trip');
      },
    }),
  );

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit} noValidate className={cn('flex flex-col', 'gap-4')}>
        {FIELDS.map(({ name, label, type }) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input type={type} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}

        <Button type="submit" disabled={isPending}>
          Create trip
        </Button>
      </form>
    </Form>
  );
}
