import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';

const STATUSES = ['Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

export default function AdminOrders() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const load = () => api(`/orders?${new URLSearchParams(status ? { status } : {})}`, { token }).then(setOrders).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [status, token]);

  async function change(id, s) {
    setError('');
    try { await api(`/orders/${id}/status`, { method: 'PUT', token, body: { status: s } }); load(); } catch (e) { setError(e.message); }
  }
  return (
    <>
      <div className="row filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <span className="muted">Latest 200 orders. Cancelling an order puts its stock back.</span>
      </div>
      {error && <p className="error">{error}</p>}
      {!orders.length && <p>No orders.</p>}
      {orders.map((o) => (
        <div className="order" key={o._id}>
          <div className="row between">
            <strong>#{o._id.slice(-6).toUpperCase()} · {o.storeName}, {o.state}</strong>
            <select value={o.status} disabled={o.status === 'Cancelled'} onChange={(e) => change(o._id, e.target.value)} aria-label="Order status">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
          </div>
          <p className="muted">{o.user?.name} ({o.user?.email}) · {new Date(o.createdAt).toLocaleString('en-IN')}</p>
          <p className="muted">{o.address.name}, {o.address.phone} — {o.address.line}, {o.address.city} {o.address.pincode}</p>
          <ul>{o.items.map((i, k) => <li key={k}>{i.name} × {i.qty}</li>)}</ul>
          <strong>₹{o.total}</strong>
        </div>
      ))}
    </>
  );
}
