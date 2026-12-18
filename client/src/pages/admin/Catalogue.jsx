import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';

const empty = { name: '', category: '', price: '', unit: 'piece', image: '', description: '' };

export default function Catalogue() {
  const { token } = useAuth();
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const load = () => api('/products?limit=48&sort=name').then((d) => setProducts(d.items)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault(); setError('');
    const body = { ...form, price: +form.price };
    try {
      if (editing) await api(`/products/${editing}`, { method: 'PUT', token, body });
      else await api('/products', { method: 'POST', token, body });
      setForm(empty); setEditing(null); load();
    } catch (err) { setError(err.message); }
  }
  function edit(p) { setEditing(p._id); setForm({ name: p.name, category: p.category, price: p.price, unit: p.unit, image: p.image, description: p.description }); window.scrollTo(0, 0); }
  async function del(p) {
    if (!window.confirm(`Delete "${p.name}" from the catalogue? It will be removed from every store.`)) return;
    try { await api(`/products/${p._id}`, { method: 'DELETE', token }); load(); } catch (err) { setError(err.message); }
  }
  return (
    <>
      <p className="muted">The catalogue is shared by all stores. Use Inventory to set stock for each store.</p>
      {error && <p className="error">{error}</p>}
      <form className="form grid2" onSubmit={save}>
        <h2 className="span2">{editing ? 'Edit product' : 'Add a product'}</h2>
        <label>Name<input required value={form.name} onChange={set('name')} /></label>
        <label>Category<input required value={form.category} onChange={set('category')} /></label>
        <label>Base price (₹)<input type="number" min="0" required value={form.price} onChange={set('price')} /></label>
        <label>Unit<input value={form.unit} onChange={set('unit')} /></label>
        <label className="span2">Image URL<input value={form.image} onChange={set('image')} /></label>
        <label className="span2">Description<textarea rows="3" value={form.description} onChange={set('description')} /></label>
        <div className="span2 row">
          <button className="btn">{editing ? 'Save changes' : 'Add product'}</button>
          {editing && <button type="button" className="btn ghost" onClick={() => { setEditing(null); setForm(empty); }}>Cancel</button>}
        </div>
      </form>
      <table>
        <thead><tr><th>Name</th><th>Category</th><th>Base price</th><th></th></tr></thead>
        <tbody>{products.map((p) => (
          <tr key={p._id}><td>{p.name}</td><td>{p.category}</td><td>₹{p.price}</td>
            <td className="row"><button className="btn ghost" onClick={() => edit(p)}>Edit</button><button className="btn danger" onClick={() => del(p)}>Delete</button></td></tr>
        ))}</tbody>
      </table>
    </>
  );
}
