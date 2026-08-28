import { useState } from 'react';
import api from '../services/api';

export default function ShareModal({ isOpen, onClose, post, item: propItem, onShareSuccess }) {
  const [commentary, setCommentary] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [sharing, setSharing] = useState(false);

  const target = propItem || post;
  if (!isOpen || !target) return null;

  const isExplanation = Boolean(target.title && !target.content?.startsWith('http'));
  const authorName = target.author?.name || 'NexusEdu Peer';
  const authorAvatar = target.author?.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(authorName)}`;
  const title = target.title || (target.topic ? `#${target.topic}` : 'Peer Post');
  const textContent = target.content || target.description || '';

  const handleShare = async () => {
    try {
      setSharing(true);
      await api.post('/posts/share', {
        originalPostId: isExplanation ? undefined : target._id,
        sharedExplanationId: isExplanation ? target._id : undefined,
        commentary,
        visibility
      });
      setCommentary('');
      if (onShareSuccess) onShareSuccess();
      if (onClose) onClose();
      alert('🚀 Shared successfully to your timeline and social feed!');
    } catch (err) {
      console.error('Error sharing item:', err);
      alert(err.response?.data?.message || 'Failed to share');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.75)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 300,
      padding: '1rem'
    }}>
      <div className="card modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px', width: '100%', padding: '1.75rem', borderRadius: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>
            🚀 Share {isExplanation ? 'Explanation' : 'Post'}
          </h3>
          <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem' }}>
            Add Your Commentary (Optional)
          </label>
          <textarea
            className="input"
            rows={3}
            placeholder="Share your thoughts or context with your learning network..."
            value={commentary}
            onChange={(e) => setCommentary(e.target.value)}
            style={{ width: '100%', minHeight: '75px', resize: 'vertical' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Audience:</label>
          <select
            className="input"
            value={visibility}
            onChange={(e) => setVisibility(e.target.value)}
            style={{ padding: '0.3rem 0.6rem', fontSize: '0.85rem', width: 'auto' }}
          >
            <option value="public">🌐 Public (All Learners)</option>
            <option value="private">🔒 Private (Connections Only)</option>
          </select>
        </div>

        {/* Embedded Item Preview Card */}
        <div style={{
          background: 'rgba(255,255,255,0.03)',
          padding: '1rem',
          borderRadius: '10px',
          border: '1px solid rgba(255,255,255,0.1)',
          marginBottom: '1.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
            <img
              src={authorAvatar}
              alt={authorName}
              style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{authorName}</div>
              <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
                {isExplanation ? '💡 Explanation' : `#${target.topic || 'General'}`}
              </span>
            </div>
          </div>
          {isExplanation && (
            <h4 style={{ margin: '0.4rem 0', fontSize: '1rem', color: 'var(--accent-primary, #6366f1)' }}>
              {target.title}
            </h4>
          )}
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, lineHeight: '1.4' }}>
            {textContent.slice(0, 180)}{textContent.length > 180 ? '…' : ''}
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose} disabled={sharing}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleShare} disabled={sharing}>
            {sharing ? 'Sharing…' : '🚀 Publish Reshare'}
          </button>
        </div>
      </div>
    </div>
  );
}
