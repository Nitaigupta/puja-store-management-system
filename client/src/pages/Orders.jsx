import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Orders() {
  const { token } = useAuth();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/orders/mine', { token }).then(setOrders).catch((e) => setError(e.message)); }, [token]);

  if (error) return <main className="page"><p className="error">{error}</p></main>;
  if (!orders) return <main className="page">Loading…</main>;
  return (
    <main className="page">
      <h1>My orders</h1>
      {!orders.length && <p>You haven't placed any orders yet.</p>}
      {orders.map((o) => (
        <div className="order" key={o._id}>
          <div className="row between"><strong>#{o._id.slice(-6).toUpperCase()}</strong><span className={`status ${o.status}`}>{o.status}</span></div>
          <p className="muted">{new Date(o.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })} · {o.storeName}</p>
          <ul>{o.items.map((i, k) => <li key={k}>{i.name} × {i.qty} — ₹{i.price * i.qty}</li>)}</ul>
          <strong>Total ₹{o.total}</strong>
        </div>
      ))}
    </main>
  );
}
