import { useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { rooms, roomsById, searchText } from '../data.js';
import { byStart, campusNow, formatDate, hasEnded } from '../utils/time.js';
import { EmptyState, PageIntro, RoomIcon } from '../components/ui.jsx';

export default function Reservations({ reservations, now, onBook, onEdit, onDelete }) {
  const [query, setQuery] = useState('');
  const [period, setPeriod] = useState('all');
  const [room, setRoom] = useState('');
  const [sort, setSort] = useState('desc');

  const clock = campusNow(now);
  const results = useMemo(() => {
    const term = searchText(query);
    return reservations.filter(item => {
      const roomName = roomsById.get(item.ucilnicaId).naziv;
      if (term && !searchText(`${item.namen} ${item.rezervant} ${roomName}`).includes(term)) return false;
      if (room && room !== item.ucilnicaId) return false;
      if (period === 'all') return true;
      return hasEnded(item, clock) === (period === 'past');
    }).sort((a, b) => sort === 'asc' ? byStart(a, b) : byStart(b, a));
  }, [reservations, query, room, period, sort, clock.date, clock.minute]);

  function reset() {
    setQuery('');
    setPeriod('all');
    setRoom('');
    setSort('desc');
  }

  return <div className="page-content">
    <PageIntro title="Rezervacije">Preglejte in upravljajte termine, shranjene v tem brskalniku.</PageIntro>
    <section className="reservation-panel" aria-label="Seznam rezervacij">
      <div className="reservation-controls">
        <div className="segmented" role="group" aria-label="Obdobje rezervacij">
          {[['all', 'Vse'], ['upcoming', 'Prihajajoče'], ['past', 'Pretekle']].map(([value, name]) =>
            <button type="button" key={value} className={period === value ? 'selected' : ''}
              aria-pressed={period === value} onClick={() => setPeriod(value)}>{name}</button>)}
        </div>
        <div className="reservation-filters">
          <label className="search-field">
            <Search size={17} aria-hidden="true" />
            <input className="form-control" type="search" value={query} onChange={event => setQuery(event.target.value)}
              placeholder="Išči rezervacije …" aria-label="Išči po namenu, rezervantu ali učilnici" />
          </label>
          <label><span className="visually-hidden">Filtriraj po učilnici</span>
            <select className="form-select" value={room} onChange={event => setRoom(event.target.value)}>
              <option value="">Vse učilnice</option>
              {rooms.map(item => <option key={item.id} value={item.id}>{item.naziv}</option>)}
            </select>
          </label>
          <label><span className="visually-hidden">Razvrsti po datumu</span>
            <select className="form-select" value={sort} onChange={event => setSort(event.target.value)}>
              <option value="desc">Najnovejši datum</option><option value="asc">Najstarejši datum</option>
            </select>
          </label>
        </div>
      </div>
      <div className="reservation-count section-label" aria-live="polite">Rezultati ({results.length})</div>
      {results.length === 0 ? reservations.length === 0
        ? <EmptyState title="Ni shranjenih rezervacij" description="Izberite učilnico in določite svoj prvi termin.">
          <button type="button" className="btn btn-primary" onClick={() => onBook()}>Nova rezervacija</button>
        </EmptyState>
        : <EmptyState title="Ni zadetkov" description="Poskusite z drugim iskalnim nizom ali spremenite filtre.">
          <button type="button" className="btn btn-outline-secondary" onClick={reset}>Ponastavi filtre</button>
        </EmptyState>
      : <div className="table-responsive" tabIndex={0} role="region" aria-label="Tabela rezervacij">
        <table className="table app-table reservation-table">
          <thead><tr><th scope="col">Namen</th><th scope="col">Učilnica</th><th scope="col">Termin</th>
            <th scope="col">Rezervant</th><th scope="col">Status</th><th scope="col">Dejanja</th></tr></thead>
          <tbody>{results.map(item => {
            const classroom = roomsById.get(item.ucilnicaId);
            const past = hasEnded(item, clock);
            return <tr key={item.id}>
              <td><strong>{item.namen}</strong></td>
              <td><div className="table-room"><RoomIcon type={classroom.tip} size={16} /><div>{classroom.naziv}<small>Stavba {classroom.stavba}</small></div></div></td>
              <td className="reservation-date"><strong>{formatDate(item.datum)}</strong><small>{item.zacetek}–{item.konec}</small></td>
              <td>{item.rezervant}</td>
              <td><span className={`status status-${past ? 'schedule' : 'reservation'}`}>
                {past ? 'Pretekla' : 'Prihajajoča'}
              </span></td>
              <td><div className="table-actions">
                <button type="button" className="icon-btn" onClick={() => onEdit(item)} title="Uredi" aria-label={`Uredi rezervacijo ${item.namen}`}><Pencil size={17} /></button>
                <button type="button" className="icon-btn delete-icon" onClick={() => onDelete(item)} title="Izbriši" aria-label={`Izbriši rezervacijo ${item.namen}`}><Trash2 size={17} /></button>
              </div></td>
            </tr>;
          })}</tbody>
        </table>
      </div>}
    </section>
  </div>;
}
