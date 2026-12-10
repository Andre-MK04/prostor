import { Plus } from 'lucide-react';
import { getFreeIntervals, getRoomEvents } from '../utils/availability.js';
import {
  BOOKING_DAYS, CLOSING_MINUTE, DEFAULT_DURATION, OPENING_MINUTE, toTime, weekday,
} from '../utils/time.js';

export const calendarHours = Array.from({
  length: (CLOSING_MINUTE - OPENING_MINUTE) / 60 + 1,
}, (_, index) => OPENING_MINUTE + index * 60);
export const percent = minutes => `${(minutes - OPENING_MINUTE) / (CLOSING_MINUTE - OPENING_MINUTE) * 100}%`;
export const extent = (start, end) => `${(end - start) / (CLOSING_MINUTE - OPENING_MINUTE) * 100}%`;

export function calendarItems(roomId, date, reservations, clock) {
  const earliest = date < clock.date ? CLOSING_MINUTE
    : date === clock.date ? Math.min(CLOSING_MINUTE, clock.firstBookableMinute) : OPENING_MINUTE;
  const free = getFreeIntervals(roomId, date, reservations).flatMap(({ start, end }) => {
    if (end <= earliest) return [{ start, end, closed: true }];
    if (start >= earliest) return [{ start, end, closed: false }];
    return [{ start, end: earliest, closed: true }, { start: earliest, end, closed: false }];
  });

  // Give intersecting events separate lanes while preserving their start and end.
  const groups = [];
  let group;
  for (const term of getRoomEvents(roomId, date, reservations)) {
    if (!group || term.start >= group.end) {
      group = { end: 0, events: [], laneEnds: [] };
      groups.push(group);
    }
    let lane = group.laneEnds.findIndex(end => end <= term.start);
    if (lane === -1) lane = group.laneEnds.length;
    group.laneEnds[lane] = term.end;
    group.events.push({ ...term, lane });
    group.end = Math.max(group.end, term.end);
  }

  return {
    free,
    events: groups.flatMap(({ events, laneEnds }) => events.map(event => ({ ...event, lanes: laneEnds.length }))),
    laneCount: Math.max(1, ...groups.map(item => item.laneEnds.length)),
    closed: !BOOKING_DAYS.includes(weekday(date)),
  };
}

export function FreeBlock({ gap, date, room, vertical, onBook }) {
  const position = vertical ? { top: percent(gap.start), height: extent(gap.start, gap.end) }
    : { left: percent(gap.start), width: extent(gap.start, gap.end) };
  const timeRange = `${toTime(gap.start)}–${toTime(gap.end)}`;
  if (gap.closed) return <span className="calendar-slot slot-past" style={position}
    title={`Prosto (preteklo) · ${timeRange}`} aria-label={`Prosto (preteklo) · ${timeRange}`} />;

  function book(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const relative = vertical ? (event.clientY - bounds.top) / bounds.height : (event.clientX - bounds.left) / bounds.width;
    const length = gap.end - gap.start;
    const offset = event.detail ? Math.floor(Math.max(0, Math.min(1, relative)) * length / 30) * 30 : 0;
    const start = gap.start + Math.min(offset, Math.max(0, length - 30));
    const end = Math.min(gap.end, start + DEFAULT_DURATION);
    onBook({ ucilnicaId: room.id, datum: date, zacetek: toTime(start), konec: toTime(end) });
  }

  return <button type="button" className="calendar-slot slot-free" style={position}
    onClick={book} title={`Prosto · ${timeRange}`}
    aria-label={`Prosto · ${room.naziv} · ${date} · ${timeRange}. Rezerviraj termin.`}>
    {gap.end - gap.start >= (vertical ? 45 : 85) && <span><Plus size={13} aria-hidden="true" /> Prosto</span>}
  </button>;
}

export function EventBlock({ term, room, date, vertical, onDetail }) {
  const laneWidth = 100 / term.lanes;
  const position = vertical
    ? { top: percent(term.start), height: extent(term.start, term.end), left: `${laneWidth * term.lane}%`, width: `${laneWidth}%` }
    : { left: percent(term.start), width: extent(term.start, term.end), top: term.lane * 48 + 5 };
  const timeRange = `${term.zacetek}–${term.konec}`;
  const label = term.kind === 'schedule' ? `${term.vrsta} · ${term.skupina}` : 'Rezervacija';
  return <button type="button" className={`calendar-slot event-slot slot-${term.kind}`} style={position}
    aria-label={`${term.title} · ${label} · ${timeRange} · ${room.naziv}`}
    title={`${term.title} · ${label} · ${timeRange}`} onClick={() => onDetail({ term, room, date })}>
    <strong>{term.title}</strong>
    <small>{vertical ? timeRange : label}</small>
    {vertical && term.end - term.start >= 60 && <small>{label}</small>}
  </button>;
}

export function NowLine({ clock, date, vertical }) {
  if (clock.date !== date || clock.minute < OPENING_MINUTE || clock.minute >= CLOSING_MINUTE) return null;
  const position = vertical ? { top: percent(clock.minute) } : { left: percent(clock.minute) };
  return <span className="calendar-now" style={position} title={`Trenutni čas · ${toTime(clock.minute)}`}>
    <span className="visually-hidden">Trenutni čas · {toTime(clock.minute)}</span>
  </span>;
}
