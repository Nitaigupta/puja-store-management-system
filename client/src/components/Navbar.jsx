import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const nav = useNavigate();
  const isStaff = user && user.role !== 'customer';
  return (
    <header className="nav">
      <Link to="/" className="brand">Pooja Bhandar</Link>
      <nav>
        <NavLink to="/" end>Shop</NavLink>
        {user && <NavLink to="/orders">My orders</NavLink>}
        {isStaff && <NavLink to="/admin">Admin</NavLink>}
        <NavLink to="/cart">Cart{count > 0 && <span className="badge">{count}</span>}</NavLink>
        {user ? (
          <>
            <span className="hello">Hi, {user.name.split(' ')[0]}</span>
            <button className="btn ghost" onClick={() => { logout(); nav('/'); }}>Log out</button>
          </>
        ) : <NavLink to="/login">Log in</NavLink>}
      </nav>
    </header>
  );
}
