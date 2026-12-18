import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function Cart() {
  const { items, setQty, remove, total } = useCart();
  const nav = useNavigate();
  if (!items.length) return <main className="page"><h1>Your cart is empty</h1><Link to="/" className="btn">Browse products</Link></main>;
  return (
    <main className="page">
      <h1>Your cart</h1>
      <div className="list">
        {items.map((i) => (
          <div className="line" key={i._id}>
            <img src={i.image} alt="" />
            <div className="grow"><strong>{i.name}</strong><p className="muted">₹{i.price} / {i.unit}</p></div>
            <input type="number" min="1" max={i.stock} value={i.qty} onChange={(e) => setQty(i._id, +e.target.value || 1)} aria-label={`Quantity of ${i.name}`} />
            <strong>₹{i.price * i.qty}</strong>
            <button className="btn ghost" onClick={() => remove(i._id)}>Remove</button>
          </div>
        ))}
      </div>
      <p className="total">Total: ₹{total}</p>
      <button className="btn" onClick={() => nav('/checkout')}>Proceed to checkout</button>
    </main>
  );
}
