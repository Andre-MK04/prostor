import rooms from '../ucilnice.json' with { type: 'json' };
import schedule from '../urnik.json' with { type: 'json' };

export { rooms, schedule };

export const roomsById = new Map(rooms.map(room => [room.id, room]));
export const buildings = [...new Set(rooms.map(room => room.stavba))].sort();
export const floors = [...new Set(rooms.map(room => room.nadstropje))].sort((a, b) => a - b);
export const roomTypes = [...new Set(rooms.map(room => room.tip))];
export const equipment = [...new Set(rooms.flatMap(room => room.oprema))];

export const typeLabels = {
  predavalnica: 'Predavalnica',
  racunalniska: 'Računalniška učilnica',
  seminarska: 'Seminarska soba',
  laboratorij: 'Laboratorij',
};

export const equipmentLabels = {
  tabla: 'Tabla',
  projektor: 'Projektor',
  ozvocenje: 'Ozvočenje',
  videokonferenca: 'Videokonferenca',
  dostopno_gibalno_oviranim: 'Dostopno gibalno oviranim',
  racunalniki: 'Računalniki',
  zaslon: 'Zaslon',
  specializirana_oprema: 'Specializirana oprema',
};

export function floorLabel(floor) {
  return floor === 0 ? 'Pritličje' : `${floor}. nadstropje`;
}

export function searchText(value) {
  return value.toLocaleLowerCase('sl').normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
}
