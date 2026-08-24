import { useState } from 'react';
import api from '../services/api';

export default function ShareModal({ isOpen, onClose, post, onShareSuccess }) {
  const [commentary, setCommentary] = useState('');
  const [sharing, setSharing] = useState(false);

  if (!isOpen || !post) return null;

  const handleShare = async () => {
    try {
      setSharing(true);
      await api.post(`/posts/${post._id}/share`, { commentary });
      setCommentary('');
      if (onShareSuccess) onShareSuccess();
      if (onClose) onClose();
      alert('🚀 Post shared successfully to your timeline!');
    } catch (err) {
      console.error('Error sharing post:', err);
      alert(err.response?.data?.message || 'Failed to share post');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px', width: '90%', padding: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>🚀 Share to Your Timeline</h3>
          <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
        </div>

        <textarea
          className="textarea"
          rows={3}
          placeholder="Add your thoughts or commentary regarding this post..."
          value={commentary}
          onChange={(e) => setCommentary(e.target.value)}
          style={{ marginBottom: '1.25rem' }}
        />

        {/* Post Preview Card */}
        <div style={{ background: 'var(--bg-subtle)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
            <img
              src={post.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
              alt={post.author?.name}
              style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }}
            />
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{post.author?.name}</span>
            <span className="badge badge-primary">{post.topic}</span>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{post.content}</p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={handleShare} disabled={sharing}>
            {sharing ? 'Sharing...' : 'Share Now'}
          </button>
        </div>
      </div>
    </div>
  );
}
