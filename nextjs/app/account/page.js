'use client';
import { useRouter } from 'next/navigation';
import { useUser } from '@/components/UserContext';
import API from '@/lib/api';
import styles from './account.module.css';

export default function AccountPage() {
  const { user, setUser } = useUser();
  const router = useRouter();

  if (!user) return <div className="page-container empty-state">Please sign in to view your account.</div>;

  const signOut = async () => {
    await fetch(`${API}/logout`, { method:'POST', credentials:'include' });
    setUser(null);
    router.push('/');
  };

  return (
    <div className="page-container">
      <div className={`card ${styles.card}`}>
        <div className={styles.avatar}>{user.displayName?.charAt(0).toUpperCase()}</div>
        <h2>{user.displayName}</h2>
        <p className={styles.username}>@{user.userName}</p>
        <span className={`role-badge ${user.type === 'Administrator' ? 'admin' : 'user'}`}>{user.type}</span>
        <div style={{marginTop:32}}>
          <button className="btn-danger" onClick={signOut}>Sign Out</button>
        </div>
      </div>
    </div>
  );
}
