import { createContext, useContext, useState } from 'react';
import { api } from '../api';
import { useCart } from './CartContext';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

// The customer's delivery pincode decides which store they shop from (stock and prices differ per store)
export function StoreProvider({ children }) {
  const { items, clear } = useCart();
  const [store, setStore] = useState(() => { try { return JSON.parse(localStorage.getItem('store')); } catch { return null; } });
  const [pincode, setPincode] = useState(localStorage.getItem('pincode') || '');

  async function choose(pin) {
    const s = await api(`/stores/lookup?pincode=${pin}`);
    if (store && s._id !== store._id && items.length) {
      if (!window.confirm('Stock and prices differ by store, so changing your location will empty your cart. Continue?')) return false;
      clear();
    }
    localStorage.setItem('store', JSON.stringify(s));
    localStorage.setItem('pincode', pin);
    setStore(s); setPincode(pin);
    return true;
  }
  return <Ctx.Provider value={{ store, pincode, choose }}>{children}</Ctx.Provider>;
}
