import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ROLE = { super_admin: 'Super admin · all India', regional_manager: 'Regional manager', store_manager: 'Store manager' };

export default function AdminLayout() {
  const { user } = useAuth();
  const su = user.role === 'super_admin';
  return (
    <div className="page">
      <div className="row between">
        <h1>Admin</h1>
        <span className="muted">{ROLE[user.role]}{user.role === 'regional_manager' && `: ${(user.states || []).join(', ')}`}</span>
      </div>
      <nav className="subnav">
        <NavLink to="/admin" end>Dashboard</NavLink>
        <NavLink to="/admin/alerts">Alerts &amp; AI</NavLink>
        <NavLink to="/admin/assistant">Assistant</NavLink>
        <NavLink to="/admin/inventory">Inventory</NavLink>
        <NavLink to="/admin/orders">Orders</NavLink>
        {su && <NavLink to="/admin/products">Catalogue</NavLink>}
        {su && <NavLink to="/admin/stores">Stores</NavLink>}
      </nav>
      <Outlet />
    </div>
  );
}
