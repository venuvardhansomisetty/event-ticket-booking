import React, { useCallback, useEffect, useState } from 'react';
import { ApiError, apiClient } from '../api/client';
import { CreateEventPayload, EventItem } from '../types';
import { formatCurrency, formatDateTime, toDateTimeLocalValue } from '../utils/format';

interface EventFormState {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const INITIAL_FORM: EventFormState = {
  code: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '499',
  seatsAvailable: '50',
};

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<EventFormState>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seatAdditions, setSeatAdditions] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadAllEvents = useCallback(async () => {
    setLoading(true);
    try {
      const list = await apiClient.searchEvents({});
      setEvents(list);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllEvents();
  }, [loadAllEvents]);

  function startEditing(event: EventItem) {
    setEditingId(event.id);
    setError(null);
    setStatusMessage(null);
    setForm({
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDateTimeLocalValue(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(INITIAL_FORM);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setStatusMessage(null);

    const payload: CreateEventPayload = {
      code: form.code,
      name: form.name,
      venue: form.venue,
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      if (editingId) {
        const updated = await apiClient.updateEvent(editingId, payload);
        setStatusMessage(`Updated "${updated.name}".`);
      } else {
        const created = await apiClient.createEvent(payload);
        setStatusMessage(`Created "${created.name}" (${created.code}).`);
      }
      resetForm();
      await loadAllEvents();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save event');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddSeats(eventId: string) {
    const raw = seatAdditions[eventId] ?? '10';
    const seats = Number(raw);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Seats to add must be a whole number of at least 1.');
      return;
    }

    setError(null);
    setStatusMessage(null);
    try {
      const updated = await apiClient.addSeats(eventId, seats);
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
      setStatusMessage(`Added ${seats} seat(s) to "${updated.name}".`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add seats');
    }
  }

  async function handleDelete(eventId: string) {
    setError(null);
    setStatusMessage(null);
    try {
      await apiClient.deleteEvent(eventId);
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      setConfirmDeleteId(null);
      if (editingId === eventId) {
        resetForm();
      }
      setStatusMessage('Event deleted.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete event');
    }
  }

  return (
    <div className="space-y-8">
      <section className="border-b border-rule pb-5">
        <h1 className="font-serif text-3xl font-medium text-ink">Manage Events</h1>
        <p className="text-sm text-muted mt-1">
          Create new listings, update event details, add seat inventory, or remove events.
        </p>
      </section>

      {error && (
        <div role="alert" className="bg-danger-soft border border-rule px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {statusMessage && (
        <div role="status" className="bg-forest-soft border border-rule px-4 py-3 text-sm text-ink">
          {statusMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-card border border-rule p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl text-ink">
            {editingId ? 'Edit Event' : 'Create New Event'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-sm text-muted hover:text-ink underline underline-offset-4"
            >
              Cancel editing
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="evt-code" className="block text-sm font-medium text-ink">
              Event Code
            </label>
            <input
              id="evt-code"
              type="text"
              required
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="JAZZ-205"
              className="mt-1 w-full px-3 py-2 bg-paper border border-rule text-sm text-ink"
            />
          </div>

          <div>
            <label htmlFor="evt-name" className="block text-sm font-medium text-ink">
              Event Name
            </label>
            <input
              id="evt-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Summer Quartet"
              className="mt-1 w-full px-3 py-2 bg-paper border border-rule text-sm text-ink"
            />
          </div>

          <div>
            <label htmlFor="evt-venue" className="block text-sm font-medium text-ink">
              Venue
            </label>
            <input
              id="evt-venue"
              type="text"
              required
              value={form.venue}
              onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
              placeholder="Town Hall"
              className="mt-1 w-full px-3 py-2 bg-paper border border-rule text-sm text-ink"
            />
          </div>

          <div>
            <label htmlFor="evt-category" className="block text-sm font-medium text-ink">
              Category
            </label>
            <select
              id="evt-category"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="mt-1 w-full px-3 py-2 bg-paper border border-rule text-sm text-ink"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div>
            <label htmlFor="evt-datetime" className="block text-sm font-medium text-ink">
              Date & Time
            </label>
            <input
              id="evt-datetime"
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={(e) => setForm((f) => ({ ...f, dateTime: e.target.value }))}
              className="mt-1 w-full px-3 py-2 bg-paper border border-rule text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="evt-price" className="block text-sm font-medium text-ink">
                Price (₹)
              </label>
              <input
                id="evt-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={form.ticketPrice}
                onChange={(e) => setForm((f) => ({ ...f, ticketPrice: e.target.value }))}
                className="mt-1 w-full px-3 py-2 bg-paper border border-rule text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="evt-seats" className="block text-sm font-medium text-ink">
                Seats
              </label>
              <input
                id="evt-seats"
                type="number"
                min={0}
                step={1}
                required
                value={form.seatsAvailable}
                onChange={(e) =>
                  setForm((f) => ({ ...f, seatsAvailable: e.target.value }))
                }
                className="mt-1 w-full px-3 py-2 bg-paper border border-rule text-sm text-ink"
              />
            </div>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-sm font-medium bg-forest text-white hover:bg-forest-hover disabled:opacity-50"
          >
            {submitting
              ? 'Saving...'
              : editingId
                ? 'Save Changes'
                : 'Create Event'}
          </button>
        </div>
      </form>

      <section className="space-y-4">
        <h2 className="font-serif text-xl text-ink">Existing Events</h2>

        {loading ? (
          <p className="text-sm text-muted">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-muted">No events found.</p>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <div
                key={event.id}
                className="bg-card border border-rule p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-forest">
                    {event.code} · {event.category}
                  </p>
                  <h3 className="font-serif text-lg text-ink">{event.name}</h3>
                  <p className="text-sm text-muted">
                    {event.venue} · {formatDateTime(event.dateTime)} ·{' '}
                    {formatCurrency(event.ticketPrice)} ·{' '}
                    <strong>{event.seatsAvailable}</strong> seats left
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor={`add-seats-${event.id}`} className="sr-only">
                    Seats to add for {event.name}
                  </label>
                  <input
                    id={`add-seats-${event.id}`}
                    type="number"
                    min={1}
                    step={1}
                    value={seatAdditions[event.id] ?? '10'}
                    onChange={(e) =>
                      setSeatAdditions((prev) => ({
                        ...prev,
                        [event.id]: e.target.value,
                      }))
                    }
                    className="w-20 px-2.5 py-1.5 bg-paper border border-rule text-sm text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddSeats(event.id)}
                    className="px-3 py-1.5 text-sm border border-forest text-forest hover:bg-forest-soft"
                  >
                    + Add Seats
                  </button>

                  <button
                    type="button"
                    onClick={() => startEditing(event)}
                    className="px-3 py-1.5 text-sm border border-rule text-ink hover:bg-paper"
                  >
                    Edit
                  </button>

                  {confirmDeleteId === event.id ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(event.id)}
                      className="px-3 py-1.5 text-sm bg-danger text-white"
                    >
                      Confirm Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(event.id)}
                      className="px-3 py-1.5 text-sm border border-danger text-danger hover:bg-danger-soft"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
