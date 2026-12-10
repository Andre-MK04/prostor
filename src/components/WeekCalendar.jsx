import { addDays, BOOKING_DAYS, capitalize, formatDate, mondayOf, toTime } from '../utils/time.js';
import { calendarHours, calendarItems, EventBlock, FreeBlock, NowLine, percent } from './calendar.jsx';

export default function WeekCalendar({ date, room, reservations, clock, onBook, onDetail }) {
  const dates = BOOKING_DAYS.map(day => addDays(mondayOf(date), day - 1));
  return <div className="calendar-scroll week-scroll" tabIndex={0} role="region" aria-label={`Tedenski urnik · ${room.naziv}`}>
    <div className="week-calendar" style={{ '--week-columns': dates.length }}>
      <div className="week-grid week-head">
        <div className="week-time-zone" aria-label="Časovni pas Evropa Ljubljana">Čas</div>
        {dates.map(day => <div key={day} className={`week-day-label ${day === clock.date ? 'week-today' : ''}`} aria-current={day === clock.date ? 'date' : undefined}>
          <span>{capitalize(formatDate(day, { weekday: 'long' }))}</span><strong>{formatDate(day, { day: 'numeric', month: 'numeric' })}</strong>
        </div>)}
      </div>
      <div className="week-grid week-body">
        <div className="week-time-labels">
          {calendarHours.map(hour => <time style={{ top: percent(hour) }} key={hour}>{toTime(hour)}</time>)}
        </div>
        {dates.map(day => {
          const { free, events } = calendarItems(room.id, day, reservations, clock);
          return <div key={day} className="week-lane">
            {calendarHours.slice(1, -1).map(hour => <span className="hour-rule" style={{ top: percent(hour) }} key={hour} />)}
            {free.map(gap => <FreeBlock key={gap.start} gap={gap} room={room} date={day} vertical onBook={onBook} />)}
            {events.map(term => <EventBlock key={term.id} term={term} room={room} date={day} vertical onDetail={onDetail} />)}
            <NowLine clock={clock} date={day} vertical />
          </div>;
        })}
      </div>
    </div>
  </div>;
}
