import { Menu, Plus } from 'lucide-react';

export default function Header({ label, menuOpen, menuButton, onMenu, onBook }) {
  return <header className="topbar">
    <div className="topbar-label">
      <button className="icon-btn mobile-menu" ref={menuButton} aria-label="Odpri meni" aria-expanded={menuOpen}
        aria-controls="main-sidebar" onClick={onMenu}><Menu size={21} /></button>
      <span className="section-label">{label}</span>
    </div>
    <button type="button" className="btn btn-primary" onClick={() => onBook()}>
      <Plus size={17} aria-hidden="true" /> Nova rezervacija
    </button>
  </header>;
}
