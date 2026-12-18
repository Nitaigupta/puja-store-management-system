import { useEffect, useState } from 'react';
import { api } from '../api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

export default function Home() {
  const { store } = useStore();
  const [data, setData] = useState({ items: [], pages: 1, total: 0 });
  const [cats, setCats] = useState([]);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { api('/products/categories').then(setCats).catch(() => {}); }, []);
  useEffect(() => {
    const t = setTimeout(() => { setQuery(q); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (!store) return;
    setLoading(true); setError('');
    const params = new URLSearchParams({ q: query, category, sort, page, limit: 12, storeId: store._id });
    api(`/products?${params}`).then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [query, category, sort, page, store?._id]);

  if (!store) return (
    <main className="page">
      <section className="hero"><h1>Everything for your puja, at your door</h1>
        <p>Enter your pincode above to see what's available from the store nearest to you.</p></section>
    </main>
  );

  return (
    <main className="page">
      <section className="hero">
        <h1>Everything for your puja, at your door</h1>
        <input className="search" type="search" placeholder="Search diya, kapoor, havan…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
      </section>
      <div className="filters">
        <div className="chips">
          {['All', ...cats].map((c) => (
            <button key={c} className={`chip ${c === category ? 'on' : ''}`} onClick={() => { setCategory(c); setPage(1); }}>{c}</button>
          ))}
        </div>
        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sort products">
          <option value="newest">Newest</option><option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option><option value="name">Name</option>
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      {loading ? <p>Loading products…</p> : data.items.length === 0 ? (
        <p>No products match "{query}". Try a different word or clear the category filter.</p>
      ) : (
        <>
          <p className="muted">{data.total} product{data.total !== 1 && 's'}</p>
          <div className="grid">{data.items.map((p) => <ProductCard key={p._id} p={p} />)}</div>
          {data.pages > 1 && (
            <div className="pager">
              <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page} of {data.pages}</span>
              <button className="btn ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
