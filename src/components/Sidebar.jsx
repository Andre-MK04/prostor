import { useEffect, useRef } from 'react';
import { CalendarRange, DoorOpen, LayoutDashboard, Ticket, X } from 'lucide-react';
import { CLOSING_MINUTE, OPENING_MINUTE, shortBookingDays, toTime } from '../utils/time.js';

export const navigation = [
  { id: 'pregled', label: 'Pregled', icon: LayoutDashboard },
  { id: 'ucilnice', label: 'Učilnice', icon: DoorOpen },
  { id: 'urnik', label: 'Urnik', icon: CalendarRange },
  { id: 'rezervacije', label: 'Rezervacije', icon: Ticket },
];

export default function Sidebar({ page, onNavigate, open, onClose }) {
  const activeLink = useRef(null);
  useEffect(() => {
    if (open) activeLink.current?.focus();
  }, [open]);

  return <>
    {open && <button className="sidebar-backdrop" onClick={onClose} tabIndex={-1} aria-label="Zapri meni" />}
    <aside id="main-sidebar" className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand">
        <a href="#pregled" onClick={onNavigate} className="brand-link">
          <strong>prostor.</strong><small>Rezervacije učilnic</small>
        </a>
        <button className="icon-btn sidebar-close" onClick={onClose} aria-label="Zapri meni"><X size={20} /></button>
      </div>
      <nav aria-label="Glavna navigacija">
        {navigation.map(({ id, label, icon: Icon }) => <a key={id} href={`#${id}`}
          className={`nav-link ${page === id ? 'active' : ''}`} aria-current={page === id ? 'page' : undefined}
          ref={page === id ? activeLink : null} onClick={onNavigate}>
          <Icon size={16} aria-hidden="true" /><span>{label}</span>
        </a>)}
      </nav>
      <div className="sidebar-footer">
        <div className="section-label">Čas rezervacij</div>
        <div>{shortBookingDays} · {toTime(OPENING_MINUTE)}–{toTime(CLOSING_MINUTE)}</div>
      </div>
    </aside>
  </>;
}
