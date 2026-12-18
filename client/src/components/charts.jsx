export const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

// Horizontal bars: rows = [{ name, <valueKey> }]
export function BarList({ rows, value, fmt = (n) => n.toLocaleString('en-IN'), tone = '' }) {
  const max = Math.max(1, ...rows.map((r) => r[value]));
  if (!rows.length) return <p className="muted">No data for this selection.</p>;
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="bar-row" key={r.name}>
          <span className="bar-label" title={r.name}>{r.name}</span>
          <div className="bar-track"><div className={`bar-fill ${tone}`} style={{ width: `${(r[value] / max) * 100}%` }} /></div>
          <span className="bar-val">{fmt(r[value])}</span>
        </div>
      ))}
    </div>
  );
}

// Revenue per day as columns
export function DailyChart({ rows }) {
  if (!rows.length) return <p className="muted">No orders in this period.</p>;
  const max = Math.max(1, ...rows.map((r) => r.revenue));
  const w = 600, h = 150, bw = w / rows.length;
  return (
    <svg viewBox={`0 0 ${w} ${h + 20}`} className="daily" role="img" aria-label="Revenue per day">
      {rows.map((r, i) => {
        const bh = (r.revenue / max) * h;
        return <rect key={r._id} x={i * bw + 1} y={h - bh} width={Math.max(1, bw - 2)} height={bh} rx="2" fill="var(--leaf)"><title>{r._id}: {inr(r.revenue)} ({r.orders} orders)</title></rect>;
      })}
      <text x="0" y={h + 15} className="axis">{rows[0]._id}</text>
      <text x={w} y={h + 15} textAnchor="end" className="axis">{rows[rows.length - 1]._id}</text>
    </svg>
  );
}
