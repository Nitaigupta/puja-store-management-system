import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import CartButton from '../components/CartButton';
import { useStore } from '../context/StoreContext';

export default function ProductDetail() {
  const { id } = useParams();
  const { store } = useStore();
  const [p, setP] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api(`/products/${id}${store ? `?storeId=${store._id}` : ''}`).then(setP).catch((e) => setError(e.message)); }, [id, store?._id]);
  if (error) return <main className="page"><p className="error">{error}</p><Link to="/">Back to shop</Link></main>;
  if (!p) return <main className="page">Loading…</main>;

  return (
    <main className="page detail">
      <img src={p.image} alt={p.name} />
      <div>
        <p className="muted">{p.category}</p>
        <h1>{p.name}</h1>
        <p className="price big">₹{p.price} <span className="muted">/ {p.unit}</span></p>
        <p>{p.description}</p>
        {store ? (<>
          <p className="muted">{p.stock > 0 ? (p.stock < 10 ? `Only ${p.stock} left` : 'In stock') : 'Out of stock'} at {store.name}</p>
          <CartButton p={p} />
        </>) : <p className="muted">Enter your pincode above to check availability.</p>}
        <p><Link to="/">← Back to shop</Link></p>
      </div>
    </main>
  );
}
