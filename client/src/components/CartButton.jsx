import { useCart } from '../context/CartContext';

// Shows "Add to cart" first; once the item is in the cart it turns into a − qty + stepper
export default function CartButton({ p }) {
  const { items, add, setQty, remove } = useCart();
  const inCart = items.find((i) => i._id === p._id);

  if (p.stock <= 0) return <button className="btn" disabled>Out of stock</button>;
  if (!inCart) return <button className="btn" onClick={() => add(p)}>Add to cart</button>;

  return (
    <div className="stepper" role="group" aria-label={`Quantity of ${p.name}`}>
      <button onClick={() => (inCart.qty <= 1 ? remove(p._id) : setQty(p._id, inCart.qty - 1))} aria-label="Decrease quantity">−</button>
      <span aria-live="polite">{inCart.qty}</span>
      <button onClick={() => setQty(p._id, inCart.qty + 1)} disabled={inCart.qty >= p.stock} aria-label="Increase quantity">+</button>
    </div>
  );
}
