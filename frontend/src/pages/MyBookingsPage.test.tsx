import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { MyBookingsPage } from './MyBookingsPage';

describe('MyBookingsPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists bookings and lets the user cancel an upcoming confirmed booking', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'getMyBookings').mockResolvedValueOnce([
      {
        id: 'bk-1',
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 2,
        totalPrice: 80,
        bookedAt: '2026-12-13T10:00:00.000Z',
        status: 'confirmed',
        eventCode: 'JAZZ-201',
        eventName: 'Autumn Courtyard Jazz',
        venue: 'Botanical Pavilion',
        category: 'concert',
        eventDateTime: '2029-05-10T19:00:00.000Z',
      },
      {
        id: 'bk-2',
        userId: 'user-1',
        eventId: 'evt-2',
        tickets: 1,
        totalPrice: 25,
        bookedAt: '2026-12-12T10:00:00.000Z',
        status: 'cancelled',
        eventCode: 'OLD-101',
        eventName: 'Cancelled Earlier Show',
        venue: 'City Hall',
        category: 'theatre',
        eventDateTime: '2029-06-01T19:00:00.000Z',
      },
    ]);

    vi.spyOn(apiClient, 'cancelBooking').mockResolvedValueOnce({
      id: 'bk-1',
      userId: 'user-1',
      eventId: 'evt-1',
      tickets: 2,
      totalPrice: 80,
      bookedAt: '2026-12-13T10:00:00.000Z',
      status: 'cancelled',
    });

    render(<MyBookingsPage />);

    expect(await screen.findByText('Autumn Courtyard Jazz')).toBeInTheDocument();
    const cancelButtons = screen.getAllByRole('button', { name: 'Cancel Booking' });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);

    expect(apiClient.cancelBooking).toHaveBeenCalledWith('bk-1');
    expect(
      screen.queryByRole('button', { name: 'Cancel Booking' })
    ).not.toBeInTheDocument();
  });
});
