import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { api, ApiError } from '@/shared/lib/api';
import { CreateTripForm } from '@/modules/trip/components/create-trip-form';

const renderForm = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CreateTripForm />
    </QueryClientProvider>,
  );

describe('CreateTripForm', () => {
  it('blocks an empty submit and says what is missing', async () => {
    const post = vi.spyOn(api, 'post');
    renderForm();

    await userEvent.click(screen.getByRole('button', { name: 'Create trip' }));

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('shows a backend field error on its input', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(
      new ApiError({ status: 422, message: 'Invalid', details: { name: ['Name is taken'] } }),
    );
    renderForm();

    await userEvent.type(screen.getByLabelText('Name'), 'Summer');
    await userEvent.type(screen.getByLabelText('Destination'), 'Hue');
    await userEvent.type(screen.getByLabelText('Start date'), '2027-06-01');
    await userEvent.click(screen.getByRole('button', { name: 'Create trip' }));

    expect(await screen.findByText('Name is taken')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInvalid();
  });
});
