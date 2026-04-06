'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import API from '@/lib/api';
import styles from '../auth.module.css';

const FIELDS = [
  { name: 'firstName', label: 'First Name', type: 'text' },
  { name: 'lastName',  label: 'Last Name',  type: 'text' },
  { name: 'userName',  label: 'Username',   type: 'text' },
  { name: 'email',     label: 'Email',      type: 'email' },
  { name: 'password',  label: 'Password',   type: 'password' },
];

export default function RegisterPage() {
  const router = useRouter();
  const [form,    setForm]    = useState({ firstName:'', lastName:'', userName:'', email:'', password:'' });
  const [error,   setError]   = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    if (Object.values(form).some(v => !v)) { setError('All fields are required'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return; }
    setLoading(true); setError('');
    try {
      const r    = await fetch(`${API}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await r.json();
      if (data.result === 'Success') {
        setSuccess('Account created! Redirecting…');
        setTimeout(() => router.push('/login'), 1500);
      } else setError(data.message);
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  };

  return (
    <div className={styles.page}>
      <div className={`card ${styles.card}`}>
        <h2>Create Account</h2>
        <form onSubmit={submit} noValidate>
          {FIELDS.map(f => (
            <div className="form-group" key={f.name}>
              <label htmlFor={f.name}>{f.label}</label>
              <input id={f.name} name={f.name} type={f.type}
                value={form[f.name]} onChange={handle}
                autoComplete={f.name === 'password' ? 'new-password' : f.name}
                required />
            </div>
          ))}
          {error   && <p className="error-msg"   role="alert">{error}</p>}
          {success && <p className="success-msg" role="status">{success}</p>}
          <button className={`btn-primary ${styles.submit}`} type="submit" disabled={loading}>
            {loading ? 'Creating…' : 'Create Account'}
          </button>
        </form>
        <p className={styles.switch}>
          Already have an account? <Link href="/login">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
