'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useUser } from '@/components/UserContext';
import API from '@/lib/api';
import styles from './channels.module.css';

export default function ChannelsPage() {
  const { user } = useUser();
  const [channels, setChannels] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');

  useEffect(() => {
    fetch(`${API}/channels`, { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (data.result === 'Success') setChannels(data.channels);
        else setError('Failed to load channels');
      })
      .catch(() => setError('Network error'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page-container">
      <div className={styles.header}>
        <h1>Channels</h1>
        {user
          ? <Link href="/channels/new"><button className="btn-primary">+ New Channel</button></Link>
          : <p style={{fontSize:'0.875rem',color:'#6b778c'}}>Sign in to create a channel</p>
        }
      </div>

      {loading && <p style={{color:'#6b778c'}}>Loading channels…</p>}
      {error   && <p className="error-msg" role="alert">{error}</p>}

      {!loading && !error && channels.length === 0 && (
        <div className="empty-state">
          No channels yet. {user ? 'Create the first one!' : 'Sign in to create one.'}
        </div>
      )}

      <div className={styles.list}>
        {channels.map(ch => (
          <Link key={ch.id} href={`/channels/${ch.id}`} className={styles.card}>
            <div>
              <h3># {ch.name}</h3>
              {ch.description && <p>{ch.description}</p>}
            </div>
            <span className={styles.meta}>by {ch.creatorName}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
