import { useEffect, useState } from 'react';
import { api } from '../api';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login({ register: isRegister }) {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState([]);
  useEffect(() => { if (!isRegister) api('/auth/demo-accounts').then(setDemo).catch(() => {}); }, [isRegister]);
  async function quick(email) {
    const a = demo.find((x) => x.email === email); if (!a) return;
    setError(''); setBusy(true);
    try { await login(a.email, a.password); nav(a.role === 'customer' ? '/' : '/admin'); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  const group = (role) => demo.filter((x) => x.role === role);

  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      if (isRegister) await register(f.name, f.email, f.password); else await login(f.email, f.password);
      nav('/');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <main className="page narrow">
      <h1>{isRegister ? 'Create your account' : 'Log in'}</h1>
      <form onSubmit={submit} className="form">
        {isRegister && <label>Name<input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>}
        <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label>Password<input type="password" required minLength={6} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</button>
      </form>
      {!isRegister && demo.length > 0 && (
        <div className="form" style={{ marginTop: 16 }}>
          <strong>Quick login (demo)</strong>
          {[['super_admin', 'Super admin (all India)'], ['regional_manager', 'Regional manager (state)'], ['store_manager', 'Store manager (one store)']].map(([role, title]) => (
            <label key={role}>{title}
              <select value="" disabled={busy} onChange={(e) => quick(e.target.value)}>
                <option value="">Choose…</option>
                {group(role).map((a) => <option key={a.email} value={a.email}>{a.label}</option>)}
              </select>
            </label>
          ))}
        </div>
      )}
      <p>{isRegister ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}</p>
    </main>
  );
}
