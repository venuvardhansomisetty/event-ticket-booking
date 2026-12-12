import { Request, Response } from 'express';
import { z } from 'zod';
import { parseWithSchema } from '../http/parse';
import { EventService } from '../services/EventService';

const createEventSchema = z.object({
  code: z.string().trim().min(1, 'Event code is required').max(50),
  name: z.string().trim().min(1, 'Event name is required').max(150),
  venue: z.string().trim().min(1, 'Venue is required').max(150),
  category: z.string().trim().min(1, 'Category is required').max(60),
  dateTime: z.string().trim().min(1, 'Date and time is required'),
  ticketPrice: z.number().finite().min(0, 'Ticket price must be 0 or greater'),
  seatsAvailable: z.number().int('Seats available must be a whole number').min(0),
});

const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided to update' }
);

const optionalQueryString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().optional()
);

// Convert empty query strings (e.g. ?minPrice=) to undefined before numeric validation
const optionalQueryNumber = z.preprocess(
  (value) => (value === '' || value === undefined ? undefined : Number(value)),
  z.number().finite('Price filter must be a valid number').min(0).optional()
);

const searchEventQuerySchema = z.object({
  q: optionalQueryString,
  name: optionalQueryString,
  code: optionalQueryString,
  venue: optionalQueryString,
  category: optionalQueryString,
  fromDate: optionalQueryString,
  toDate: optionalQueryString,
  minPrice: optionalQueryNumber,
  maxPrice: optionalQueryNumber,
});

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const body = parseWithSchema(createEventSchema, req.body);
    const event = this.eventService.createEvent(body);
    res.status(201).json(event);
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    const events = this.eventService.listUpcomingEvents();
    res.status(200).json(events);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const event = this.eventService.getEventById(String(req.params.id));
    res.status(200).json(event);
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const filters = parseWithSchema(searchEventQuerySchema, req.query);
    const events = this.eventService.searchEvents(filters);
    res.status(200).json(events);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const body = parseWithSchema(updateEventSchema, req.body);
    const updated = this.eventService.updateEvent(String(req.params.id), body);
    res.status(200).json(updated);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    this.eventService.deleteEvent(String(req.params.id));
    res.status(200).json({ deleted: true });
  };
}
