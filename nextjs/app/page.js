'use client';
import Link from 'next/link';
import { useUser } from '@/components/UserContext';
import styles from './page.module.css';
import Image from 'next/image';

export default function HomePage() {
  const { user } = useUser();
  return (
    <div className={styles.wrap}>
      <div className={styles.hero}>
        {/* <h1>☁️ OnlyStacks</h1> */}
        
        <h1><Image src="/onlystacks_NO_bg.png" alt="" width={48} height={40}/>OnlyStacks</h1>

        <p>A channel-based platform for programming questions and threaded discussions.</p>
        {user ? (
          <Link href="/channels"><button className="btn-primary">Browse Channels</button></Link>
        ) : (
          <div className={styles.actions}>
            <Link href="/register"><button className="btn-primary">Get Started</button></Link>
            <Link href="/login"><button className="btn-secondary">Sign In</button></Link>
          </div>
        )}
      </div>
      <div className={styles.grid}>
        {[['📢','Channels','Organize questions by topic.'],
          ['👀','Threaded Replies','Nested conversations, easy to follow.'],
          ['❤️','Voting','Surface quality content with votes.'],
          ['🔍','Search','Find posts, replies, and users instantly.'],
        ].map(([icon, title, desc]) => (
          <div key={title} className={styles.tile}>
            <span>{icon}</span><h3>{title}</h3><p>{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
