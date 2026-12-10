import { useMemo, useState } from 'react';
import { CalendarDays, Grid2X2, List } from 'lucide-react';
import { floorLabel, rooms, searchText, typeLabels } from '../data.js';
import { checkAvailability, findNextSlot } from '../utils/availability.js';
import { addDays, BOOKING_DAYS, campusNow, CLOSING_MINUTE, DEFAULT_DURATION, OPENING_MINUTE, toMinutes, toTime, weekday } from '../utils/time.js';
import { EmptyState, Equipment, NextSlot, PageIntro, RoomIcon, Status } from '../components/ui.jsx';
import RoomCard from '../components/RoomCard.jsx';
import RoomFilters, { initialRoomFilters } from '../components/RoomFilters.jsx';

export default function Rooms({ reservations, now, occupancy, onlyFree, onClearOnlyFree, onBook, onSchedule }) {
  const [filters, setFilters] = useState(initialRoomFilters);
  const [view, setView] = useState('grid');
  const [duration, setDuration] = useState(DEFAULT_DURATION);
  const { date: today, firstBookableMinute } = campusNow(now);
  const results = useMemo(() => {
    const query = searchText(filters.query);
    const start = toMinutes(filters.time);
    return rooms.filter(room => {
      if (query && !searchText(`${room.naziv} ${room.id}`).includes(query)) return false;
      if (room.kapaciteta < Number(filters.capacity)) return false;
      if (filters.type && room.tip !== filters.type) return false;
      if (filters.building && room.stavba !== filters.building) return false;
      if (filters.floor && String(room.nadstropje) !== filters.floor) return false;
      if (filters.equipment && !room.oprema.includes(filters.equipment)) return false;
      if (onlyFree && occupancy.has(room.id)) return false;
      if (!filters.freeAt) return true;
      return checkAvailability({
        ucilnicaId: room.id, datum: filters.date || today, zacetek: filters.time, konec: toTime(start + duration),
      }, reservations, { now }).ok;
    });
  }, [filters, duration, now, occupancy, onlyFree, reservations, today]);

  const nextSlots = useMemo(() => new Map(results.map(room => [
    room.id, findNextSlot(room.id, reservations, { now, duration }),
  ])), [results, reservations, now, duration]);

  function reset() {
    setFilters(initialRoomFilters);
    setDuration(DEFAULT_DURATION);
    if (onlyFree) onClearOnlyFree();
  }

  function book(room) {
    if (filters.freeAt) {
      onBook({
        ucilnicaId: room.id, datum: filters.date || today, zacetek: filters.time,
        konec: toTime(toMinutes(filters.time) + duration),
      });
      return;
    }
    onBook(nextSlots.get(room.id) ?? { ucilnicaId: room.id, duration });
  }

  function changeFilters(next) {
    if (next.freeAt && !filters.freeAt && !filters.date) {
      let date = today;
      let start = Math.max(OPENING_MINUTE, Math.ceil(firstBookableMinute / 30) * 30);
      while (!BOOKING_DAYS.includes(weekday(date)) || start + duration > CLOSING_MINUTE) {
        date = addDays(date, 1);
        start = OPENING_MINUTE;
      }
      next = { ...next, date, time: toTime(start) };
    }
    setFilters(next);
  }

  return <div className="page-content">
    <PageIntro title="Učilnice">Poiščite učilnico glede na prostor, opremo in razpoložljivost.</PageIntro>
    <RoomFilters filters={filters} onChange={changeFilters} onReset={reset} today={today} duration={duration} onDuration={setDuration} />

    <div className="results-toolbar">
      <div><strong className="section-label" aria-live="polite">Rezultati ({results.length})</strong>
        {onlyFree && <button className="btn btn-quiet clear-filter" onClick={onClearOnlyFree}>Trenutno proste <span aria-hidden="true">×</span></button>}
      </div>
      <div className="segmented" role="group" aria-label="Način prikaza">
        <button type="button" className={view === 'grid' ? 'selected' : ''} aria-pressed={view === 'grid'} onClick={() => setView('grid')}>
          <Grid2X2 size={16} aria-hidden="true" /> Kartice
        </button>
        <button type="button" className={view === 'table' ? 'selected' : ''} aria-pressed={view === 'table'} onClick={() => setView('table')}>
          <List size={17} aria-hidden="true" /> Tabela
        </button>
      </div>
    </div>

    {results.length === 0 ? <div className="empty-results">
      <EmptyState title="Ni ustreznih učilnic" description="Spremenite iskalni niz, izbrani termin ali druge filtre.">
        <button className="btn btn-outline-secondary" onClick={reset}>Ponastavi filtre</button>
      </EmptyState>
    </div> : view === 'grid' ? <div className="room-grid modular-grid">
      {results.map(room => <RoomCard key={room.id} room={room} next={nextSlots.get(room.id)} event={occupancy.get(room.id)}
        now={now} onBook={() => book(room)} onSchedule={() => onSchedule(room.id, filters.freeAt ? filters.date : undefined)} />)}
    </div> : <div className="table-responsive" tabIndex={0} role="region" aria-label="Tabela učilnic">
      <table className="table app-table room-table">
        <thead><tr><th scope="col">Učilnica</th><th scope="col">Lokacija</th><th scope="col">Sedeži</th><th scope="col">Oprema</th>
          <th scope="col">Trenutni status</th><th scope="col">Naslednji prost termin</th><th scope="col">Dejanja</th></tr></thead>
        <tbody>{results.map(room => <tr key={room.id}>
          <td><div className="table-room"><RoomIcon type={room.tip} size={17} /><div><strong>{room.naziv}</strong><small>{typeLabels[room.tip]}</small></div></div></td>
          <td>Stavba {room.stavba}<small>{floorLabel(room.nadstropje)}</small></td>
          <td>{room.kapaciteta}</td><td><Equipment items={room.oprema} /></td>
          <td><Status event={occupancy.get(room.id)} /></td><td><NextSlot slot={nextSlots.get(room.id)} now={now} /></td>
          <td><div className="table-actions">
            <button type="button" className="icon-btn" title="Urnik" aria-label={`Urnik · ${room.naziv}`} onClick={() => onSchedule(room.id, filters.freeAt ? filters.date : undefined)}><CalendarDays size={18} /></button>
            <button type="button" className="btn btn-outline-secondary" onClick={() => book(room)} aria-label={`Rezerviraj ${room.naziv}`}>Rezerviraj</button>
          </div></td>
        </tr>)}</tbody>
      </table>
    </div>}
  </div>;
}
