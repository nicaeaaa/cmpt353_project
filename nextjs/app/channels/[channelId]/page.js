'use client';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useUser } from '@/components/UserContext';
import VoteButtons from '@/components/VoteButtons';
import Replies from '@/components/Replies';
import API from '@/lib/api';
import styles from './channel.module.css';

export default function ChannelPage() {
  const { channelId } = useParams();
  const { user }      = useUser();
  const router        = useRouter();
  const searchParams  = useSearchParams();

  const [channel,    setChannel]    = useState(null);
  const [posts,      setPosts]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [page,       setPage]       = useState(1);
  const [pages,      setPages]      = useState(1);
  const [openPost,   setOpenPost]   = useState(null);
  const [showForm,   setShowForm]   = useState(false);
  const [form,       setForm]       = useState({ title: '', body: '' });
  const [image,      setImage]      = useState(null);
  const [formErr,    setFormErr]    = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Load channel name from channels list
  useEffect(() => {
    fetch(`${API}/channels`, { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (data.result === 'Success')
          setChannel(data.channels.find(c => String(c.id) === String(channelId)) || null);
      });
  }, [channelId]);

  // Load posts
  const loadPosts = useCallback(() => {
    setLoading(true);
    fetch(`${API}/channels/${channelId}/posts?page=${page}`, { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (data.result === 'Success') { setPosts(data.posts); setPages(data.pages); }
        else setError('Failed to load posts');
      })
      .catch(() => setError('Network error'))
      .finally(() => setLoading(false));
  }, [channelId, page]);

  useEffect(() => { loadPosts(); }, [loadPosts]);

    // Auto-open a post if ?post=ID is in the URL (coming from search)
  useEffect(() => {
    const postId = searchParams.get('post');
    if (postId && posts.length > 0) {
      const target = posts.find(p => String(p.id) === String(postId));
      if (target) {
        setOpenPost(Number(postId));
        // Scroll to the post after a short delay to let it render
        setTimeout(() => {
          const el = document.getElementById(`post-${postId}`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
      } else {
        // Post might be on a different page — just open the channel normally
      }
    }
  }, [posts, searchParams]);

  const handleImage = e => {
    const file = e.target.files[0];
    if (!file) return;
    if (!['image/png','image/jpeg','image/webp'].includes(file.type)) { setFormErr('Only PNG, JPEG, WebP allowed'); return; }
    if (file.size > 5 * 1024 * 1024) { setFormErr('Image must be under 5MB'); return; }
    setImage(file); setFormErr('');
  };

  const submitPost = async e => {
    e.preventDefault();
    if (!form.title.trim()) { setFormErr('Title is required'); return; }
    if (!form.body.trim())  { setFormErr('Body is required');  return; }
    setSubmitting(true); setFormErr('');
    const fd = new FormData();
    fd.append('title', form.title.trim());
    fd.append('body',  form.body.trim());
    if (image) fd.append('image', image);
    try {
      const r    = await fetch(`${API}/channels/${channelId}/posts`, { method:'POST', credentials:'include', body:fd });
      const data = await r.json();
      if (data.result === 'Success') {
        setForm({ title:'', body:'' }); setImage(null); setShowForm(false);
        setPage(1); loadPosts();
      } else setFormErr(data.message);
    } catch { setFormErr('Network error'); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="page-container">
      <button className="btn-secondary" style={{marginBottom:16}} onClick={() => router.push('/channels')}>
        ← Back
      </button>

      <div className={styles.header}>
        <div>
          <h1># {channel?.name || 'Channel'}</h1>
          {channel?.description && <p className={styles.desc}>{channel.description}</p>}
        </div>
        {user
          ? <button className="btn-primary" onClick={() => setShowForm(f => !f)}>
              {showForm ? 'Cancel' : '+ New Post'}
            </button>
          : <p style={{fontSize:'0.875rem',color:'#6b778c'}}>Sign in to post</p>
        }
      </div>

      {/* New post form */}
      {showForm && user && (
        <div className="card">
          <h3 style={{marginBottom:16}}>New Post</h3>
          <form onSubmit={submitPost}>
            <div className="form-group">
              <label htmlFor="ptitle">Title *</label>
              <input id="ptitle" type="text" maxLength={255} value={form.title}
                onChange={e => setForm({...form, title:e.target.value})} required />
            </div>
            <div className="form-group">
              <label htmlFor="pbody">Body *</label>
              <textarea id="pbody" rows={5} value={form.body}
                onChange={e => setForm({...form, body:e.target.value})} required />
            </div>
            <div className="form-group">
              <label htmlFor="pimage">Screenshot (optional — PNG/JPEG/WebP, max 5MB)</label>
              <input id="pimage" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImage} />
            </div>
            {formErr && <p className="error-msg" role="alert">{formErr}</p>}
            <button className="btn-primary" type="submit" disabled={submitting}>
              {submitting ? 'Posting…' : 'Submit Post'}
            </button>
          </form>
        </div>
      )}

      {loading && <p style={{color:'#6b778c'}}>Loading posts…</p>}
      {error   && <p className="error-msg" role="alert">{error}</p>}

      {!loading && !error && posts.length === 0 && (
        <div className="empty-state">No posts yet. {user ? 'Be the first!' : 'Sign in to post.'}</div>
      )}

      <div className={styles.list}>
        {posts.map(post => (
          <div key={post.id} className={`card ${styles.postCard}`}>
            <div className={styles.postTop}>
              <VoteButtons
                targetType="post" targetId={post.id}
                upVotes={post.upVotes} downVotes={post.downVotes} myVote={post.myVote}
                onVoted={loadPosts}
              />
              <div className={styles.postContent}>
                <button className={styles.postTitle}
                  onClick={() => setOpenPost(prev => prev === post.id ? null : post.id)}
                  aria-expanded={openPost === post.id}>
                  {post.title}
                </button>
                <p className={styles.postMeta}>
                  by <strong>{post.userName}</strong> · {new Date(post.createdAt).toLocaleDateString()} · {post.replyCount} repl{post.replyCount === 1 ? 'y' : 'ies'}
                </p>

                {openPost === post.id && (
                  <div className={styles.expanded}>
                    <p className={styles.postBody}>{post.body}</p>
                    {post.image && (
                      <img src={`${API}/images/${post.image}`} alt="Post attachment"
                        className={styles.postImage} onError={e => e.target.style.display='none'} 
                        />
                    )}
                    <Replies postId={post.id} />
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {pages > 1 && (
        <div className="pagination">
          <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p-1)}>← Prev</button>
          <span>Page {page} of {pages}</span>
          <button className="btn-secondary" disabled={page >= pages} onClick={() => setPage(p => p+1)}>Next →</button>
        </div>
      )}
    </div>
  );
}
