import { Link } from 'react-router-dom';
import CartButton from './CartButton';

export default function ProductCard({ p }) {
  return (
    <article className="card">
      <Link to={`/product/${p._id}`}><img src={p.image} alt={p.name} loading="lazy" /></Link>
      <div className="card-body">
        <p className="muted">{p.category}</p>
        <h3><Link to={`/product/${p._id}`}>{p.name}</Link></h3>
        <p className="price">₹{p.price} <span className="muted">/ {p.unit}</span></p>
        <CartButton p={p} />
      </div>
    </article>
  );
}
