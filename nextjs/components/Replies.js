'use client';
import { useState, useEffect, useCallback } from 'react';
import { useUser } from './UserContext';
import VoteButtons from './VoteButtons';
import API from '@/lib/api';
import styles from './Replies.module.css';

function Reply({ reply, allReplies, onRefresh, depth }) {
  const { user } = useUser();
  const [showForm,   setShowForm]   = useState(false);
  const [body,       setBody]       = useState('');
  const [image,      setImage]      = useState(null);
  const [error,      setError]      = useState('');
  const [submitting, setSubmitting] = useState(false);

  const children = allReplies.filter(r => r.parentReplyId === reply.id);

  const handleImage = e => {
    const file = e.target.files[0];
    if (!file) return;
    if (!['image/png','image/jpeg','image/webp'].includes(file.type)) { setError('Only PNG, JPEG, WebP allowed'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Image must be under 5MB'); return; }
    setImage(file); setError('');
  };

  const submit = async e => {
    e.preventDefault();
    if (!body.trim()) { setError('Reply cannot be empty'); return; }
    setSubmitting(true); setError('');
    const fd = new FormData();
    fd.append('body', body.trim());
    fd.append('parentReplyId', reply.id);
    if (image) fd.append('image', image);
    try {
      const r    = await fetch(`${API}/posts/${reply.postId}/replies`, { method: 'POST', credentials: 'include', body: fd });
      const data = await r.json();
      if (data.result === 'Success') { setBody(''); setImage(null); setShowForm(false); onRefresh(); }
      else setError(data.message);
    } catch { setError('Network error'); }
    finally { setSubmitting(false); }
  };

  return (
    <div className={styles.thread} style={{ marginLeft: depth > 0 ? 24 : 0 }}>
      <div className={styles.card}>
        <VoteButtons targetType="reply" targetId={reply.id}
          upVotes={reply.upVotes} downVotes={reply.downVotes} myVote={reply.myVote} onVoted={onRefresh} />
        <div className={styles.content}>
          <p className={styles.meta}><strong>{reply.userName}</strong> · {new Date(reply.createdAt).toLocaleDateString()}</p>
          <p className={styles.body}>{reply.body}</p>
          {reply.image && (
            <img src={`${API}/images/${reply.image}`} alt="attachment" className={styles.image}
              onError={e => e.target.style.display = 'none'} />
          )}
          {user && (
            <button className={styles.replyLink} onClick={() => setShowForm(f => !f)}>
              {showForm ? 'Cancel' : '↩ Reply'}
            </button>
          )}
          {showForm && (
            <form className={styles.form} onSubmit={submit}>
              <textarea rows={3} placeholder="Write a reply…" value={body}
                onChange={e => setBody(e.target.value)} />
              <label style={{textTransform:'none',letterSpacing:0,fontWeight:500,fontSize:'0.8rem',color:'#6b778c'}}>
                Screenshot (optional, PNG/JPEG/WebP, max 5MB)
              </label>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImage} />
              {error && <p className="error-msg">{error}</p>}
              <button className="btn-primary" type="submit" disabled={submitting}>
                {submitting ? 'Posting…' : 'Post Reply'}
              </button>
            </form>
          )}
        </div>
      </div>
      {children.map(child => (
        <Reply key={child.id} reply={child} allReplies={allReplies} onRefresh={onRefresh} depth={depth + 1} />
      ))}
    </div>
  );
}

export default function Replies({ postId }) {
  const { user } = useUser();
  const [replies,    setReplies]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [showForm,   setShowForm]   = useState(false);
  const [body,       setBody]       = useState('');
  const [image,      setImage]      = useState(null);
  const [formErr,    setFormErr]    = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const r    = await fetch(`${API}/posts/${postId}/replies`, { credentials: 'include' });
      const data = await r.json();
      if (data.result === 'Success') setReplies(data.replies);
      else setError('Failed to load replies');
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  }, [postId]);

  useEffect(() => { load(); }, [load]);

  const handleImage = e => {
    const file = e.target.files[0];
    if (!file) return;
    if (!['image/png','image/jpeg','image/webp'].includes(file.type)) { setFormErr('Only PNG, JPEG, WebP allowed'); return; }
    if (file.size > 5 * 1024 * 1024) { setFormErr('Image must be under 5MB'); return; }
    setImage(file); setFormErr('');
  };

  const submitTop = async e => {
    e.preventDefault();
    if (!body.trim()) { setFormErr('Reply cannot be empty'); return; }
    setSubmitting(true); setFormErr('');
    const fd = new FormData();
    fd.append('body', body.trim());
    if (image) fd.append('image', image);
    try {
      const r    = await fetch(`${API}/posts/${postId}/replies`, { method: 'POST', credentials: 'include', body: fd });
      const data = await r.json();
      if (data.result === 'Success') { setBody(''); setImage(null); setShowForm(false); load(); }
      else setFormErr(data.message);
    } catch { setFormErr('Network error'); }
    finally { setSubmitting(false); }
  };

  const topLevel = replies.filter(r => !r.parentReplyId);

  return (
    <div className={styles.section}>
      <div className={styles.header}>
        <h4>{replies.length} Repl{replies.length === 1 ? 'y' : 'ies'}</h4>
        {user
          ? <button className={styles.replyLink} onClick={() => setShowForm(f => !f)}>{showForm ? 'Cancel' : '+ Add Reply'}</button>
          : <span style={{fontSize:'0.8rem',color:'#6b778c'}}>Sign in to reply</span>
        }
      </div>

      {showForm && (
        <form className={`${styles.form} ${styles.topForm}`} onSubmit={submitTop}>
          <textarea rows={3} placeholder="Write a reply…" value={body} onChange={e => setBody(e.target.value)} />
          <label style={{textTransform:'none',letterSpacing:0,fontWeight:500,fontSize:'0.8rem',color:'#6b778c'}}>
            Screenshot (optional, PNG/JPEG/WebP, max 5MB)
          </label>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImage} />
          {formErr && <p className="error-msg">{formErr}</p>}
          <button className="btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Posting…' : 'Post Reply'}
          </button>
        </form>
      )}

      {loading && <p style={{fontSize:'0.875rem',color:'#6b778c'}}>Loading replies…</p>}
      {error   && <p className="error-msg">{error}</p>}
      {!loading && topLevel.length === 0 && (
        <p style={{fontSize:'0.875rem',color:'#6b778c',padding:'12px 0'}}>
          No replies yet. {user ? 'Be the first!' : 'Sign in to reply.'}
        </p>
      )}
      <div>{topLevel.map(r => <Reply key={r.id} reply={r} allReplies={replies} onRefresh={load} depth={0} />)}</div>
    </div>
  );
}
