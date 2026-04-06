'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/components/UserContext';
import API from '@/lib/api';

export default function NewChannelPage() {
  const { user } = useUser();
  const router   = useRouter();
  const [form,    setForm]    = useState({ name: '', description: '' });
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);

  if (!user) return (
    <div className="page-container empty-state">Please sign in to create a channel.</div>
  );

  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Channel name is required'); return; }
    setLoading(true); setError('');
    try {
      const r    = await fetch(`${API}/channels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      const data = await r.json();
      if (data.result === 'Success') router.push('/channels');
      else setError(data.message);
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  };

  return (
    <div className="page-container">
      <div className="card" style={{ maxWidth: 540 }}>
        <h2 style={{ marginBottom: 24 }}>Create New Channel</h2>
        <form onSubmit={submit}>
          <div className="form-group">
            <label htmlFor="name">Channel Name *</label>
            <input id="name" name="name" type="text" maxLength={100}
              value={form.name} onChange={handle} required />
          </div>
          <div className="form-group">
            <label htmlFor="description">Description (optional)</label>
            <textarea id="description" name="description" rows={3}
              value={form.description} onChange={handle} />
          </div>
          {error && <p className="error-msg" role="alert">{error}</p>}
          <div style={{ display:'flex', gap:8, marginTop:8 }}>
            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? 'Creating…' : 'Create Channel'}
            </button>
            <button className="btn-secondary" type="button" onClick={() => router.push('/channels')}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
