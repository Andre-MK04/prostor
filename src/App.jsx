import { useEffect, useMemo, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import Header from './components/Header.jsx';
import Sidebar, { navigation } from './components/Sidebar.jsx';
import ReservationModal from './components/ReservationModal.jsx';
import Toast from './components/Toast.jsx';
import { Dialog, Notice } from './components/ui.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Rooms from './pages/Rooms.jsx';
import Schedule from './pages/Schedule.jsx';
import Reservations from './pages/Reservations.jsx';
import { useReservations } from './hooks/useReservations.js';
import { rooms, roomsById } from './data.js';
import { currentOccupancy } from './utils/availability.js';
import { formatDate, isDate } from './utils/time.js';

function getRoute() {
  const [page, option, date] = window.location.hash.slice(1).split('/');
  return {
    page: navigation.some(item => item.id === page) ? page : 'pregled',
    onlyFree: page === 'ucilnice' && option === 'proste',
    room: page === 'urnik' && roomsById.has(option) ? option : undefined,
    date: isDate(date) ? date : undefined,
  };
}

export default function App() {
  const { reservations, warning, save, remove } = useReservations();
  const [route, setRoute] = useState(getRoute);
  const [now, setNow] = useState(() => new Date());
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const [booking, setBooking] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    function routeChange() {
      setRoute(getRoute());
      setMenuOpen(false);
      window.scrollTo(0, 0);
    }
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener('hashchange', routeChange);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('hashchange', routeChange);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = event => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const occupancy = useMemo(() => {
    const result = new Map();
    for (const room of rooms) {
      const term = currentOccupancy(room.id, reservations, now);
      if (term) result.set(room.id, term);
    }
    return result;
  }, [reservations, now]);

  const onBook = (initial = {}) => setBooking(initial);
  const navigateRooms = onlyFree => { window.location.hash = onlyFree ? 'ucilnice/proste' : 'ucilnice'; };
  const navigateSchedule = (room, date) => { window.location.hash = `urnik/${room}${date ? `/${date}` : ''}`; };

  async function saveBooking(draft, id) {
    const result = await save(draft, id);
    if (result.ok) {
      setBooking(null);
      setToast({ text: id ? 'Spremembe rezervacije so shranjene.' : 'Rezervacija je uspešno ustvarjena.' });
    }
    return result;
  }

  async function confirmDelete() {
    if (deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError('');
    const result = await remove(deleting.id);
    if (result.ok) {
      setDeleting(null);
      setToast({ text: 'Rezervacija je izbrisana.' });
    } else {
      setDeleteError(result.message);
    }
    setDeleteBusy(false);
  }

  const pageProps = { reservations, now, occupancy, onBook };
  return <div className="app-shell">
    <a className="skip-link" href="#main-content" onClick={event => {
      event.preventDefault();
      document.getElementById('main-content').focus();
    }}>Preskoči na vsebino</a>
    <Sidebar page={route.page} open={menuOpen} onClose={() => {
      setMenuOpen(false);
      menuButton.current?.focus();
    }} onNavigate={() => {
      if (menuOpen) menuButton.current?.focus();
      setMenuOpen(false);
    }} />
    <div className="app-main">
      <Header label={navigation.find(item => item.id === route.page).label}
        menuOpen={menuOpen} menuButton={menuButton} onMenu={() => setMenuOpen(!menuOpen)} onBook={onBook} />
      <main id="main-content" tabIndex={-1}>
        {warning && <div className="storage-warning"><Notice error>{warning}</Notice></div>}
        {route.page === 'pregled' && <Dashboard {...pageProps} onRooms={navigateRooms} />}
        {route.page === 'ucilnice' && <Rooms {...pageProps} onlyFree={route.onlyFree}
          onClearOnlyFree={() => navigateRooms()} onSchedule={navigateSchedule} />}
        {route.page === 'urnik' && <Schedule key={`${route.room ?? ''}-${route.date ?? ''}`} {...pageProps} initialRoom={route.room} initialDate={route.date} />}
        {route.page === 'rezervacije' && <Reservations {...pageProps} onEdit={setBooking} onDelete={item => { setDeleteError(''); setDeleting(item); }} />}
      </main>
    </div>
    {booking && <ReservationModal initial={booking} reservations={reservations} now={now}
      onSave={saveBooking} onClose={() => setBooking(null)} />}
    {deleting && <Dialog title="Izbrišem rezervacijo?" onClose={() => setDeleting(null)} busy={deleteBusy}>
      <div className="dialog-body delete-body">
        <p>Potrdite izbris rezervacije <strong>{deleting.namen}</strong>.</p>
        <p>{roomsById.get(deleting.ucilnicaId).naziv} · {formatDate(deleting.datum)} · {deleting.zacetek}–{deleting.konec}</p>
        {deleteError && <Notice error>{deleteError}</Notice>}
      </div>
      <div className="dialog-footer">
        <button type="button" className="btn btn-outline-secondary" data-dialog-focus onClick={() => setDeleting(null)} disabled={deleteBusy}>Prekliči</button>
        <button type="button" className="btn btn-danger" onClick={confirmDelete} disabled={deleteBusy}>
          <Trash2 size={16} aria-hidden="true" />{deleteBusy ? 'Brisanje …' : 'Izbriši rezervacijo'}
        </button>
      </div>
    </Dialog>}
    <Toast message={toast} onClose={() => setToast(null)} />
  </div>;
}
