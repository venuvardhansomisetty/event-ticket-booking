import { EventItem } from '../types';
import { getEventVisual } from '../utils/eventMedia';
import { formatCurrency, formatDateTime, getTicketStubParts, isPastDate } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onSelect: (event: EventItem) => void;
}

export function EventCard({ event, onSelect }: EventCardProps) {
  const stub = getTicketStubParts(event.dateTime);
  const visual = getEventVisual(event.category);
  const past = isPastDate(event.dateTime);
  const soldOut = event.seatsAvailable <= 0;
  const lowSeats = !soldOut && event.seatsAvailable <= 15;
  const disabled = past || soldOut;

  const buttonLabel = past ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets';

  return (
    <article className="bg-card border border-rule flex flex-col overflow-hidden">
      {/* Category editorial image header */}
      <div className="relative h-44 w-full border-b border-rule bg-paper overflow-hidden">
        <img
          src={visual.photoUrl}
          alt={`${event.name} — ${visual.alt}`}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = visual.fallbackUrl;
          }}
          className="h-full w-full object-cover"
        />
        <span className="absolute top-3 left-3 text-xs uppercase tracking-wider px-2.5 py-1 bg-card border border-rule text-forest font-medium">
          {event.category}
        </span>
        <span className="absolute top-3 right-3 text-xs font-mono uppercase tracking-wider px-2.5 py-1 bg-card border border-rule text-ink">
          {event.code}
        </span>
      </div>

      {/* Perforated ticket stub + main content */}
      <div className="flex flex-col sm:flex-row flex-1">
        <div className="sm:w-28 shrink-0 border-b sm:border-b-0 sm:border-r border-dashed border-rule p-4 flex sm:flex-col justify-between items-center sm:items-start bg-paper/50">
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase text-forest">
              {stub.month}
            </p>
            <p className="font-serif text-3xl leading-none text-ink mt-1">{stub.day}</p>
            <p className="text-xs text-muted mt-1">{stub.year}</p>
          </div>
          <p className="text-xs text-muted sm:mt-4">{stub.time}</p>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <span
                className={`text-xs font-medium ${
                  soldOut
                    ? 'text-danger'
                    : lowSeats
                      ? 'text-forest'
                      : 'text-muted'
                }`}
              >
                {soldOut
                  ? 'Sold out'
                  : lowSeats
                    ? `Only ${event.seatsAvailable} seats left`
                    : `${event.seatsAvailable} seats available`}
              </span>
            </div>

            <h2 className="font-serif text-xl font-medium text-ink">{event.name}</h2>
            <p className="text-sm text-muted mt-1">{event.venue}</p>
            <p className="text-xs text-muted mt-1">{formatDateTime(event.dateTime)}</p>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-rule">
            <div>
              <span className="text-xs uppercase tracking-wider text-muted block">
                Ticket Price
              </span>
              <span className="text-lg font-semibold text-ink">
                {formatCurrency(event.ticketPrice)}
              </span>
            </div>

            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelect(event)}
              className="px-4 py-2 text-sm font-medium bg-forest text-white hover:bg-forest-hover transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {buttonLabel}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
