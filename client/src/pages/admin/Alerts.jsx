import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function Alerts() {
  const { token } = useAuth();
  const [brief, setBrief] = useState(null);
  const [sugs, setSugs] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [state, setState] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    api('/agent/briefing', { token }).then(setBrief).catch((e) => setError(e.message));
    api('/agent/suggestions', { token }).then(setSugs).catch((e) => setError(e.message));
    api(`/agent/alerts?${new URLSearchParams(state ? { state } : {})}`, { token }).then(setAlerts).catch((e) => setError(e.message));
  };
  useEffect(load, [state, token]);

  async function decide(s, decision) {
    setError(''); setMsg('');
    try { await api(`/agent/suggestions/${s._id}/${decision}`, { method: 'POST', token }); setMsg(decision === 'approve' ? 'Approved.' : 'Rejected.'); load(); }
    catch (e) { setError(e.message); }
  }
  async function scan() {
    setBusy(true); setError('');
    try { const r = await api('/agent/scan', { method: 'POST', token }); setMsg(`Scan complete: ${r.alerts} open alerts, ${r.newSuggestions} new suggestions.`); load(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const states = [...new Set((brief?.byState || []).map((s) => s.state))];

  return (
    <>
      <section className="panel">
        <div className="row between"><h2>Daily briefing</h2><button className="btn ghost" onClick={scan} disabled={busy}>{busy ? 'Scanning…' : 'Scan stock now'}</button></div>
        {!brief ? <p>Loading…</p> : (
          <>
            <p className="pre">{brief.narrative || brief.text}</p>
            {!brief.aiEnabled && <p className="muted">Showing the rule-based summary. Add an XAI_API_KEY on the server to get an AI-written briefing and use the Assistant.</p>}
          </>
        )}
      </section>
      {error && <p className="error">{error}</p>}
      {msg && <p className="ok">{msg}</p>}

      <section className="panel">
        <h2>Suggested actions ({sugs.length})</h2>
        <p className="muted">The agent only suggests. Nothing changes until you approve.</p>
        {!sugs.length && <p>Nothing waiting for approval.</p>}
        {sugs.map((s) => (
          <div className="sug" key={s._id}>
            <div className="grow">
              <strong>{s.type === 'TRANSFER' ? `Move ${s.qty} × ${s.productName}` : `Reorder ${s.qty} × ${s.productName}`}</strong>
              <p className="muted">{s.type === 'TRANSFER' ? `${s.fromStoreName} → ${s.storeName} (${s.state})` : `For ${s.storeName} (${s.state})`}</p>
              <p>{s.reason}</p>
            </div>
            <div className="row">
              <button className="btn" onClick={() => decide(s, 'approve')}>Approve</button>
              <button className="btn ghost" onClick={() => decide(s, 'reject')}>Reject</button>
            </div>
          </div>
        ))}
      </section>

      <section className="panel">
        <div className="row between">
          <h2>Open alerts ({alerts.length})</h2>
          <select value={state} onChange={(e) => setState(e.target.value)} aria-label="Filter by state">
            <option value="">All states</option>{states.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <table>
          <thead><tr><th>Severity</th><th>Store</th><th>State</th><th>Product</th><th>Left</th><th>Days left</th></tr></thead>
          <tbody>
            {alerts.map((a) => (
              <tr key={a._id}><td><span className={`sev ${a.severity}`}>{a.severity}</span></td><td>{a.storeName}</td><td>{a.state}</td><td>{a.productName}</td><td>{a.quantity}</td><td>{a.daysLeft ?? '–'}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
