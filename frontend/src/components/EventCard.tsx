import { EventItem } from '../types';
import { formatCurrency, formatDateTime, getTicketStubParts, isPastDate } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onSelect: (event: EventItem) => void;
}

export function EventCard({ event, onSelect }: EventCardProps) {
  const stub = getTicketStubParts(event.dateTime);
  const past = isPastDate(event.dateTime);
  const soldOut = event.seatsAvailable <= 0;
  const disabled = past || soldOut;

  const buttonLabel = past ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets';

  return (
    <article className="bg-card border border-rule flex flex-col sm:flex-row">
      {/* Perforated ticket date stub */}
      <div className="sm:w-32 shrink-0 border-b sm:border-b-0 sm:border-r border-dashed border-rule p-4 flex sm:flex-col justify-between items-center sm:items-start bg-paper/50">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase text-forest">
            {stub.month}
          </p>
          <p className="font-serif text-3xl leading-none text-ink mt-1">{stub.day}</p>
          <p className="text-xs text-muted mt-1">{stub.year}</p>
        </div>
        <div className="sm:mt-4 text-right sm:text-left">
          <p className="text-xs text-muted">{stub.time}</p>
          <p className="text-[11px] font-mono tracking-wider uppercase text-muted mt-1">
            {event.code}
          </p>
        </div>
      </div>

      {/* Main ticket body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs uppercase tracking-wider px-2.5 py-0.5 bg-forest-soft text-forest border border-rule">
              {event.category}
            </span>
            <span
              className={`text-xs font-medium ${
                soldOut ? 'text-danger' : 'text-muted'
              }`}
            >
              {soldOut ? 'No seats left' : `${event.seatsAvailable} seats left`}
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
            <span className="text-base font-semibold text-ink">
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
    </article>
  );
}
