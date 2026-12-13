import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventItem } from '../types';
import { EventCard } from './EventCard';

describe('EventCard', () => {
  const baseEvent: EventItem = {
    id: 'evt-1',
    code: 'JAZZ-201',
    name: 'Autumn Courtyard Jazz',
    venue: 'Botanical Pavilion',
    category: 'concert',
    dateTime: '2029-05-10T19:00:00.000Z',
    ticketPrice: 499,
    seatsAvailable: 12,
    createdAt: '2026-12-13T00:00:00.000Z',
    updatedAt: '2026-12-13T00:00:00.000Z',
  };

  it('renders event picture, ₹ price, ticket details, and invokes onSelect', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(<EventCard event={baseEvent} onSelect={onSelect} />);

    expect(screen.getByRole('img')).toBeInTheDocument();
    expect(screen.getByText('Autumn Courtyard Jazz')).toBeInTheDocument();
    expect(screen.getByText('Botanical Pavilion')).toBeInTheDocument();
    expect(screen.getByText('JAZZ-201')).toBeInTheDocument();
    expect(screen.getByText('₹499')).toBeInTheDocument();
    expect(screen.getByText('Only 12 seats left')).toBeInTheDocument();

    const button = screen.getByRole('button', { name: 'Book Tickets' });
    expect(button).toBeEnabled();
    await user.click(button);
    expect(onSelect).toHaveBeenCalledWith(baseEvent);
  });

  it('disables booking when sold out', () => {
    render(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 0 }}
        onSelect={vi.fn()}
      />
    );

    const button = screen.getByRole('button', { name: 'Sold Out' });
    expect(button).toBeDisabled();
  });

  it('disables booking when the event has already started', () => {
    render(
      <EventCard
        event={{ ...baseEvent, dateTime: '2020-01-01T10:00:00.000Z' }}
        onSelect={vi.fn()}
      />
    );

    const button = screen.getByRole('button', { name: 'Event Started' });
    expect(button).toBeDisabled();
  });
});
