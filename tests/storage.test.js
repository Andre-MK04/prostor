import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readReservations, STORAGE_KEY, writeReservations } from '../src/utils/storage.js';

const reservation = {
  id: 'test', ucilnicaId: 'L184', datum: '2026-12-14', zacetek: '18:00', konec: '19:00',
  namen: 'Projekt', rezervant: 'Barbara', createdAt: '2026-12-07T06:00:00Z',
};

function memoryStorage(initial) {
  const values = new Map(initial);
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test('prazna shramba se naloži in zapis preživi novo branje', () => {
  const storage = memoryStorage();
  assert.deepEqual(readReservations(storage), { reservations: [], damaged: false });
  writeReservations(storage, [reservation]);
  assert.deepEqual(readReservations(storage), { reservations: [reservation], damaged: false });
});

test('poškodovana vsebina se varno prebere, veljavni zapisi se ohranijo', () => {
  const storage = memoryStorage([[STORAGE_KEY, '{']]);
  assert.deepEqual(readReservations(storage), { reservations: [], damaged: true });
  storage.setItem(STORAGE_KEY, JSON.stringify([null, reservation, reservation, { ...reservation, id: 'bad', ucilnicaId: 'XXX' }]));
  assert.deepEqual(readReservations(storage), { reservations: [reservation], damaged: true });
});

test('napaka zapisa se posreduje klicatelju', () => {
  const storage = { setItem() { throw new Error('Shramba je polna'); } };
  assert.throws(() => writeReservations(storage, [reservation]), /Shramba je polna/);
});
