import { roomsById, schedule } from '../data.js';
import {
  addDays, BOOKING_DAYS, bookingDaysLabel, campusNow, CLOSING_MINUTE, DEFAULT_DURATION,
  isDate, OPENING_MINUTE, SEARCH_DAYS, toMinutes, toTime, weekday,
} from './time.js';

const timetable = new Map();
for (const term of schedule) {
  const key = `${term.ucilnicaId}-${term.dan}`;
  if (!timetable.has(key)) timetable.set(key, []);
  timetable.get(key).push(term);
}

export function overlaps(start, end, existingStart, existingEnd) {
  return start < existingEnd && end > existingStart;
}

export function getRoomEvents(ucilnicaId, datum, reservations, excludeId) {
  const weekly = timetable.get(`${ucilnicaId}-${weekday(datum)}`) ?? [];
  const dated = reservations.filter(item =>
    item.ucilnicaId === ucilnicaId && item.datum === datum && item.id !== excludeId,
  );

  return [
    ...weekly.map(term => ({ ...term, kind: 'schedule', title: term.predmet })),
    ...dated.map(term => ({ ...term, kind: 'reservation', title: term.namen })),
  ].map(term => ({ ...term, start: toMinutes(term.zacetek), end: toMinutes(term.konec) }))
    .sort((a, b) => a.start - b.start);
}

export function checkAvailability(slot, reservations, { now = new Date(), excludeId, current = false } = {}) {
  const { ucilnicaId, datum, zacetek, konec } = slot;
  if (!roomsById.has(ucilnicaId) || !isDate(datum) || !zacetek || !konec) {
    return { ok: false, code: 'missing', message: 'Izberite učilnico, veljaven datum in oba časa.' };
  }

  const start = toMinutes(zacetek);
  const end = toMinutes(konec);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return { ok: false, code: 'time', message: 'Končni čas mora biti poznejši od začetnega.' };
  }

  if (!current) {
    const clock = campusNow(now);
    if (datum < clock.date || (datum === clock.date && start < clock.firstBookableMinute)) {
      return { ok: false, code: 'past', message: 'Izbrani termin je že v preteklosti.' };
    }
    if (!BOOKING_DAYS.includes(weekday(datum)) || start < OPENING_MINUTE || end > CLOSING_MINUTE) {
      return {
        ok: false, code: 'hours',
        message: `Dovoljeni dnevi: ${bookingDaysLabel}. Čas rezervacij: ${toTime(OPENING_MINUTE)}–${toTime(CLOSING_MINUTE)}.`,
      };
    }
  }

  const conflict = getRoomEvents(ucilnicaId, datum, reservations, excludeId)
    .find(term => overlaps(start, end, term.start, term.end));
  if (!conflict) return { ok: true };

  const source = conflict.kind === 'schedule' ? 'fakultetnim urnikom' : 'rezervacijo';
  return {
    ok: false, code: 'conflict', conflict,
    message: `Termin se prekriva z ${source} »${conflict.title}« (${conflict.zacetek}–${conflict.konec}).`,
  };
}

export function validateReservation(draft, reservations, options) {
  const result = checkAvailability(draft, reservations, options);
  if (!result.ok) return result;
  if (!draft.namen?.trim() || !draft.rezervant?.trim()) {
    return { ok: false, code: 'required', message: 'Vnesite namen rezervacije in ime rezervanta.' };
  }
  return result;
}

export function getFreeIntervals(ucilnicaId, datum, reservations, excludeId) {
  if (!BOOKING_DAYS.includes(weekday(datum))) return [];

  // The cursor is the furthest occupied minute in all intervals processed so far.
  const gaps = [];
  let cursor = OPENING_MINUTE;
  for (const { start, end } of getRoomEvents(ucilnicaId, datum, reservations, excludeId)) {
    if (start >= CLOSING_MINUTE) break;
    if (start > cursor) gaps.push({ start: cursor, end: start });
    cursor = Math.max(cursor, end);
  }
  if (cursor < CLOSING_MINUTE) gaps.push({ start: cursor, end: CLOSING_MINUTE });
  return gaps;
}

export function findNextSlot(ucilnicaId, reservations, {
  now = new Date(), duration = DEFAULT_DURATION, fromDate, fromTime, excludeId,
} = {}) {
  if (!roomsById.has(ucilnicaId) || !Number.isInteger(duration) || duration <= 0 ||
      duration > CLOSING_MINUTE - OPENING_MINUTE) return null;

  const clock = campusNow(now);
  const firstDay = isDate(fromDate) && fromDate > clock.date ? fromDate : clock.date;
  for (let offset = 0; offset < SEARCH_DAYS; offset++) {
    const datum = addDays(firstDay, offset);
    let earliest = OPENING_MINUTE;
    if (datum === clock.date) earliest = Math.max(earliest, clock.firstBookableMinute);
    if (datum === fromDate && Number.isFinite(toMinutes(fromTime))) {
      earliest = Math.max(earliest, toMinutes(fromTime));
    }
    for (const gap of getFreeIntervals(ucilnicaId, datum, reservations, excludeId)) {
      const start = Math.max(gap.start, earliest);
      if (start + duration <= gap.end) {
        return { ucilnicaId, datum, zacetek: toTime(start), konec: toTime(start + duration) };
      }
    }
  }
  return null;
}

export function currentOccupancy(roomId, reservations, now) {
  const clock = campusNow(now);
  if (clock.minute < OPENING_MINUTE || clock.minute >= CLOSING_MINUTE) return undefined;
  return checkAvailability({
    ucilnicaId: roomId, datum: clock.date,
    zacetek: toTime(clock.minute), konec: toTime(clock.minute + 1),
  }, reservations, { current: true }).conflict;
}
