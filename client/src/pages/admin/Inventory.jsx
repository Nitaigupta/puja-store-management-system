import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';

function Row({ r, token, onSaved }) {
  const [v, setV] = useState({ quantity: r.quantity, reorderLevel: r.reorderLevel, price: r.price ?? '' });
  const [state, setState] = useState('');
  const dirty = +v.quantity !== r.quantity || +v.reorderLevel !== r.reorderLevel || String(v.price) !== String(r.price ?? '');
  async function save() {
    try { await api('/inventory', { method: 'PUT', token, body: { store: r.store._id, product: r.product._id, ...v } }); setState('Saved'); onSaved(); }
    catch (e) { setState(e.message); }
  }
  const low = r.quantity <= r.reorderLevel;
  return (
    <tr className={low ? 'lowrow' : ''}>
      <td>{r.product?.name}</td><td>{r.store?.name}</td><td>{r.state}</td>
      <td><input type="number" min="0" value={v.quantity} onChange={(e) => setV({ ...v, quantity: e.target.value })} aria-label="Quantity" /></td>
      <td><input type="number" min="0" value={v.reorderLevel} onChange={(e) => setV({ ...v, reorderLevel: e.target.value })} aria-label="Reorder level" /></td>
      <td><input type="number" min="0" placeholder={`₹${r.product?.price}`} value={v.price} onChange={(e) => setV({ ...v, price: e.target.value })} aria-label="Local price" /></td>
      <td><button className="btn ghost" disabled={!dirty} onClick={save}>Save</button> <span className="muted">{state}</span></td>
    </tr>
  );
}

export default function Inventory() {
  const { token } = useAuth();
  const [stores, setStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [data, setData] = useState({ items: [], pages: 1, total: 0 });
  const [f, setF] = useState({ state: '', store: '', low: '', q: '' });
  const [page, setPage] = useState(1);
  const [add, setAdd] = useState({ store: '', product: '', quantity: 0, reorderLevel: 10 });
  const [error, setError] = useState('');

  useEffect(() => {
    api('/stores', { token }).then(setStores).catch(() => {});
    api('/products?limit=48&sort=name').then((d) => setProducts(d.items)).catch(() => {});
  }, [token]);
  const load = () => api(`/inventory?${new URLSearchParams({ ...f, page })}`, { token }).then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [f, page, token]);

  const states = [...new Set(stores.map((s) => s.state))].sort();
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };
  async function addRow(e) {
    e.preventDefault(); setError('');
    try { await api('/inventory', { method: 'PUT', token, body: add }); load(); } catch (err) { setError(err.message); }
  }

  return (
    <>
      <div className="row filters">
        <input type="search" placeholder="Search product…" value={f.q} onChange={set('q')} aria-label="Search product" />
        {states.length > 1 && <select value={f.state} onChange={set('state')}><option value="">All states</option>{states.map((s) => <option key={s}>{s}</option>)}</select>}
        {stores.length > 1 && <select value={f.store} onChange={set('store')}><option value="">All stores</option>{stores.filter((s) => !f.state || s.state === f.state).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select>}
        <label className="row"><input type="checkbox" checked={f.low === '1'} onChange={(e) => { setF({ ...f, low: e.target.checked ? '1' : '' }); setPage(1); }} /> Low stock only</label>
      </div>
      {error && <p className="error">{error}</p>}
      <table>
        <thead><tr><th>Product</th><th>Store</th><th>State</th><th>Qty</th><th>Reorder at</th><th>Local price</th><th></th></tr></thead>
        <tbody>{data.items.map((r) => <Row key={`${r._id}-${r.updatedAt}`} r={r} token={token} onSaved={load} />)}</tbody>
      </table>
      <p className="muted">{data.total} rows</p>
      {data.pages > 1 && (
        <div className="pager">
          <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {data.pages}</span>
          <button className="btn ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
      <form className="panel row" onSubmit={addRow}>
        <strong>Stock a product in a store</strong>
        <select required value={add.store} onChange={(e) => setAdd({ ...add, store: e.target.value })}><option value="">Store…</option>{stores.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select>
        <select required value={add.product} onChange={(e) => setAdd({ ...add, product: e.target.value })}><option value="">Product…</option>{products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select>
        <input type="number" min="0" value={add.quantity} onChange={(e) => setAdd({ ...add, quantity: e.target.value })} aria-label="Quantity" />
        <input type="number" min="0" value={add.reorderLevel} onChange={(e) => setAdd({ ...add, reorderLevel: e.target.value })} aria-label="Reorder level" />
        <button className="btn">Save</button>
      </form>
    </>
  );
}
