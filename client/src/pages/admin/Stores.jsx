import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';

const ZONES = ['North', 'South', 'East', 'West', 'Central', 'North-East'];
const empty = { name: '', code: '', state: '', zone: 'North', city: '', address: '', pincodePrefixes: '', active: true };

export default function Stores() {
  const { token } = useAuth();
  const [stores, setStores] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const load = () => api('/stores', { token }).then(setStores).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [token]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault(); setError('');
    const body = { ...form, pincodePrefixes: String(form.pincodePrefixes).split(',').map((s) => s.trim()).filter(Boolean) };
    try {
      if (editing) await api(`/stores/${editing}`, { method: 'PUT', token, body });
      else await api('/stores', { method: 'POST', token, body });
      setForm(empty); setEditing(null); load();
    } catch (err) { setError(err.message); }
  }
  function edit(s) { setEditing(s._id); setForm({ ...s, pincodePrefixes: s.pincodePrefixes.join(', ') }); window.scrollTo(0, 0); }
  async function toggle(s) { try { await api(`/stores/${s._id}`, { method: 'PUT', token, body: { active: !s.active } }); load(); } catch (e) { setError(e.message); } }

  return (
    <>
      {error && <p className="error">{error}</p>}
      <form className="form grid2" onSubmit={save}>
        <h2 className="span2">{editing ? 'Edit store' : 'Add a store'}</h2>
        <label>Name<input required value={form.name} onChange={set('name')} /></label>
        <label>Code<input required value={form.code} onChange={set('code')} /></label>
        <label>State<input required value={form.state} onChange={set('state')} /></label>
        <label>Zone<select value={form.zone} onChange={set('zone')}>{ZONES.map((z) => <option key={z}>{z}</option>)}</select></label>
        <label>City<input required value={form.city} onChange={set('city')} /></label>
        <label>Pincode prefixes served (first 3 digits, comma separated)<input required placeholder="226, 227" value={form.pincodePrefixes} onChange={set('pincodePrefixes')} /></label>
        <label className="span2">Address<input value={form.address} onChange={set('address')} /></label>
        <div className="span2 row">
          <button className="btn">{editing ? 'Save changes' : 'Add store'}</button>
          {editing && <button type="button" className="btn ghost" onClick={() => { setEditing(null); setForm(empty); }}>Cancel</button>}
        </div>
      </form>
      <table>
        <thead><tr><th>Store</th><th>Code</th><th>State</th><th>Zone</th><th>Serves</th><th>Status</th><th></th></tr></thead>
        <tbody>{stores.map((s) => (
          <tr key={s._id}><td>{s.name}</td><td>{s.code}</td><td>{s.state}</td><td>{s.zone}</td><td>{s.pincodePrefixes.join(', ')}</td><td>{s.active ? 'Active' : 'Paused'}</td>
            <td className="row"><button className="btn ghost" onClick={() => edit(s)}>Edit</button><button className="btn ghost" onClick={() => toggle(s)}>{s.active ? 'Pause' : 'Activate'}</button></td></tr>
        ))}</tbody>
      </table>
    </>
  );
}
