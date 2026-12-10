import { useEffect, useState } from 'react';
import { validateReservation } from '../utils/availability.js';
import { readReservations, STORAGE_KEY, writeReservations } from '../utils/storage.js';

const damagedMessage = 'Del lokalnih podatkov je poškodovan. Prikazane so rezervacije, ki jih je mogoče prebrati.';
const accessMessage = 'Lokalna shramba ni dostopna. Preverite nastavitve brskalnika.';

function load() {
  try {
    const { reservations, damaged } = readReservations(window.localStorage);
    return { reservations, warning: damaged ? damagedMessage : '' };
  } catch {
    return { reservations: [], warning: accessMessage };
  }
}

export function useReservations() {
  const [state, setState] = useState(load);

  useEffect(() => {
    function sync(event) {
      if (event.key === STORAGE_KEY || event.key === null) setState(load());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  async function commit(change) {
    function updateStorage() {
      const { reservations } = readReservations(window.localStorage);
      const result = change(reservations);
      if (!result.ok) return result;
      writeReservations(window.localStorage, result.reservations);
      setState({ reservations: result.reservations, warning: '' });
      return { ok: true };
    }

    try {
      // Serialize read, validation and write across tabs on browsers with Web Locks.
      return navigator.locks
        ? await navigator.locks.request(STORAGE_KEY, updateStorage)
        : updateStorage();
    } catch {
      return { ok: false, message: 'Sprememb ni bilo mogoče shraniti. Preverite lokalno shrambo in poskusite znova.' };
    }
  }

  function save(draft, id) {
    return commit(reservations => {
      const original = reservations.find(item => item.id === id);
      if (id && !original) return { ok: false, message: 'Rezervacija je bila medtem izbrisana.' };

      const result = validateReservation(draft, reservations, { excludeId: id });
      if (!result.ok) return result;

      const item = {
        id: original?.id ?? (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`),
        ucilnicaId: draft.ucilnicaId, datum: draft.datum,
        zacetek: draft.zacetek, konec: draft.konec,
        namen: draft.namen.trim(), rezervant: draft.rezervant.trim(),
        createdAt: original?.createdAt ?? new Date().toISOString(),
      };
      return {
        ok: true,
        reservations: original
          ? reservations.map(reservation => reservation.id === id ? item : reservation)
          : [...reservations, item],
      };
    });
  }

  function remove(id) {
    return commit(reservations => ({
      ok: true,
      reservations: reservations.filter(reservation => reservation.id !== id),
    }));
  }

  return { ...state, save, remove };
}
