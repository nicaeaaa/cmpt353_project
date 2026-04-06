'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUser } from './UserContext';
import API from '@/lib/api';
import styles from './Navbar.module.css';
import Image from 'next/image'; 

export default function Navbar() {
  const { user, setUser } = useUser();
  const router = useRouter();

  const signOut = async () => {
    await fetch(`${API}/logout`, { method: 'POST', credentials: 'include' });
    setUser(null);
    router.push('/');
  };

  return (
    <nav className={styles.navbar} aria-label="Main navigation">
      <div className={styles.brand}>
        <Link href="/"><Image src="/onlystacks_NO_bg.png" alt="" width={20} height={16.5}/>OnlyStacks</Link>
      </div>
      <div className={styles.links}>
        <Link href="/">Home</Link>
        {user ? (
          <>
            <Link href="/channels">Channels</Link>
            <Link href="/search">Search</Link>
            {user.type === 'Administrator' && <Link href="/admin">Admin</Link>}
            <Link href="/account">Account</Link>
            <button className={`btn-secondary ${styles.signout}`} onClick={signOut}>Sign Out</button>
          </>
        ) : (
          <>
            <Link href="/login">Sign In</Link>
            <Link href="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}
