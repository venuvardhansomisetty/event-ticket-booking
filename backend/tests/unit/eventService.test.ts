import { ConflictError, NotFoundError, ValidationError } from '../../src/errors/AppError';
import { EventService } from '../../src/services/EventService';
import { FakeEventRepository } from '../helpers/FakeEventRepository';

describe('EventService', () => {
  const fixedNow = new Date('2026-12-13T10:00:00.000Z');

  function createSut() {
    const repo = new FakeEventRepository();
    const service = new EventService(repo, () => fixedNow);
    return { repo, service };
  }

  const validEventInput = {
    code: '  rock-2026 ',
    name: '  Winter Rock Night  ',
    venue: '  City Arena ',
    category: '  concert ',
    dateTime: '2026-12-20T19:00:00.000Z',
    ticketPrice: 49.5,
    seatsAvailable: 120,
  };

  describe('createEvent', () => {
    it('normalizes code and text fields and stores the event', () => {
      const { service } = createSut();

      const created = service.createEvent(validEventInput);

      expect(created.id).toBeDefined();
      expect(created.code).toBe('ROCK-2026');
      expect(created.name).toBe('Winter Rock Night');
      expect(created.venue).toBe('City Arena');
      expect(created.category).toBe('concert');
      expect(created.ticketPrice).toBe(49.5);
      expect(created.seatsAvailable).toBe(120);
    });

    it('rejects duplicate event codes (case-insensitive) with ConflictError', () => {
      const { service } = createSut();
      service.createEvent(validEventInput);

      expect(() =>
        service.createEvent({
          ...validEventInput,
          code: 'ROCK-2026',
          name: 'Another Show',
        })
      ).toThrow(ConflictError);
    });

    it('rejects negative ticket prices or non-integer seats with ValidationError', () => {
      const { service } = createSut();

      expect(() =>
        service.createEvent({ ...validEventInput, ticketPrice: -5 })
      ).toThrow(ValidationError);

      expect(() =>
        service.createEvent({ ...validEventInput, code: 'UNIQUE-2', seatsAvailable: 2.5 })
      ).toThrow(ValidationError);

      expect(() =>
        service.createEvent({ ...validEventInput, code: 'UNIQUE-3', seatsAvailable: -1 })
      ).toThrow(ValidationError);
    });

    it('rejects invalid dateTime with ValidationError', () => {
      const { service } = createSut();

      expect(() =>
        service.createEvent({ ...validEventInput, dateTime: 'not-a-date' })
      ).toThrow(ValidationError);
    });
  });

  describe('listUpcomingEvents and getEventById', () => {
    it('returns only upcoming events sorted earliest first', () => {
      const { service } = createSut();

      service.createEvent({
        ...validEventInput,
        code: 'PAST-1',
        name: 'Past Event',
        dateTime: '2026-12-10T18:00:00.000Z',
      });
      service.createEvent({
        ...validEventInput,
        code: 'LATER-1',
        name: 'Later Event',
        dateTime: '2026-12-25T18:00:00.000Z',
      });
      service.createEvent({
        ...validEventInput,
        code: 'SOON-1',
        name: 'Sooner Event',
        dateTime: '2026-12-15T18:00:00.000Z',
      });

      const upcoming = service.listUpcomingEvents();
      expect(upcoming.map((e) => e.code)).toEqual(['SOON-1', 'LATER-1']);
    });

    it('returns an event by ID or throws NotFoundError', () => {
      const { service } = createSut();
      const created = service.createEvent(validEventInput);

      expect(service.getEventById(created.id).code).toBe('ROCK-2026');
      expect(() => service.getEventById('missing-id')).toThrow(NotFoundError);
    });
  });

  describe('searchEvents', () => {
    it('filters by name, venue, category, date range, and price range', () => {
      const { service } = createSut();

      service.createEvent({
        code: 'CONF-1',
        name: 'TypeScript Conf',
        venue: 'Tech Hall',
        category: 'conference',
        dateTime: '2026-12-18T09:00:00.000Z',
        ticketPrice: 100,
        seatsAvailable: 50,
      });
      service.createEvent({
        code: 'JAZZ-1',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: '2026-12-22T20:00:00.000Z',
        ticketPrice: 35,
        seatsAvailable: 40,
      });

      expect(service.searchEvents({ category: 'concert' }).map((e) => e.code)).toEqual([
        'JAZZ-1',
      ]);
      expect(service.searchEvents({ venue: 'tech' }).map((e) => e.code)).toEqual(['CONF-1']);
      expect(
        service.searchEvents({ minPrice: 20, maxPrice: 50 }).map((e) => e.code)
      ).toEqual(['JAZZ-1']);
      expect(
        service
          .searchEvents({
            fromDate: '2026-12-17T00:00:00.000Z',
            toDate: '2026-12-19T00:00:00.000Z',
          })
          .map((e) => e.code)
      ).toEqual(['CONF-1']);
    });

    it('rejects inverted price or date ranges with ValidationError', () => {
      const { service } = createSut();

      expect(() => service.searchEvents({ minPrice: 100, maxPrice: 50 })).toThrow(
        ValidationError
      );
      expect(() =>
        service.searchEvents({
          fromDate: '2026-12-20T00:00:00.000Z',
          toDate: '2026-12-10T00:00:00.000Z',
        })
      ).toThrow(ValidationError);
    });
  });

  describe('updateEvent and deleteEvent', () => {
    it('updates an event and allows keeping its own event code', () => {
      const { service } = createSut();
      const created = service.createEvent(validEventInput);

      const updated = service.updateEvent(created.id, {
        code: 'ROCK-2026',
        name: 'Winter Rock Updated',
        ticketPrice: 55,
      });

      expect(updated.name).toBe('Winter Rock Updated');
      expect(updated.ticketPrice).toBe(55);
    });

    it('throws ConflictError when updating to another event code', () => {
      const { service } = createSut();
      const first = service.createEvent(validEventInput);
      const second = service.createEvent({
        ...validEventInput,
        code: 'JAZZ-2026',
        name: 'Jazz Fest',
      });

      expect(() =>
        service.updateEvent(second.id, { code: first.code })
      ).toThrow(ConflictError);
    });

    it('throws NotFoundError when updating or deleting a missing event', () => {
      const { service } = createSut();

      expect(() => service.updateEvent('missing', { name: 'New' })).toThrow(NotFoundError);
      expect(() => service.deleteEvent('missing')).toThrow(NotFoundError);
    });

    it('deletes an existing event', () => {
      const { service } = createSut();
      const created = service.createEvent(validEventInput);

      service.deleteEvent(created.id);

      expect(() => service.getEventById(created.id)).toThrow(NotFoundError);
    });
  });
});
