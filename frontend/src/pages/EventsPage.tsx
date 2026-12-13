import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, apiClient } from '../api/client';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { Booking, EventItem, EventSearchParams } from '../types';
import { formatCurrency } from '../utils/format';

interface EventsPageProps {
  onGoToBookings: () => void;
}

type SortOption = 'date-asc' | 'price-asc' | 'price-desc' | 'seats-desc';

const CATEGORY_TABS = [
  { label: 'All Events', value: '' },
  { label: 'Concert', value: 'concert' },
  { label: 'Conference', value: 'conference' },
  { label: 'Sports', value: 'sports' },
  { label: 'Theatre', value: 'theatre' },
];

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
  const [sortBy, setSortBy] = useState<SortOption>('date-asc');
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

  async function runSearch(activeFilters: EventSearchParams) {
    setLoading(true);
    setError(null);
    setConfirmation(null);

    const payload: EventSearchParams = {
      ...activeFilters,
      fromDate: activeFilters.fromDate
        ? new Date(activeFilters.fromDate).toISOString()
        : undefined,
      toDate: activeFilters.toDate
        ? new Date(`${activeFilters.toDate}T23:59:59.999`).toISOString()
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

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    void runSearch(filters);
  }

  function handleQuickCategory(categoryValue: string) {
    const nextFilters = { ...filters, category: categoryValue };
    setFilters(nextFilters);
    const hasAnyFilter = Object.values(nextFilters).some(
      (v) => v !== undefined && String(v).trim() !== ''
    );
    if (hasAnyFilter) {
      void runSearch(nextFilters);
    } else {
      void loadUpcoming();
    }
  }

  function handleReset() {
    setFilters(EMPTY_FILTERS);
    setSortBy('date-asc');
    setConfirmation(null);
    void loadUpcoming();
  }

  function handleBooked(booking: Booking) {
    const bookedName = selectedEvent?.name ?? 'event';
    setSelectedEvent(null);
    setConfirmation(
      `Booked ${booking.tickets} ticket(s) for ${bookedName} (${formatCurrency(booking.totalPrice)}).`
    );
    void loadUpcoming();
  }

  const sortedEvents = useMemo(() => {
    const copy = [...events];
    if (sortBy === 'price-asc') {
      return copy.sort((a, b) => a.ticketPrice - b.ticketPrice);
    }
    if (sortBy === 'price-desc') {
      return copy.sort((a, b) => b.ticketPrice - a.ticketPrice);
    }
    if (sortBy === 'seats-desc') {
      return copy.sort((a, b) => b.seatsAvailable - a.seatsAvailable);
    }
    return copy.sort(
      (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
    );
  }, [events, sortBy]);

  const totalSeats = useMemo(
    () => sortedEvents.reduce((sum, ev) => sum + ev.seatsAvailable, 0),
    [sortedEvents]
  );

  return (
    <div className="space-y-6">
      <section className="border-b border-rule pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-ink">Upcoming Events</h1>
          <p className="text-sm text-muted mt-1">
            Browse curated concerts, conferences, sports fixtures, and theatre performances.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-events" className="text-xs uppercase tracking-wider text-muted">
            Sort by
          </label>
          <select
            id="sort-events"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3 py-1.5 bg-card border border-rule text-sm text-ink"
          >
            <option value="date-asc">Soonest Date</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="seats-desc">Most Seats Available</option>
          </select>
        </div>
      </section>

      {/* Quick category filter pills */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick category filter">
        {CATEGORY_TABS.map((tab) => {
          const active = (filters.category ?? '') === tab.value;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => handleQuickCategory(tab.value)}
              className={`px-3.5 py-1.5 text-sm border transition-colors ${
                active
                  ? 'bg-forest text-white border-forest'
                  : 'bg-card text-ink border-rule hover:bg-paper'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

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
                Min (₹)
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
                Max (₹)
              </label>
              <input
                id="search-max-price"
                type="number"
                min={0}
                step="any"
                value={filters.maxPrice ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
                placeholder="5000"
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

      {!loading && sortedEvents.length > 0 && (
        <p className="text-xs uppercase tracking-wider text-muted">
          Showing {sortedEvents.length} {sortedEvents.length === 1 ? 'event' : 'events'} ·{' '}
          {totalSeats} total seats available
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted py-8 text-center">Loading events...</p>
      ) : sortedEvents.length === 0 ? (
        <div className="bg-card border border-rule p-10 text-center">
          <p className="font-serif text-xl text-ink">No matching events found</p>
          <p className="text-sm text-muted mt-1">
            Try clearing your filters or check back later for new listings.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {sortedEvents.map((event) => (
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
