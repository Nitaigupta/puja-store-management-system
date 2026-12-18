import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import LocationBar from './components/LocationBar';
import Home from './pages/Home';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import Login from './pages/Login';
import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import Inventory from './pages/admin/Inventory';
import Alerts from './pages/admin/Alerts';
import Assistant from './pages/admin/Assistant';
import AdminOrders from './pages/admin/AdminOrders';
import Catalogue from './pages/admin/Catalogue';
import Stores from './pages/admin/Stores';
import { useAuth } from './context/AuthContext';

function Protected({ children, staff, superAdmin }) {
  const { user, ready } = useAuth();
  if (!ready) return <p className="page">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if ((staff && user.role === 'customer') || (superAdmin && user.role !== 'super_admin')) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <>
      <Navbar />
      <LocationBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Login register />} />
        <Route path="/checkout" element={<Protected><Checkout /></Protected>} />
        <Route path="/orders" element={<Protected><Orders /></Protected>} />
        <Route path="/admin" element={<Protected staff><AdminLayout /></Protected>}>
          <Route index element={<Dashboard />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="assistant" element={<Assistant />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="products" element={<Protected superAdmin><Catalogue /></Protected>} />
          <Route path="stores" element={<Protected superAdmin><Stores /></Protected>} />
        </Route>
        <Route path="*" element={<p className="page">Page not found.</p>} />
      </Routes>
    </>
  );
}
