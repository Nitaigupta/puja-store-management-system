import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!localStorage.getItem('token'));

  useEffect(() => {
    if (!token) return;
    api('/auth/me', { token })
      .then((d) => setUser(d.user))
      .catch(() => logout())
      .finally(() => setReady(true));
    // eslint-disable-next-line
  }, []);

  const login = async (email, password) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password } });
    localStorage.setItem('token', d.token); setToken(d.token); setUser(d.user);
  };
  const register = async (name, email, password) => {
    const d = await api('/auth/register', { method: 'POST', body: { name, email, password } });
    localStorage.setItem('token', d.token); setToken(d.token); setUser(d.user);
  };
  function logout() {
    localStorage.removeItem('token'); setToken(null); setUser(null);
  }

  return <AuthCtx.Provider value={{ token, user, ready, login, register, logout }}>{children}</AuthCtx.Provider>;
}
