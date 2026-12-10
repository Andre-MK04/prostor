export const OPENING_MINUTE = 8 * 60;
export const CLOSING_MINUTE = 20 * 60;
export const BOOKING_DAYS = [1, 2, 3, 4, 5];
export const DURATIONS = [30, 60, 90, 120];
export const DEFAULT_DURATION = 60;
export const SEARCH_DAYS = 30;
export const CAMPUS_TIME_ZONE = 'Europe/Ljubljana';

const weekdayNames = ['ponedeljek', 'torek', 'sreda', 'četrtek', 'petek', 'sobota', 'nedelja'];
const weekdayShort = ['Pon', 'Tor', 'Sre', 'Čet', 'Pet', 'Sob', 'Ned'];
export const bookingDaysLabel = BOOKING_DAYS.map(day => weekdayNames[day - 1]).join(', ');
export const shortBookingDays = BOOKING_DAYS.join() === '1,2,3,4,5'
  ? 'Pon–pet' : BOOKING_DAYS.map(day => weekdayShort[day - 1]).join(', ');

const campusClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: CAMPUS_TIME_ZONE,
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

export function toMinutes(time) {
  if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function toTime(minutes) {
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
  return `${hours}:${String(minutes % 60).padStart(2, '0')}`;
}

export function campusNow(now = new Date()) {
  const [date, time] = campusClock.format(now).split(' ');
  const minute = toMinutes(time.slice(0, 5));
  return { date, minute, firstBookableMinute: minute + Number(time.slice(-2) !== '00') };
}

function dateAtNoon(date) {
  return new Date(`${date}T12:00:00Z`);
}

export function isDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = dateAtNoon(date);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function addDays(date, amount) {
  const parsed = dateAtNoon(date);
  parsed.setUTCDate(parsed.getUTCDate() + amount);
  return parsed.toISOString().slice(0, 10);
}

export function weekday(date) {
  return dateAtNoon(date).getUTCDay() || 7;
}

export function mondayOf(date) {
  return addDays(date, 1 - weekday(date));
}

export function formatDate(date, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  return dateAtNoon(date).toLocaleDateString('sl-SI', { ...options, timeZone: 'UTC' });
}

export function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function byStart(a, b) {
  return a.datum.localeCompare(b.datum) || a.zacetek.localeCompare(b.zacetek);
}

export function hasEnded(reservation, clock) {
  return reservation.datum < clock.date ||
    (reservation.datum === clock.date && toMinutes(reservation.konec) <= clock.minute);
}
