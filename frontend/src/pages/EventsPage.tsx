import React, { useCallback, useEffect, useState } from 'react';
import { ApiError, apiClient } from '../api/client';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { Booking, EventItem, EventSearchParams } from '../types';
import { formatCurrency } from '../utils/format';

interface EventsPageProps {
  onGoToBookings: () => void;
}

const EMPTY_FILTERS: EventSearchParams = {
  q: '',
  venue: '',
  category: '',
  fromDate: '',
  toDate: '',
  minPrice: '',
  maxPrice: '',
};

export function EventsPage({ onGoToBookings }: EventsPageProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const loadUpcoming = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiClient.getUpcomingEvents();
      setEvents(list);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load upcoming events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUpcoming();
  }, [loadUpcoming]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setConfirmation(null);

    const payload: EventSearchParams = {
      ...filters,
      fromDate: filters.fromDate ? new Date(filters.fromDate).toISOString() : undefined,
      toDate: filters.toDate
        ? new Date(`${filters.toDate}T23:59:59.999`).toISOString()
        : undefined,
    };

    try {
      const results = await apiClient.searchEvents(payload);
      setEvents(results);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setFilters(EMPTY_FILTERS);
    setConfirmation(null);
    void loadUpcoming();
  }

  function handleBooked(booking: Booking) {
    const bookedName = selectedEvent?.name ?? 'event';
    setSelectedEvent(null);
    setConfirmation(
      `Booked ${booking.tickets} ticket(s) for ${bookedName} (${formatCurrency(booking.totalPrice)}).`
    );
    // Refresh seats count from server
    void loadUpcoming();
  }

  return (
    <div className="space-y-8">
      <section className="border-b border-rule pb-5">
        <h1 className="font-serif text-3xl font-medium text-ink">Upcoming Events</h1>
        <p className="text-sm text-muted mt-1">
          Select an event below to inspect details and reserve your seats.
        </p>
      </section>

      <form
        onSubmit={handleSearch}
        aria-label="Search and filter events"
        className="bg-card border border-rule p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="search-q" className="block text-xs uppercase tracking-wider text-muted">
              Name or Code
            </label>
            <input
              id="search-q"
              type="text"
              value={filters.q ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="e.g. Jazz or JAZZ-201"
              className="mt-1 w-full px-3 py-2 bg-paper border border-rule text-sm text-ink"
            />
          </div>

          <div>
            <label htmlFor="search-venue" className="block text-xs uppercase tracking-wider text-muted">
              Venue
            </label>
            <input
              id="search-venue"
              type="text"
              value={filters.venue ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, venue: e.target.value }))}
              placeholder="e.g. Foundry"
              className="mt-1 w-full px-3 py-2 bg-paper border border-rule text-sm text-ink"
            />
          </div>

          <div>
            <label htmlFor="search-category" className="block text-xs uppercase tracking-wider text-muted">
              Category
            </label>
            <select
              id="search-category"
              value={filters.category ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
              className="mt-1 w-full px-3 py-2 bg-paper border border-rule text-sm text-ink"
            >
              <option value="">All categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="search-min-price" className="block text-xs uppercase tracking-wider text-muted">
                Min ($)
              </label>
              <input
                id="search-min-price"
                type="number"
                min={0}
                step="any"
                value={filters.minPrice ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
                placeholder="0"
                className="mt-1 w-full px-2.5 py-2 bg-paper border border-rule text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="search-max-price" className="block text-xs uppercase tracking-wider text-muted">
                Max ($)
              </label>
              <input
                id="search-max-price"
                type="number"
                min={0}
                step="any"
                value={filters.maxPrice ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
                placeholder="500"
                className="mt-1 w-full px-2.5 py-2 bg-paper border border-rule text-sm text-ink"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 pt-2 border-t border-rule">
          <div className="flex flex-wrap gap-4">
            <div>
              <label htmlFor="search-from-date" className="block text-xs uppercase tracking-wider text-muted">
                From Date
              </label>
              <input
                id="search-from-date"
                type="date"
                value={filters.fromDate ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))}
                className="mt-1 px-3 py-1.5 bg-paper border border-rule text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="search-to-date" className="block text-xs uppercase tracking-wider text-muted">
                To Date
              </label>
              <input
                id="search-to-date"
                type="date"
                value={filters.toDate ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))}
                className="mt-1 px-3 py-1.5 bg-paper border border-rule text-sm text-ink"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 text-sm border border-rule text-ink hover:bg-paper"
            >
              Reset
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium bg-forest text-white hover:bg-forest-hover"
            >
              Search
            </button>
          </div>
        </div>
      </form>

      {confirmation && (
        <div
          role="status"
          className="bg-forest-soft border border-rule px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-ink"
        >
          <span>{confirmation}</span>
          <button
            type="button"
            onClick={onGoToBookings}
            className="text-forest font-medium underline underline-offset-4"
          >
            View My Bookings
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="bg-danger-soft border border-rule px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted py-8 text-center">Loading events...</p>
      ) : events.length === 0 ? (
        <div className="bg-card border border-rule p-10 text-center">
          <p className="font-serif text-xl text-ink">No matching events found</p>
          <p className="text-sm text-muted mt-1">
            Try clearing your filters or check back later for new listings.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onSelect={setSelectedEvent} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </div>
  );
}
