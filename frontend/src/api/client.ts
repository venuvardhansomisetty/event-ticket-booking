import {
  AuthResponse,
  Booking,
  BookingWithEvent,
  CreateEventPayload,
  EventItem,
  EventSearchParams,
  UpdateEventPayload,
} from '../types';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const DEFAULT_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001/api';

let unauthorizedHandler: (() => void) | null = null;
let authTokenProvider: (() => string | null) | null = null;

export function configureApiClient(options: {
  getToken: () => string | null;
  onUnauthorized: () => void;
}): void {
  authTokenProvider = options.getToken;
  unauthorizedHandler = options.onUnauthorized;
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {},
  options: { skipUnauthorizedRedirect?: boolean } = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }

  const token = authTokenProvider?.();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${DEFAULT_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await response.json() : null;

  if (response.status === 401 && !options.skipUnauthorizedRedirect) {
    // Expired or invalid session token: clear local session and send user back to login
    unauthorizedHandler?.();
  }

  if (!response.ok) {
    const message =
      payload && typeof payload.error === 'string'
        ? payload.error
        : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export const apiClient = {
  register(input: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return requestJson<AuthResponse>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      { skipUnauthorizedRedirect: true }
    );
  },

  login(input: { email: string; password: string }): Promise<AuthResponse> {
    return requestJson<AuthResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      { skipUnauthorizedRedirect: true }
    );
  },

  getUpcomingEvents(): Promise<EventItem[]> {
    return requestJson<EventItem[]>('/events');
  },

  searchEvents(params: EventSearchParams): Promise<EventItem[]> {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && String(value).trim() !== '') {
        query.set(key, String(value).trim());
      }
    }
    const qs = query.toString();
    return requestJson<EventItem[]>(qs ? `/events/search?${qs}` : '/events');
  },

  createEvent(payload: CreateEventPayload): Promise<EventItem> {
    return requestJson<EventItem>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateEvent(eventId: string, payload: UpdateEventPayload): Promise<EventItem> {
    return requestJson<EventItem>(`/events/${encodeURIComponent(eventId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteEvent(eventId: string): Promise<{ deleted: boolean }> {
    return requestJson<{ deleted: boolean }>(`/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
    });
  },

  addSeats(eventId: string, seats: number): Promise<EventItem> {
    return requestJson<EventItem>(`/events/${encodeURIComponent(eventId)}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    });
  },

  bookTickets(eventId: string, tickets: number): Promise<Booking> {
    return requestJson<Booking>(`/events/${encodeURIComponent(eventId)}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
  },

  getMyBookings(): Promise<BookingWithEvent[]> {
    return requestJson<BookingWithEvent[]>('/bookings/me');
  },

  cancelBooking(bookingId: string): Promise<Booking> {
    return requestJson<Booking>(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: 'POST',
    });
  },
};
