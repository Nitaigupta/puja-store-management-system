import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export default function LocationBar() {
  const { store, pincode, choose } = useStore();
  const { pathname } = useLocation();
  const [pin, setPin] = useState(pincode);
  const [editing, setEditing] = useState(!store);
  const [error, setError] = useState('');
  if (pathname.startsWith('/admin')) return null;

  async function submit(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) return setError('Enter a 6-digit pincode');
    try { if ((await choose(pin)) !== false) { setEditing(false); setError(''); } } catch (err) { setError(err.message); }
  }
  return (
    <div className="locbar">
      {editing ? (
        <form onSubmit={submit} className="row">
          <label htmlFor="pin">Deliver to pincode</label>
          <input id="pin" inputMode="numeric" maxLength={6} placeholder="e.g. 226001" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
          <button className="btn">Check</button>
          {store && <button type="button" className="btn ghost" onClick={() => setEditing(false)}>Cancel</button>}
          {error && <span className="error">{error}</span>}
        </form>
      ) : (
        <span>Delivering to <strong>{pincode}</strong> from <strong>{store.name}, {store.state}</strong> · <button className="link" onClick={() => setEditing(true)}>Change</button></span>
      )}
    </div>
  );
}
