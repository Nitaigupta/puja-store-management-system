import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { BarList, DailyChart, inr } from '../../components/charts';

const iso = (d) => d.toISOString().slice(0, 10);

export default function Dashboard() {
  const { token } = useAuth();
  const [stores, setStores] = useState([]);
  const [f, setF] = useState({ from: iso(new Date(Date.now() - 29 * 864e5)), to: iso(new Date()), state: '' });
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api('/stores', { token }).then(setStores).catch(() => {}); }, [token]);
  useEffect(() => {
    setError('');
    api(`/reports/dashboard?${new URLSearchParams(f)}`, { token }).then(setD).catch((e) => setError(e.message));
  }, [f, token]);

  async function exportCsv() {
    const res = await fetch(`/api/reports/orders.csv?${new URLSearchParams(f)}`, { headers: { Authorization: `Bearer ${token}` } });
    const url = URL.createObjectURL(await res.blob());
    Object.assign(document.createElement('a'), { href: url, download: 'orders.csv' }).click();
    URL.revokeObjectURL(url);
  }
  const states = [...new Set(stores.map((s) => s.state))].sort();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <div className="row filters">
        <label>From <input type="date" value={f.from} onChange={set('from')} /></label>
        <label>To <input type="date" value={f.to} onChange={set('to')} /></label>
        {states.length > 1 && (
          <label>State <select value={f.state} onChange={set('state')}>
            <option value="">All states</option>{states.map((s) => <option key={s}>{s}</option>)}
          </select></label>
        )}
        <button className="btn ghost" onClick={exportCsv}>Export orders (CSV)</button>
      </div>
      {error && <p className="error">{error}</p>}
      {!d ? <p>Loading…</p> : (
        <>
          <div className="kpis">
            <div className="kpi"><span>Revenue</span><strong>{inr(d.kpis.revenue)}</strong></div>
            <div className="kpi"><span>Orders</span><strong>{d.kpis.orders.toLocaleString('en-IN')}</strong></div>
            <div className="kpi"><span>Avg. order</span><strong>{inr(d.kpis.avgOrder)}</strong></div>
            <div className="kpi"><span>Stores</span><strong>{d.kpis.stores}</strong></div>
            <div className="kpi warn"><span>Low-stock items</span><strong>{d.kpis.lowStockItems}</strong></div>
            <div className="kpi warn"><span>Open alerts</span><strong>{d.kpis.openAlerts}</strong></div>
            <div className="kpi"><span>Actions to approve</span><strong>{d.kpis.pendingSuggestions}</strong></div>
          </div>
          <section className="panel"><h2>Revenue per day</h2><DailyChart rows={d.daily} /></section>
          <div className="cols">
            <section className="panel"><h2>Revenue by state</h2><BarList rows={d.byState.map((r) => ({ ...r, name: r._id }))} value="revenue" fmt={inr} /></section>
            <section className="panel"><h2>Top stores</h2><BarList rows={d.byStore.map((r) => ({ ...r, name: `${r.name}` }))} value="revenue" fmt={inr} /></section>
            <section className="panel"><h2>Best-selling products (units)</h2><BarList rows={d.topProducts.map((r) => ({ ...r, name: r._id }))} value="units" /></section>
            <section className="panel"><h2>Low-stock items by state</h2><BarList rows={d.lowByState.map((r) => ({ ...r, name: r._id }))} value="items" tone="danger" /></section>
          </div>
        </>
      )}
    </>
  );
}
