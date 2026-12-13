import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiClient } from '../api/client';
import { BookingWithEvent } from '../types';
import { formatCurrency, formatDateTime, isPastDate } from '../utils/format';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getMyBookings();
      setBookings(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  async function handleCancel(bookingId: string) {
    setCancellingId(bookingId);
    setError(null);
    try {
      await apiClient.cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: 'cancelled' } : item
        )
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not cancel booking');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <section className="border-b border-rule pb-5">
        <h1 className="font-serif text-3xl font-medium text-ink">My Bookings</h1>
        <p className="text-sm text-muted mt-1">
          Review your confirmed tickets or cancel before an event starts.
        </p>
      </section>

      {error && (
        <div role="alert" className="bg-danger-soft border border-rule px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted py-8 text-center">Loading your bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="bg-card border border-rule p-10 text-center">
          <p className="font-serif text-xl text-ink">No bookings yet</p>
          <p className="text-sm text-muted mt-1">
            When you reserve seats for an event, your ticket records will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const canCancel =
              booking.status === 'confirmed' && !isPastDate(booking.eventDateTime);

            return (
              <article
                key={booking.id}
                className="bg-card border border-rule p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-muted">
                      {booking.eventCode}
                    </span>
                    <span
                      className={`text-xs uppercase tracking-wider px-2 py-0.5 border border-rule ${
                        booking.status === 'confirmed'
                          ? 'bg-forest-soft text-forest'
                          : 'bg-paper text-muted'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h2 className="font-serif text-xl text-ink">{booking.eventName}</h2>
                  <p className="text-sm text-muted">
                    {booking.venue} · {formatDateTime(booking.eventDateTime)}
                  </p>
                  <p className="text-xs text-muted">
                    Booked on {formatDateTime(booking.bookedAt)}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 border-t sm:border-t-0 pt-3 sm:pt-0 border-rule">
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-medium text-ink">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="text-base font-semibold text-ink">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="px-3.5 py-1.5 text-sm border border-danger text-danger hover:bg-danger-soft transition-colors disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
