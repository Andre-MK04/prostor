import { rooms, typeLabels } from '../data.js';
import { toTime } from '../utils/time.js';
import { calendarHours, calendarItems, EventBlock, FreeBlock, NowLine, percent } from './calendar.jsx';

export default function DayCalendar({ date, reservations, clock, onBook, onDetail, onRoom }) {
  return <div className="calendar-scroll day-scroll" tabIndex={0} role="region" aria-label="Dnevni urnik vseh učilnic">
    <div className="day-calendar">
      <div className="day-grid-row day-grid-head">
        <div className="day-room-label">Učilnica</div>
        <div className="day-time-labels">
          {calendarHours.map(hour => <time style={{ left: percent(hour) }} key={hour}>{toTime(hour)}</time>)}
        </div>
      </div>
      {rooms.map(room => {
        const { events, free, closed, laneCount } = calendarItems(room.id, date, reservations, clock);
        return <div key={room.id} className="day-grid-row">
          <button type="button" className="day-room-label day-room-button" onClick={() => onRoom(room.id)}
            title={`Tedenski urnik · ${room.naziv}`}>
            <span className="day-room-id"><strong>{room.id}</strong><small>Stavba {room.stavba}</small></span>
            <small>{typeLabels[room.tip]}</small>
          </button>
          <div className={`day-lane ${closed ? 'calendar-closed' : ''}`} style={{ minHeight: laneCount * 48 + 10 }}>
            {calendarHours.slice(1, -1).map(hour => <span className="hour-rule" style={{ left: percent(hour) }} key={hour} />)}
            {free.map(gap => <FreeBlock key={gap.start} gap={gap} room={room} date={date} onBook={onBook} />)}
            {events.map(term => <EventBlock key={term.id} term={term} room={room} date={date} onDetail={onDetail} />)}
            <NowLine clock={clock} date={date} />
          </div>
        </div>;
      })}
    </div>
  </div>;
}
