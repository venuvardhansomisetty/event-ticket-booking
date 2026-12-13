import React, { useEffect, useState } from 'react';
import { ApiError, apiClient } from '../api/client';
import { Booking, EventItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const [ticketsInput, setTicketsInput] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const parsedTickets = Number(ticketsInput);
  const isValidCount =
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.seatsAvailable;

  const estimatedTotal = isValidCount
    ? formatCurrency(event.ticketPrice * parsedTickets)
    : '--';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidCount) {
      setError(`Enter a whole number between 1 and ${event.seatsAvailable}.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const booking = await apiClient.bookTickets(event.id, parsedTickets);
      onBooked(booking);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete booking');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-card border border-rule w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-rule pb-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forest">
              {event.code} · {event.category}
            </p>
            <h2
              id="booking-modal-title"
              className="font-serif text-2xl font-medium text-ink mt-1"
            >
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="text-sm text-muted hover:text-ink px-2 py-1 border border-rule"
          >
            Close
          </button>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm py-4 border-b border-rule">
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted">Venue</dt>
            <dd className="text-ink mt-0.5">{event.venue}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted">Date & Time</dt>
            <dd className="text-ink mt-0.5">{formatDateTime(event.dateTime)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted">Price per Ticket</dt>
            <dd className="text-ink mt-0.5">{formatCurrency(event.ticketPrice)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted">Seats Left</dt>
            <dd className="text-ink mt-0.5">{event.seatsAvailable}</dd>
          </div>
        </dl>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="ticket-count" className="block text-sm font-medium text-ink">
              Number of tickets
            </label>
            <input
              id="ticket-count"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              value={ticketsInput}
              onChange={(e) => setTicketsInput(e.target.value)}
              className="mt-1.5 w-full px-3 py-2 bg-paper border border-rule text-ink text-sm"
            />
          </div>

          <div className="flex items-center justify-between py-2 px-3 bg-paper border border-rule text-sm">
            <span className="text-muted">Total due</span>
            <span className="font-semibold text-ink">{estimatedTotal}</span>
          </div>

          {error && (
            <p role="alert" className="text-sm text-danger bg-danger-soft px-3 py-2 border border-rule">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm border border-rule text-ink hover:bg-paper"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium bg-forest text-white hover:bg-forest-hover disabled:opacity-50"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
