import { useEffect, useRef, useState } from 'react';
import { Clock3 } from 'lucide-react';
import { rooms, roomsById } from '../data.js';
import { checkAvailability, findNextSlot } from '../utils/availability.js';
import {
  campusNow, CLOSING_MINUTE, DEFAULT_DURATION, DURATIONS, formatDate, OPENING_MINUTE, toMinutes, toTime,
} from '../utils/time.js';
import { Dialog, Notice } from './ui.jsx';

export default function ReservationModal({ initial, reservations, now, onSave, onClose }) {
  const clock = campusNow(now);
  const [draft, setDraft] = useState(() => {
    const next = initial.ucilnicaId && !initial.datum
      ? findNextSlot(initial.ucilnicaId, reservations, { now, duration: initial.duration })
      : null;
    return {
      ucilnicaId: '', datum: clock.date, zacetek: '', konec: '', namen: '', rezervant: '',
      ...initial, ...next,
    };
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const errorTarget = useRef(null);
  useEffect(() => {
    if (error) errorTarget.current?.focus();
  }, [error]);
  const editing = Boolean(initial.id);
  const start = toMinutes(draft.zacetek);
  const end = toMinutes(draft.konec);
  const duration = end - start;
  const preferredDuration = duration > 0 ? duration : initial.duration ?? DEFAULT_DURATION;
  const completeSlot = draft.ucilnicaId && draft.datum && draft.zacetek && draft.konec;
  const availability = checkAvailability(draft, reservations, { now, excludeId: initial.id });
  const suggest = draft.ucilnicaId && (!completeSlot || ['conflict', 'past', 'hours'].includes(availability.code));
  const alternative = suggest ? findNextSlot(draft.ucilnicaId, reservations, {
    now, duration: preferredDuration, fromDate: draft.datum, fromTime: draft.zacetek, excludeId: initial.id,
  }) : null;

  function update(patch) {
    setDraft(current => ({ ...current, ...patch }));
    setError('');
  }

  function chooseRoom(ucilnicaId) {
    if (!draft.zacetek && ucilnicaId) {
      const next = findNextSlot(ucilnicaId, reservations, { now, fromDate: draft.datum, duration: preferredDuration });
      update(next ?? { ucilnicaId });
      return;
    }
    update({ ucilnicaId });
  }

  function setStart(zacetek) {
    const minute = toMinutes(zacetek);
    update({
      zacetek,
      konec: Number.isFinite(minute) && minute + preferredDuration < 24 * 60 ? toTime(minute + preferredDuration) : '',
    });
  }

  function setDuration(value) {
    if (Number.isFinite(start)) {
      update({ konec: start + value < 24 * 60 ? toTime(start + value) : '' });
      return;
    }
    update({ zacetek: toTime(OPENING_MINUTE), konec: toTime(OPENING_MINUTE + value) });
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    const result = await onSave(draft, initial.id);
    if (!result.ok) {
      setError(result.message);
      setBusy(false);
    }
  }

  return <Dialog title={editing ? 'Uredi rezervacijo' : 'Nova rezervacija'} onClose={onClose} busy={busy}>
    <form noValidate onSubmit={submit}>
      <div className="dialog-body reservation-form">
        {error && error !== availability.message && <div ref={errorTarget} tabIndex={-1}>
          <Notice error>{error}</Notice>
        </div>}
        <fieldset className="form-section" disabled={busy}>
          <legend className="section-label">Termin</legend>
          <div className="form-grid">
            <label>Učilnica<select className="form-select" data-dialog-focus required value={draft.ucilnicaId} onChange={event => chooseRoom(event.target.value)}>
              <option value="">Izberite učilnico</option>
              {rooms.map(room => <option value={room.id} key={room.id}>{room.naziv} · stavba {room.stavba}</option>)}
            </select></label>
            <label>Datum<input className="form-control" type="date" min={clock.date} required value={draft.datum} onInput={event => update({ datum: event.target.value })} /></label>
            <label>Začetni čas<input className="form-control" type="time" min={toTime(OPENING_MINUTE)} max={toTime(CLOSING_MINUTE)}
              required value={draft.zacetek} onInput={event => setStart(event.target.value)} /></label>
            <label>Končni čas<input className="form-control" type="time" min={toTime(OPENING_MINUTE)} max={toTime(CLOSING_MINUTE)}
              required value={draft.konec} onInput={event => update({ konec: event.target.value })} /></label>
            <div className="form-wide duration-choices" role="group" aria-label="Trajanje rezervacije">
              {DURATIONS.map(value => <button key={value} type="button" className={duration === value ? 'chosen' : ''}
                aria-pressed={duration === value} onClick={() => setDuration(value)}>{value} min</button>)}
            </div>
            {completeSlot && <div className="form-wide" ref={error === availability.message ? errorTarget : null} tabIndex={-1}>
              {availability.ok
                ? <Notice><strong>Termin je prost</strong></Notice>
                : <Notice error>{availability.message}</Notice>}
            </div>}
            {suggest && <div className="form-wide">
              {alternative
                ? <button type="button" className="suggestion" onClick={() => update(alternative)}>
                  <Clock3 size={17} aria-hidden="true" /><span><strong>Izberi naslednji prost termin</strong>
                    <small>{formatDate(alternative.datum)} · {alternative.zacetek}–{alternative.konec}</small></span>
                </button>
                : <p className="field-note">Za izbrano trajanje v naslednjih 30 dneh ni prostega termina.</p>}
            </div>}
          </div>
        </fieldset>
        <fieldset className="form-section" disabled={busy}>
          <legend className="section-label">Podatki o rezervaciji</legend>
          <div className="form-grid">
            <label>Namen rezervacije<input className="form-control" type="text" required maxLength={120}
              placeholder="Npr. projektno srečanje" value={draft.namen} onChange={event => update({ namen: event.target.value })} /></label>
            <label>Ime rezervanta<input className="form-control" type="text" required maxLength={100}
              autoComplete="name" placeholder="Ime in priimek" value={draft.rezervant} onChange={event => update({ rezervant: event.target.value })} /></label>
          </div>
        </fieldset>
        {completeSlot && duration > 0 && availability.ok && <dl className="booking-summary">
          <div><dt className="section-label">Učilnica</dt><dd>{roomsById.get(draft.ucilnicaId).naziv}</dd></div>
          <div><dt className="section-label">Datum</dt><dd>{formatDate(draft.datum)}</dd></div>
          <div><dt className="section-label">Čas</dt><dd>{draft.zacetek}–{draft.konec}</dd></div>
          <div><dt className="section-label">Trajanje</dt><dd>{duration} min</dd></div>
        </dl>}
      </div>
      <footer className="dialog-footer">
        <button type="button" className="btn btn-outline-secondary" disabled={busy} onClick={onClose}>Prekliči</button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Shranjevanje …' : editing ? 'Shrani spremembe' : 'Potrdi rezervacijo'}
        </button>
      </footer>
    </form>
  </Dialog>;
}
