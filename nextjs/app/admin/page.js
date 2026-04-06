'use client';
import { useState, useEffect } from 'react';
import { useUser } from '@/components/UserContext';
import API from '@/lib/api';
import styles from './admin.module.css';

function ConfirmDialog({ message, onConfirm, onCancel }) {
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true">
      <div className={styles.dialog}>
        <p>{message}</p>
        <div className={styles.actions}>
          <button className="btn-danger"    onClick={onConfirm}>Delete</button>
          <button className="btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

const TABS = ['users', 'channels', 'posts', 'replies'];

export default function AdminPage() {
  const { user } = useUser();
  const [tab,     setTab]     = useState('users');
  const [data,    setData]    = useState([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [confirm, setConfirm] = useState(null);

  if (!user)                        return <div className="page-container empty-state">Loading…</div>;
  if (user.type !== 'Administrator') return <div className="page-container empty-state">Access denied.</div>;

  const loadTab = async (t) => {
    setLoading(true); setError(''); setData([]);
    const endpointMap = {
      users:    `${API}/admin/users`,
      channels: `${API}/channels`,
      posts:    `${API}/admin/posts`,
      replies:  `${API}/admin/replies`,
    };
    try {
      const r    = await fetch(endpointMap[t], { credentials: 'include' });
      const json = await r.json();
      if (json.result === 'Success') {
        setData(json.users || json.channels || json.posts || json.replies || []);
      } else setError(`Failed to load ${t}`);
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadTab(tab); }, [tab]); // eslint-disable-line

  const deleteItem = async () => {
    if (!confirm) return;
    const { type, id } = confirm;
    const urlMap = {
      user:    `${API}/admin/users/${id}`,
      channel: `${API}/channels/${id}`,
      post:    `${API}/posts/${id}`,
      reply:   `${API}/replies/${id}`,
    };
    try {
      const r    = await fetch(urlMap[type], { method: 'DELETE', credentials: 'include' });
      const json = await r.json();
      if (json.result === 'Success') { setConfirm(null); loadTab(tab); }
      else setError(json.message);
    } catch { setError('Network error'); }
  };

  return (
    <div className="page-container">
      {confirm && (
        <ConfirmDialog
          message={`Delete ${confirm.label}? This cannot be undone.`}
          onConfirm={deleteItem}
          onCancel={() => setConfirm(null)}
        />
      )}

      <h1 className={styles.title}>Admin Panel</h1>

      <div className={styles.tabs}>
        {TABS.map(t => (
          <button key={t} className={`${styles.tab} ${tab === t ? styles.active : ''}`}
            onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {loading && <p style={{color:'#6b778c'}}>Loading…</p>}
      {error   && <p className="error-msg" role="alert">{error}</p>}

      {!loading && data.length === 0 && !error && (
        <div className="empty-state">No {tab} found.</div>
      )}

      {/* ── Users ── */}
      {tab === 'users' && !loading && data.length > 0 && (
        <div className={styles.wrap}>
          <table className={styles.table}>
            <thead><tr><th>ID</th><th>Username</th><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th></th></tr></thead>
            <tbody>
              {data.map(u => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td><strong>{u.userName}</strong></td>
                  <td>{u.firstName} {u.lastName}</td>
                  <td>{u.email}</td>
                  <td><span className={`role-badge ${u.type === 'Administrator' ? 'admin' : 'user'}`}>{u.type}</span></td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td>{u.id !== user.id && (
                    <button className="btn-danger" style={{padding:'4px 10px',fontSize:'0.8rem'}}
                      onClick={() => setConfirm({ type:'user', id:u.id, label:`user "${u.userName}"` })}>
                      Remove
                    </button>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Channels ── */}
      {tab === 'channels' && !loading && data.length > 0 && (
        <div className={styles.wrap}>
          <table className={styles.table}>
            <thead><tr><th>ID</th><th>Name</th><th>Description</th><th>Created By</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {data.map(ch => (
                <tr key={ch.id}>
                  <td>{ch.id}</td>
                  <td><strong>#{ch.name}</strong></td>
                  <td>{ch.description || '—'}</td>
                  <td>{ch.creatorName}</td>
                  <td>{new Date(ch.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button className="btn-danger" style={{padding:'4px 10px',fontSize:'0.8rem'}}
                      onClick={() => setConfirm({ type:'channel', id:ch.id, label:`channel "#${ch.name}"` })}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Posts ── */}
      {tab === 'posts' && !loading && data.length > 0 && (
        <div className={styles.wrap}>
          <table className={styles.table}>
            <thead><tr><th>ID</th><th>Title</th><th>Author</th><th>Channel</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {data.map(p => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>
                    <strong>{p.title}</strong>
                    <p className={styles.bodyPreview}>{p.body?.slice(0, 80)}{p.body?.length > 80 ? '…' : ''}</p>
                  </td>
                  <td>{p.authorName}</td>
                  <td>#{p.channelName}</td>
                  <td>{new Date(p.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button className="btn-danger" style={{padding:'4px 10px',fontSize:'0.8rem'}}
                      onClick={() => setConfirm({ type:'post', id:p.id, label:`post "${p.title}"` })}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Replies ── */}
      {tab === 'replies' && !loading && data.length > 0 && (
        <div className={styles.wrap}>
          <table className={styles.table}>
            <thead><tr><th>ID</th><th>Body</th><th>Author</th><th>Post</th><th>Channel</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {data.map(r => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td className={styles.bodyPreview}>{r.body?.slice(0, 80)}{r.body?.length > 80 ? '…' : ''}</td>
                  <td>{r.authorName}</td>
                  <td>{r.postTitle}</td>
                  <td>#{r.channelName}</td>
                  <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button className="btn-danger" style={{padding:'4px 10px',fontSize:'0.8rem'}}
                      onClick={() => setConfirm({ type:'reply', id:r.id, label:`reply by "${r.authorName}"` })}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
