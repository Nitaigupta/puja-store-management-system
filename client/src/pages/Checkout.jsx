import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';

export default function Checkout() {
  const { token, user } = useAuth();
  const { items, total, clear } = useCart();
  const { store } = useStore();
  const [address, setAddress] = useState({ name: user?.name || '', phone: '', line: '', city: '', pincode: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const set = (k) => (e) => setAddress({ ...address, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const order = await api('/orders', { method: 'POST', token, body: { storeId: store?._id, items: items.map((i) => ({ product: i._id, qty: i.qty })), address } });
      clear(); setDone(order);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  if (done) return <main className="page"><h1>Order placed</h1><p>Your order #{done._id.slice(-6).toUpperCase()} for ₹{done.total} is confirmed. Pay cash on delivery.</p><Link to="/orders" className="btn">View my orders</Link></main>;
  if (!store) return <main className="page"><h1>Choose your delivery pincode first</h1><Link to="/" className="btn">Go to shop</Link></main>;
  if (!items.length) return <main className="page"><h1>Your cart is empty</h1><Link to="/" className="btn">Browse products</Link></main>;

  return (
    <main className="page narrow">
      <h1>Delivery details</h1>
      <p className="muted">Fulfilled by {store?.name}, {store?.state}</p>
      <form onSubmit={submit} className="form">
        <label>Full name<input required value={address.name} onChange={set('name')} /></label>
        <label>Phone<input required pattern="[0-9]{10}" title="10-digit mobile number" value={address.phone} onChange={set('phone')} /></label>
        <label>Address<input required value={address.line} onChange={set('line')} /></label>
        <label>City<input required value={address.city} onChange={set('city')} /></label>
        <label>Pincode<input required pattern="[0-9]{6}" title="6-digit pincode" value={address.pincode} onChange={set('pincode')} /></label>
        <p className="total">Total: ₹{total} · Cash on delivery</p>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
      </form>
    </main>
  );
}
