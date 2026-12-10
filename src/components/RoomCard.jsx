import { CalendarDays, Plus } from 'lucide-react';
import { floorLabel, typeLabels } from '../data.js';
import { Equipment, NextSlot, Status } from './ui.jsx';

export default function RoomCard({ room, event, next, now, onBook, onSchedule }) {
  return <article className="room-card">
    <div className="room-card-top">
      <h2 aria-label={room.naziv}>{room.id}</h2><Status event={event} />
    </div>
    <p className="room-type">{typeLabels[room.tip]}</p>
    <dl className="room-meta">
      <div><dt className="section-label">Lokacija</dt><dd>Stavba {room.stavba} · {floorLabel(room.nadstropje)}</dd></div>
      <div><dt className="section-label">Sedeži</dt><dd>{room.kapaciteta}</dd></div>
    </dl>
    <Equipment items={room.oprema} />
    <div className="room-next">
      <span className="section-label">Naslednji prost termin</span>
      <NextSlot slot={next} now={now} />
    </div>
    <div className="room-card-actions">
      <button className="btn btn-outline-secondary" type="button" onClick={onSchedule} aria-label={`Urnik · ${room.naziv}`}>
        <CalendarDays size={15} aria-hidden="true" /> Urnik
      </button>
      <button className="btn btn-primary" type="button" onClick={onBook} aria-label={`Rezerviraj ${room.naziv}`}>
        <Plus size={16} aria-hidden="true" /> Rezerviraj
      </button>
    </div>
  </article>;
}
