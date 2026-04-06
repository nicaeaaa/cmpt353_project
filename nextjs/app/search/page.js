'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import API from '@/lib/api';
import styles from './search.module.css';

const MODES = [
  { key:'content',      label:'Keyword Search',    hasInput:true,  placeholder:'Search posts & replies…' },
  { key:'by-user',      label:'By Author',          hasInput:true,  placeholder:'Enter username…' },
  { key:'most-posts',   label:'Most Active Users',  hasInput:false },
  { key:'least-posts',  label:'Least Active Users', hasInput:false },
  { key:'top-rated',    label:'Top Rated Posts',    hasInput:false },
  { key:'lowest-rated', label:'Lowest Rated Posts', hasInput:false },
];

export default function SearchPage() {
  const router = useRouter();
  const [mode,    setMode]    = useState('content');
  const [query,   setQuery]   = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [page,    setPage]    = useState(1);

  const currentMode = MODES.find(m => m.key === mode);
  const isUserMode  = ['most-posts','least-posts'].includes(mode);

  const doSearch = async (pg = 1) => {
    setLoading(true); setError(''); setPage(pg);
    const params = new URLSearchParams({ page: pg });
    if (currentMode.hasInput) {
      if (!query.trim()) { setError('Please enter a search term'); setLoading(false); return; }
      if (mode === 'content') params.set('q', query.trim());
      if (mode === 'by-user') params.set('userName', query.trim());
    }
    try {
      const r    = await fetch(`${API}/search/${mode}?${params}`, { credentials: 'include' });
      const data = await r.json();
      if (data.result === 'Success') setResults(data.results);
      else setError(data.message || 'Search failed');
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  };

  const switchMode = m => { setMode(m); setResults(null); setQuery(''); setError(''); };

  // Navigate to channel and auto-open the post via ?post=ID
  const goToPost = (r) => {
    if (!r.channelId || !r.postId) return;
    router.push(`/channels/${r.channelId}?post=${r.postId}`);
  };

  return (
    <div className="page-container">
      <h1 className={styles.title}>Search</h1>

      <div className={styles.tabs} role="tablist">
        {MODES.map(m => (
          <button key={m.key} role="tab" aria-selected={mode === m.key}
            className={`${styles.tab} ${mode === m.key ? styles.active : ''}`}
            onClick={() => switchMode(m.key)}>
            {m.label}
          </button>
        ))}
      </div>

      <div className={`card ${styles.bar}`}>
        {currentMode.hasInput && (
          <input type="text" placeholder={currentMode.placeholder} value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && doSearch(1)}
            aria-label="Search query" />
        )}
        <button className="btn-primary" onClick={() => doSearch(1)} disabled={loading}>
          {loading ? 'Searching…' : 'Search'}
        </button>
      </div>

      {error && <p className="error-msg" role="alert">{error}</p>}

      {results !== null && (
        <div className={styles.results}>
          {results.length === 0 && <div className="empty-state">No results found.</div>}

          {isUserMode ? (
            <table className={styles.table}>
              <thead><tr><th>Username</th><th>Post Count</th></tr></thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i}><td>{r.userName}</td><td>{r.postCount}</td></tr>
                ))}
              </tbody>
            </table>
          ) : (
            results.map((r, i) => (
              <div key={i} className="card">
                <div className={styles.resultHeader}>
                  <span className={`${styles.badge} ${r.type === 'reply' ? styles.badgeReply : ''}`}>
                    {r.type}
                  </span>
                </div>

                {r.title && <h3 className={styles.resultTitle}>{r.title}</h3>}
                <p className={styles.resultBody}>
                  {r.body?.slice(0, 200)}{r.body?.length > 200 ? '…' : ''}
                </p>
                <p className={styles.resultMeta}>
                  by <strong>{r.userName}</strong>
                  {r.channelName && <> · in <strong>#{r.channelName}</strong></>}
                  {r.score !== undefined && <> · score: <strong>{r.score}</strong></>}
                </p>

                {r.channelId && r.postId && (
                  <button className={styles.link} onClick={() => goToPost(r)}>
                    {r.type === 'reply' ? 'View post containing this reply →' : 'View post →'}
                  </button>
                )}
              </div>
            ))
          )}

          {!isUserMode && results.length === 10 && (
            <div className="pagination">
              {page > 1 && <button className="btn-secondary" onClick={() => doSearch(page - 1)}>← Prev</button>}
              <span>Page {page}</span>
              <button className="btn-secondary" onClick={() => doSearch(page + 1)}>Next →</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}