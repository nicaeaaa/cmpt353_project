'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUser } from '@/components/UserContext';
import API from '@/lib/api';
import styles from '../auth.module.css';

export default function LoginPage() {
  const { setUser } = useUser();
  const router = useRouter();
  const [form,    setForm]    = useState({ userName: '', password: '' });
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    if (!form.userName || !form.password) { setError('All fields required'); return; }
    setLoading(true); setError('');
    try {
      const r    = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      const data = await r.json();
      if (data.result === 'Success') { setUser(data.user); router.push('/channels'); }
      else setError(data.message);
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  };

  return (
    <div className={styles.page}>
      <div className={`card ${styles.card}`}>
        <h2>Sign In</h2>
        <form onSubmit={submit} noValidate>
          <div className="form-group">
            <label htmlFor="userName">Username</label>
            <input id="userName" name="userName" type="text" value={form.userName}
              onChange={handle} autoComplete="username" required />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" value={form.password}
              onChange={handle} autoComplete="current-password" required />
          </div>
          {error && <p className="error-msg" role="alert">{error}</p>}
          <button className={`btn-primary ${styles.submit}`} type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
        <p className={styles.switch}>
          Don&apos;t have an account? <Link href="/register">Register</Link>
        </p>
      </div>
    </div>
  );
}
