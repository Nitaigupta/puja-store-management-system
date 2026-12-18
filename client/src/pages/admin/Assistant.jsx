import { useEffect, useRef, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';

const IDEAS = [
  'Which states are running low on stock right now?',
  'How is Havan Samagri stocked across states?',
  'Give me sales by state for the last 14 days.',
  'What actions are waiting for my approval?',
];

export default function Assistant() {
  const { token } = useAuth();
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);
  useEffect(() => end.current?.scrollIntoView({ behavior: 'smooth' }), [msgs, busy]);

  async function send(message) {
    if (!message.trim() || busy) return;
    const history = msgs.map(({ role, content }) => ({ role, content }));
    setMsgs((m) => [...m, { role: 'user', content: message }]); setText(''); setBusy(true);
    try {
      const r = await api('/agent/chat', { method: 'POST', token, body: { message, history } });
      setMsgs((m) => [...m, { role: 'assistant', content: r.reply }]);
    } catch (e) { setMsgs((m) => [...m, { role: 'assistant', content: `Sorry, that failed: ${e.message}`, error: true }]); }
    finally { setBusy(false); }
  }

  return (
    <section className="panel chat">
      <h2>Ask the assistant</h2>
      <p className="muted">It reads your stock and sales data. To act on its advice, use Approve under Alerts &amp; AI.</p>
      {!msgs.length && <div className="chips">{IDEAS.map((i) => <button key={i} className="chip" onClick={() => send(i)}>{i}</button>)}</div>}
      <div className="msgs" aria-live="polite">
        {msgs.map((m, i) => <div key={i} className={`msg ${m.role} ${m.error ? 'bad' : ''}`}>{m.content}</div>)}
        {busy && <div className="msg assistant">Looking that up…</div>}
        <div ref={end} />
      </div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input className="grow" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about stock, sales, regions…" aria-label="Your question" maxLength={1000} />
        <button className="btn" disabled={busy}>Send</button>
      </form>
    </section>
  );
}
