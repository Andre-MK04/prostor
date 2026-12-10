import { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { buildings, equipment, equipmentLabels, floorLabel, floors, roomTypes, typeLabels } from '../data.js';
import { DURATIONS, OPENING_MINUTE, toTime } from '../utils/time.js';

export const initialRoomFilters = {
  query: '', capacity: '', type: '', building: '', floor: '', equipment: '',
  freeAt: false, date: '', time: toTime(OPENING_MINUTE),
};

export default function RoomFilters({ filters, onChange, onReset, duration, onDuration, today }) {
  const [expanded, setExpanded] = useState(false);
  const update = event => {
    const { name, type, value, checked } = event.target;
    onChange({ ...filters, [name]: type === 'checkbox' ? checked : value });
  };

  return <section className="room-filters modular-grid" aria-labelledby="room-filter-heading">
    <header className="filter-heading">
      <h2 id="room-filter-heading">Filtri učilnic</h2>
      <button type="button" className="btn btn-quiet filter-reset" onClick={onReset}><X size={15} aria-hidden="true" /> Ponastavi</button>
    </header>
    <div className="filter-search">
      <label className="room-search-label">
        <span>Iskanje</span>
        <span className="search-field">
          <Search size={16} aria-hidden="true" />
          <input className="form-control" type="search" name="query" value={filters.query} onChange={update}
            aria-label="Iskanje po nazivu ali oznaki" placeholder="Naziv ali oznaka" />
        </span>
      </label>
      <button type="button" className="btn btn-outline-secondary mobile-filters-button"
        aria-expanded={expanded} aria-controls="more-room-filters" onClick={() => setExpanded(!expanded)}>
        <SlidersHorizontal size={17} aria-hidden="true" /> Filtri
      </button>
    </div>
    <div id="more-room-filters" className={`more-room-filters ${expanded ? 'filters-expanded' : ''}`}>
      <div className="filter-options">
        <label>Najmanj sedežev<input className="form-control" name="capacity" type="number" min="1"
          placeholder="Katerakoli" value={filters.capacity} onChange={update} /></label>
        <label>Tip učilnice<select className="form-select" name="type" value={filters.type} onChange={update}>
          <option value="">Vsi tipi</option>
          {roomTypes.map(type => <option value={type} key={type}>{typeLabels[type]}</option>)}
        </select></label>
        <label>Stavba<select className="form-select" name="building" value={filters.building} onChange={update}>
          <option value="">Vse stavbe</option>
          {buildings.map(building => <option key={building} value={building}>Stavba {building}</option>)}
        </select></label>
        <label>Nadstropje<select className="form-select" name="floor" value={filters.floor} onChange={update}>
          <option value="">Vsa nadstropja</option>
          {floors.map(floor => <option key={floor} value={floor}>{floorLabel(floor)}</option>)}
        </select></label>
        <label>Oprema<select className="form-select" name="equipment" value={filters.equipment} onChange={update}>
          <option value="">Vsa oprema</option>
          {equipment.map(item => <option key={item} value={item}>{equipmentLabels[item]}</option>)}
        </select></label>
      </div>
      <div className="availability-filters">
        <label className="form-check">
          <input className="form-check-input" type="checkbox" name="freeAt" checked={filters.freeAt} onChange={update} />
          <span>Proste na izbrani termin</span>
        </label>
        {filters.freeAt && <>
          <label>Datum<input className="form-control" name="date" type="date" min={today} value={filters.date || today} onInput={update} /></label>
          <label>Začetek<input className="form-control" name="time" type="time" value={filters.time} onInput={update} /></label>
        </>}
        <label className="duration-filter">Trajanje termina<select className="form-select" value={duration} onChange={event => onDuration(Number(event.target.value))}>
          {DURATIONS.map(value => <option key={value} value={value}>{value} min</option>)}
        </select></label>
      </div>
    </div>
  </section>;
}
