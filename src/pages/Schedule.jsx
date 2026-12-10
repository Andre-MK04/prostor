import { useState } from 'react';
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react';
import { rooms, roomsById } from '../data.js';
import {
  addDays, BOOKING_DAYS, campusNow, capitalize, formatDate, isDate, mondayOf, toTime, weekday,
} from '../utils/time.js';
import { Dialog, PageIntro } from '../components/ui.jsx';
import DayCalendar from '../components/DayCalendar.jsx';
import WeekCalendar from '../components/WeekCalendar.jsx';

export default function Schedule({ reservations, now, initialRoom, initialDate, onBook }) {
  const clock = campusNow(now);
  const [roomId, setRoomId] = useState(initialRoom || rooms[0].id);
  const [date, setDate] = useState(initialDate || clock.date);
  const [view, setView] = useState(initialRoom ? 'week' : 'day');
  const [detail, setDetail] = useState(null);
  const weekly = view === 'week';
  const displayDate = weekly
    ? `${formatDate(mondayOf(date), { day: 'numeric', month: 'short' })} – ${formatDate(addDays(mondayOf(date), 6))}`
    : capitalize(formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  const shift = direction => setDate(current => addDays(current, direction * (weekly ? 7 : 1)));
  const bookingProps = { date, reservations, clock, onBook, onDetail: setDetail };
  const showsToday = weekly
    ? mondayOf(date) === mondayOf(clock.date) && BOOKING_DAYS.includes(weekday(clock.date))
    : date === clock.date;

  return <div className="page-content schedule-page">
    <PageIntro title="Urnik učilnic">Preglejte fakultetni urnik in rezervirajte proste časovne intervale.</PageIntro>
    <section className="schedule-panel" aria-label="Koledar učilnic">
      <div className="schedule-controls">
        <div className="schedule-nav">
          <div className="calendar-arrows">
            <button type="button" className="icon-btn" onClick={() => shift(-1)} aria-label={weekly ? 'Prejšnji teden' : 'Prejšnji dan'}><ChevronLeft size={20} /></button>
            <button type="button" className="icon-btn" onClick={() => shift(1)} aria-label={weekly ? 'Naslednji teden' : 'Naslednji dan'}><ChevronRight size={20} /></button>
          </div>
          <button type="button" className="btn btn-outline-secondary" onClick={() => setDate(clock.date)}>Danes</button>
          <label className="schedule-date">
            <span className="visually-hidden">Izberi datum</span>
            <input className="form-control" type="date" value={date}
              onInput={event => { if (isDate(event.target.value)) setDate(event.target.value); }} />
          </label>
        </div>
        <div className="segmented" role="group" aria-label="Pogled koledarja">
          <button type="button" className={!weekly ? 'selected' : ''} aria-pressed={!weekly} onClick={() => setView('day')}>
            <CalendarDays size={16} aria-hidden="true" /> Dan
          </button>
          <button type="button" className={weekly ? 'selected' : ''} aria-pressed={weekly} onClick={() => setView('week')}>
            <CalendarRange size={16} aria-hidden="true" /> Teden
          </button>
        </div>
      </div>
      <div className="calendar-caption">
        <h2 aria-live="polite">{displayDate}</h2>
        {weekly && <label className="week-room-select"><span>Učilnica</span>
          <select className="form-select" value={roomId} onChange={event => setRoomId(event.target.value)}>
            {rooms.map(room => <option value={room.id} key={room.id}>{room.naziv}</option>)}
          </select>
        </label>}
      </div>
      <div className="calendar-legend">
        <span className="legend-free">Prosto</span>
        <span className="legend-schedule">Fakultetni urnik</span>
        <span className="legend-reservation">Rezervacija</span>
        {showsToday && <span className="legend-now">Zdaj · {toTime(clock.minute)}</span>}
      </div>
      {!weekly && !BOOKING_DAYS.includes(weekday(date)) &&
        <p className="calendar-closed-note">Na ta dan rezervacije niso na voljo.</p>}
      {weekly
        ? <WeekCalendar {...bookingProps} room={roomsById.get(roomId)} />
        : <DayCalendar {...bookingProps} onRoom={id => { setRoomId(id); setView('week'); }} />}
    </section>
    {detail && <Dialog title={detail.term.title} subtitle={detail.term.kind === 'schedule' ? 'Fakultetni urnik' : 'Uporabniška rezervacija'}
      onClose={() => setDetail(null)}>
      <dl className="dialog-body detail-list">
        <dt>Učilnica</dt><dd>{detail.room.naziv} · stavba {detail.room.stavba}</dd>
        <dt>Datum</dt><dd>{formatDate(detail.date)}</dd>
        <dt>Čas</dt><dd>{detail.term.zacetek}–{detail.term.konec}</dd>
        {detail.term.kind === 'schedule'
          ? <><dt>Vrsta</dt><dd>{capitalize(detail.term.vrsta)}</dd><dt>Skupina</dt><dd>{detail.term.skupina}</dd></>
          : <><dt>Rezervant</dt><dd>{detail.term.rezervant}</dd></>}
      </dl>
      <div className="dialog-footer"><button className="btn btn-primary" onClick={() => setDetail(null)}>Zapri podrobnosti</button></div>
    </Dialog>}
  </div>;
}
