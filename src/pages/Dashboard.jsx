import { ArrowUpRight, Plus } from 'lucide-react';
import { buildings, rooms, roomsById, typeLabels } from '../data.js';
import { byStart, campusNow, capitalize, formatDate, hasEnded, toTime } from '../utils/time.js';
import { EmptyState, PageIntro, Status } from '../components/ui.jsx';

export default function Dashboard({ reservations, now, occupancy, onBook, onRooms }) {
  const clock = campusNow(now);
  const free = rooms.filter(room => !occupancy.get(room.id));
  const todayCount = reservations.filter(item => item.datum === clock.date).length;
  const upcoming = reservations.filter(item => !hasEnded(item, clock)).sort(byStart);
  const stats = [
    { label: 'Vse učilnice', value: rooms.length, text: `${buildings.length} fakultetne stavbe` },
    { label: 'Trenutno proste', value: free.length, text: 'Na voljo v tem trenutku' },
    { label: 'Trenutno zasedene', value: rooms.length - free.length, text: 'Urnik in rezervacije' },
    { label: 'Današnje rezervacije', value: todayCount, text: 'Uporabniški termini' },
  ];

  return <div className="page-content dashboard">
    <PageIntro title="Pregled rezervacij" aside={
      <div className="dashboard-date">
        <time dateTime={clock.date}>{capitalize(formatDate(clock.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</time>
        <span className="section-label">Stanje ob {toTime(clock.minute)}</span>
      </div>
    }>Razpoložljivost fakultetnih učilnic in prihajajoče rezervacije.</PageIntro>

    <section className="stats-grid modular-grid" aria-label="Statistika učilnic in rezervacij">
      {stats.map(({ label, value, text }) => <dl className="stat-block" key={label}>
        <dt className="section-label">{label}</dt>
        <dd className="stat-value">{value}</dd>
        <dd className="stat-note">{text}</dd>
      </dl>)}
    </section>

    <div className="dashboard-grid modular-grid">
      <section className="dashboard-availability" aria-labelledby="free-heading">
        <header className="panel-heading">
          <h2 id="free-heading">Trenutno proste učilnice</h2>
          <button type="button" className="btn btn-quiet text-link" onClick={() => onRooms()}>Vse učilnice <ArrowUpRight size={14} aria-hidden="true" /></button>
        </header>
        {free.length === 0
          ? <EmptyState title="Trenutno ni prostih učilnic" />
          : <>
            <div className="availability-list-heading section-label" aria-hidden="true">
              <span>Učilnica</span><span>Stavba</span><span>Sedeži</span><span>Status</span><span />
            </div>
            <ul className="dashboard-room-list">
              {free.slice(0, 5).map(room => <li key={room.id}>
                <div className="dashboard-room-title"><strong>{room.id}</strong><small>{typeLabels[room.tip]}</small></div>
                <span className="row-building"><span className="visually-hidden">Stavba </span>{room.stavba}</span>
                <span className="row-capacity" title={`Kapaciteta ${room.kapaciteta} oseb`}><span className="visually-hidden">Sedeži </span>{room.kapaciteta}</span>
                <Status />
                <button type="button" className="icon-btn row-book" onClick={() => onBook({ ucilnicaId: room.id })}
                  aria-label={`Rezerviraj ${room.naziv}`} title="Rezerviraj"><Plus size={18} /></button>
              </li>)}
            </ul>
          </>}
        {free.length > 5 && <div className="panel-footer">
          <button type="button" className="btn btn-quiet text-link" onClick={() => onRooms(true)}>Prikaži vse proste učilnice ({free.length}) <ArrowUpRight size={14} aria-hidden="true" /></button>
        </div>}
      </section>

      <div className="dashboard-side">
        <section className="building-panel" aria-labelledby="building-heading">
          <header className="panel-heading"><h2 id="building-heading">Po stavbah</h2><span className="section-label">Proste / vse</span></header>
          <ul className="building-list">
            {buildings.map(building => {
              const total = rooms.filter(room => room.stavba === building).length;
              const count = free.filter(room => room.stavba === building).length;
              return <li key={building}>
                <strong>Stavba {building}</strong>
                <span className="building-track" aria-hidden="true"><span style={{ width: `${count / total * 100}%` }} /></span>
                <span aria-label={`${count} od ${total} učilnic je prostih`}>{count} / {total}</span>
              </li>;
            })}
          </ul>
        </section>

        <section className="upcoming-panel" aria-labelledby="upcoming-heading">
          <header className="panel-heading">
            <h2 id="upcoming-heading">Prihajajoče rezervacije</h2>
            <a className="btn btn-quiet text-link" href="#rezervacije">Vse rezervacije <ArrowUpRight size={14} aria-hidden="true" /></a>
          </header>
          {upcoming.length === 0
            ? <EmptyState title="Ni prihajajočih rezervacij" />
            : <ul className="upcoming-list">
              {upcoming.slice(0, 5).map(item => <li key={item.id}>
                <div><strong>{item.namen}</strong><small>{roomsById.get(item.ucilnicaId).naziv} · {item.rezervant}</small></div>
                <div className="upcoming-time">
                  <time dateTime={item.datum}>{formatDate(item.datum, { day: 'numeric', month: 'short' })}</time>
                  <small>{item.zacetek}–{item.konec}</small>
                </div>
              </li>)}
            </ul>}
        </section>
      </div>
    </div>
  </div>;
}
