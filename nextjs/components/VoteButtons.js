'use client';
import { useState } from 'react';
import { useUser } from './UserContext';
import API from '@/lib/api';
import styles from './VoteButtons.module.css';

export default function VoteButtons({ targetType, targetId, upVotes, downVotes, myVote, onVoted }) {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);

  const vote = async (value) => {
    if (!user) { alert('Please sign in to vote'); return; }
    const newVal = Number(myVote) === value ? 0 : value;
    setLoading(true);
    try {
      const r = await fetch(`${API}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ targetType, targetId, value: newVal }),
      });
      const data = await r.json();
      if (data.result === 'Success') onVoted();
    } finally { setLoading(false); }
  };

  const net = (Number(upVotes) || 0) - (Number(downVotes) || 0);

  return (
    <div className={styles.col} aria-label="Vote controls">
      <button className={`${styles.btn} ${Number(myVote) === 1 ? styles.upActive : ''}`}
        onClick={() => vote(1)} disabled={loading} aria-label="Upvote">▲</button>
      <span className={`${styles.score} ${net > 0 ? styles.pos : net < 0 ? styles.neg : ''}`}>{net}</span>
      <button className={`${styles.btn} ${Number(myVote) === -1 ? styles.downActive : ''}`}
        onClick={() => vote(-1)} disabled={loading} aria-label="Downvote">▼</button>
    </div>
  );
}
