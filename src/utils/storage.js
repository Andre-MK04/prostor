import { roomsById } from '../data.js';
import { isDate, toMinutes } from './time.js';

export const STORAGE_KEY = 'ucilnik.rezervacije.v1';

function isReservation(entry) {
  return entry && typeof entry.id === 'string' && roomsById.has(entry.ucilnicaId) &&
    isDate(entry.datum) && toMinutes(entry.zacetek) < toMinutes(entry.konec) &&
    typeof entry.namen === 'string' && entry.namen.trim() &&
    typeof entry.rezervant === 'string' && entry.rezervant.trim() &&
    typeof entry.createdAt === 'string' && Number.isFinite(Date.parse(entry.createdAt));
}

export function readReservations(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return { reservations: [], damaged: false };
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { reservations: [], damaged: true };
    const seen = new Set();
    const reservations = parsed.filter(entry => {
      if (!isReservation(entry) || seen.has(entry.id)) return false;
      seen.add(entry.id);
      return true;
    });
    return { reservations, damaged: reservations.length !== parsed.length };
  } catch {
    return { reservations: [], damaged: true };
  }
}

export function writeReservations(storage, reservations) {
  storage.setItem(STORAGE_KEY, JSON.stringify(reservations));
}
