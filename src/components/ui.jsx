import { useLayoutEffect, useRef } from 'react';
import {
  Accessibility, AlertCircle, CheckCircle2,
  FlaskConical, GraduationCap, Laptop, Monitor, Presentation, Projector,
  UsersRound, Video, Volume2, X,
} from 'lucide-react';
import { equipmentLabels } from '../data.js';
import { campusNow, formatDate } from '../utils/time.js';

export const roomIcons = {
  predavalnica: GraduationCap,
  racunalniska: Laptop,
  seminarska: UsersRound,
  laboratorij: FlaskConical,
};

const equipmentIcons = {
  tabla: Presentation, projektor: Projector, ozvocenje: Volume2, videokonferenca: Video,
  dostopno_gibalno_oviranim: Accessibility, racunalniki: Laptop, zaslon: Monitor,
  specializirana_oprema: FlaskConical,
};

export function RoomIcon({ type, size = 21 }) {
  const Icon = roomIcons[type];
  return <span aria-hidden="true" className="room-icon"><Icon size={size} /></span>;
}

export function Equipment({ items }) {
  return <ul className="equipment-list" aria-label="Oprema učilnice">
    {items.map(item => {
      const Icon = equipmentIcons[item];
      return <li key={item} title={equipmentLabels[item]}>
        <Icon size={14} aria-hidden="true" />
        <span>{equipmentLabels[item]}</span>
      </li>;
    })}
  </ul>;
}

export function Status({ event }) {
  const kind = event?.kind ?? 'free';
  const text = { free: 'Prosto', schedule: 'Zasedeno · urnik', reservation: 'Zasedeno · rezervacija' }[kind];
  return <span className={`status status-${kind}`} title={event?.title}>{text}</span>;
}

export function EmptyState({ title, description, children }) {
  return <div className="empty-state">
    <strong>{title}</strong>
    {description && <p>{description}</p>}
    {children}
  </div>;
}

export function PageIntro({ title, children, aside }) {
  return <header className="page-intro modular-grid">
    <div className="page-intro-copy"><h1>{title}</h1><p>{children}</p></div>
    {aside && <div className="page-intro-aside">{aside}</div>}
  </header>;
}

export function NextSlot({ slot, now }) {
  if (!slot) return <span>V 30 dneh ni prostega termina</span>;
  const date = slot.datum === campusNow(now).date ? 'Danes' : formatDate(slot.datum, { day: 'numeric', month: 'long' });
  return <span>{date} · {slot.zacetek}–{slot.konec}</span>;
}

export function Dialog({ title, subtitle, children, onClose, busy = false }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const element = ref.current;
    element.showModal();
    element.querySelector('[data-dialog-focus]')?.focus();
    return () => element.close();
  }, []);

  return <dialog ref={ref} className="app-dialog" aria-labelledby="dialog-title"
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
    onClick={event => {
      if (event.target === event.currentTarget && !busy) {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }
    }}>
    <div className="dialog-heading">
      <div>
        <h2 id="dialog-title">{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <button type="button" className="icon-btn dialog-close" onClick={onClose} disabled={busy} aria-label="Zapri"><X size={20} /></button>
    </div>
    {children}
  </dialog>;
}

export function Notice({ children, error = false }) {
  const Icon = error ? AlertCircle : CheckCircle2;
  return <div className={`inline-notice ${error ? 'notice-error' : 'notice-success'}`} role={error ? 'alert' : 'status'}>
    <Icon size={17} aria-hidden="true" /><div>{children}</div>
  </div>;
}
