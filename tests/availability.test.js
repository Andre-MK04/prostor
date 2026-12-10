import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rooms, roomsById, schedule } from '../src/data.js';
import {
  checkAvailability, currentOccupancy, findNextSlot, getFreeIntervals, getRoomEvents, validateReservation,
} from '../src/utils/availability.js';
import { addDays, campusNow, weekday } from '../src/utils/time.js';

const now = new Date('2026-12-07T06:00:00Z');
const monday = '2026-12-07';
const draft = (zacetek, konec, extra = {}) => ({
  ucilnicaId: 'P100', datum: monday, zacetek, konec, namen: 'Projekt', rezervant: 'Barbara', ...extra,
});
const available = (slot, reservations = [], options = {}) => checkAvailability(slot, reservations, { now, ...options });

test('vir vsebuje 22 različnih učilnic in 243 pravilno povezanih terminov', () => {
  assert.equal(rooms.length, 22);
  assert.equal(roomsById.size, 22);
  assert.equal(schedule.length, 243);
  assert.equal(new Set(schedule.map(event => event.id)).size, 243);
  assert.ok(schedule.every(event => roomsById.has(event.ucilnicaId) && event.dan >= 1 && event.dan <= 5));
  const termsForWeek = rooms.flatMap(room =>
    Array.from({ length: 5 }, (_, day) => getRoomEvents(room.id, addDays(monday, day), [])).flat(),
  );
  assert.equal(termsForWeek.length, 243);
});

test('fakultetni urnik se ponovi naslednji teden z istimi termini', () => {
  const first = getRoomEvents('P100', monday, []);
  const second = getRoomEvents('P100', addDays(monday, 7), []);
  assert.ok(first.some(event => event.id === 'U001'));
  assert.deepEqual(first, second);
});

test('dovoli veljavno rezervacijo na začetku delovnega časa', () => {
  assert.deepEqual(validateReservation(draft('08:00', '09:00'), [], { now }), { ok: true });
});

test('vrne predmet in čas pri prekrivanju s fakultetnim urnikom', () => {
  const result = available(draft('11:00', '12:00'));
  assert.equal(result.conflict.id, 'U001');
  assert.match(result.message, /Spletne tehnologije.*11:30–12:30/);
});

test('vrne ime rezervacije ob konfliktu, dovoli sosednja termina in izključi lastni ID', () => {
  const existing = draft('09:00', '10:00', { id: 'existing' });
  assert.equal(available(draft('09:30', '10:30'), [existing]).conflict.id, existing.id);
  assert.match(available(draft('08:30', '10:15'), [existing]).message, /Projekt/);
  assert.ok(available(draft('08:00', '09:00'), [existing]).ok);
  assert.ok(available(draft('10:00', '11:00'), [existing]).ok);
  assert.ok(available(existing, [existing], { excludeId: existing.id }).ok);
  assert.ok(available(draft('12:30', '13:00')).ok);
});

test('rezervacija velja samo za izbrano učilnico in datum', () => {
  const existing = draft('09:00', '10:00', { id: 'existing' });
  assert.ok(available(draft('09:00', '10:00', { ucilnicaId: 'P104' }), [existing]).ok);
  assert.ok(available(draft('09:00', '10:00', { datum: addDays(monday, 7) }), [existing]).ok);
});

test('zavrne preteklost, neveljavne in manjkajoče vnose ter čas zunaj pravil', () => {
  assert.equal(available(draft('09:00', '10:00', { datum: '2026-12-04' })).code, 'past');
  assert.equal(available(draft('09:00', '10:00'), [], { now: new Date('2026-12-07T08:00:01Z') }).code, 'past');
  assert.equal(available(draft('09:00', '09:00')).code, 'time');
  assert.equal(available(draft('10:00', '09:00')).code, 'time');
  assert.equal(available(draft('09:99', '10:00')).code, 'time');
  assert.equal(available(draft('09:00', '10:00', { datum: '2026-02-31' })).code, 'missing');
  assert.equal(available(draft('09:00', '', {})).code, 'missing');
  assert.equal(available(draft('07:30', '08:30')).code, 'hours');
  assert.equal(available(draft('19:30', '20:01')).code, 'hours');
  assert.equal(available(draft('10:00', '11:00', { datum: '2026-12-12' })).code, 'hours');
  assert.equal(validateReservation(draft('09:00', '10:00', { namen: '  ' }), [], { now }).code, 'required');
});

test('obstoječi prekrivajoči se seji R136 sta vidni in skupaj zasedata 17:30–19:30', () => {
  const date = '2026-12-09';
  assert.deepEqual(getRoomEvents('R136', date, []).map(term => term.id), ['U105', 'U243']);
  assert.deepEqual(getFreeIntervals('R136', date, []), [
    { start: 480, end: 1050 }, { start: 1170, end: 1200 },
  ]);
});

test('iskalnik preskoči prekratke intervale in upošteva želeni začetek', () => {
  const slots = [draft('09:00', '10:00', { id: 'existing' })];
  assert.deepEqual(findNextSlot('P100', slots, { now, duration: 90, fromDate: monday, fromTime: '08:30' }), {
    ucilnicaId: 'P100', datum: monday, zacetek: '10:00', konec: '11:30',
  });
  assert.deepEqual(findNextSlot('P100', slots, { now, duration: 30, fromDate: monday, fromTime: '08:30' }), {
    ucilnicaId: 'P100', datum: monday, zacetek: '08:30', konec: '09:00',
  });
});

test('iskalnik po petkovem zaprtju napreduje na ponedeljek', () => {
  const friday = new Date('2026-12-11T19:00:00Z');
  const next = findNextSlot('P100', [], { now: friday, duration: 120 });
  assert.deepEqual(next, { ucilnicaId: 'P100', datum: '2026-12-14', zacetek: '08:00', konec: '10:00' });
});

test('iskanje se konča po 30 koledarskih dneh', () => {
  const reservations = Array.from({ length: 30 }, (_, day) => draft('08:00', '20:00', {
    id: String(day), datum: addDays(monday, day),
  }));
  assert.equal(findNextSlot('P100', reservations, { now }), null);
  const next = findNextSlot('P100', reservations, { now, fromDate: addDays(monday, 30) });
  assert.equal(next.datum, addDays(monday, 30));
});

test('trenutna zasedenost se spremeni ob točni meji v časovnem pasu fakultete', () => {
  const before = new Date('2026-12-07T10:29:59Z');
  const start = new Date('2026-12-07T10:30:00Z');
  const end = new Date('2026-12-07T11:30:00Z');
  assert.equal(currentOccupancy('P100', [], before), undefined);
  assert.equal(currentOccupancy('P100', [], start)?.id, 'U001');
  assert.equal(currentOccupancy('P100', [], end), undefined);
  assert.equal(weekday(campusNow(new Date('2026-07-26T22:15:00Z')).date), 1);
});
