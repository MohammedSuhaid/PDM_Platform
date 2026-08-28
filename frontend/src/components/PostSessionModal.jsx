import { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function PostSessionModal({ session, sessionId, partnerName, partnerId, isOpen = true, onClose, onSuccess }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [rating, setRating] = useState(5);
  const [clarity, setClarity] = useState(5);
  const [depth, setDepth] = useState(5);
  const [structure, setStructure] = useState(5);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const activeSessionId = session?._id || sessionId;
  if (!activeSessionId) return null;

  const currentUserId = user?._id?.toString() || '';
  const learnerId = (session?.learner?._id || session?.learner)?.toString();
  const tutorId = (session?.tutor?._id || session?.tutor)?.toString();

  const isLearner = currentUserId === learnerId;
  const targetUserId = partnerId || (isLearner ? tutorId : learnerId);
  const targetUserObj = isLearner ? session?.tutor : session?.learner;
  const targetName = partnerName || (typeof targetUserObj === 'object' && targetUserObj?.name ? targetUserObj.name : (isLearner ? 'Tutor' : 'Student'));
  const roleLabel = isLearner ? 'Tutor' : 'Peer / Student';

  const handleRubricChange = (field, val) => {
    const num = Number(val);
    const newClarity = field === 'clarity' ? num : clarity;
    const newDepth = field === 'depth' ? num : depth;
    const newStructure = field === 'structure' ? num : structure;
    if (field === 'clarity') setClarity(num);
    if (field === 'depth') setDepth(num);
    if (field === 'structure') setStructure(num);

    const composite = Math.max(1, Math.min(5, Math.round(0.40 * newClarity + 0.35 * newDepth + 0.25 * newStructure)));
    setRating(composite);
  };

  const handleStarClick = (star) => {
    setRating(star);
    setClarity(star);
    setDepth(star);
    setStructure(star);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await api.post(`/tutoring/sessions/${activeSessionId}/rate`, {
        targetUserId,
        rating: Number(rating),
        rubricScores: {
          clarity: Number(clarity),
          depth: Number(depth),
          structure: Number(structure)
        },
        comments
      });

      const tokenDelta = (Number(rating) - 3) * 5;
      const tokenMsg = tokenDelta > 0
        ? ` (+${tokenDelta} tokens awarded to ${targetName})`
        : tokenDelta < 0
        ? ` (${tokenDelta} tokens deducted from ${targetName})`
        : '';

      showToast?.({
        type: 'success',
        title: '⭐ Rating Submitted',
        message: `Your evaluation of ${targetName} was submitted. Elo reputation updated!${tokenMsg}`
      });

      onSuccess?.(res.data);
      onClose();
    } catch (err) {
      console.error('Error submitting rating:', err);
      showToast?.({
        type: 'error',
        title: 'Rating Error',
        message: err.response?.data?.message || 'Could not submit evaluation'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1100,
        padding: '1rem'
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{ width: '100%', maxWidth: '500px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
            ⭐ Evaluate {roleLabel}: {targetName}
          </h3>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
          Your rating directly contributes to {targetName}&apos;s verified peer Elo reputation and community trust score.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          {/* Overall 5-Star Selection */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.4rem' }}>
              Overall Experience Rating:
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleStarClick(star)}
                  style={{
                    background: star <= rating ? 'var(--accent-gold, #f59e0b)' : 'var(--bg-subtle)',
                    color: star <= rating ? '#000' : 'var(--text-muted)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '0.4rem 0.8rem',
                    fontSize: '1rem',
                    cursor: 'pointer',
                    fontWeight: 700
                  }}
                >
                  ★ {star}
                </button>
              ))}
            </div>
          </div>

          {/* Multi-Criteria Rubrics */}
          <div style={{ background: 'var(--bg-subtle)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Rubric Assessment Dimensions:
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.2rem' }}>
                <span>Technical Clarity:</span>
                <strong>{clarity}/5</strong>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                value={clarity}
                onChange={(e) => handleRubricChange('clarity', e.target.value)}
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.2rem' }}>
                <span>Subject Depth & Knowledge:</span>
                <strong>{depth}/5</strong>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                value={depth}
                onChange={(e) => handleRubricChange('depth', e.target.value)}
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.2rem' }}>
                <span>Structure & Engagement:</span>
                <strong>{structure}/5</strong>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                value={structure}
                onChange={(e) => handleRubricChange('structure', e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          {/* Feedback Commentary */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.4rem' }}>
              Feedback & Comments:
            </label>
            <textarea
              className="textarea"
              placeholder="What made this session effective? Constructive feedback..."
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows={3}
            />
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Evaluation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
