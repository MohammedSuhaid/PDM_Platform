/**
 * DiscoveryFeed.jsx
 *
 * F14 & F15 — Discovery Feed UI (Member 3 / Raisa).
 * Displays potential tutor matches ranked by:
 * score = w1*teachRep + w2*learnRep + w3*availabilityOverlap + w4*proximity
 */

import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

function MatchCard({ match, onRequestSession }) {
  const scorePercent = Math.round((match.score || 0) * 100);
  const isAvailable = match.isAcceptingSessions !== false;
  const tutorId = match.userId || match._id;

  return (
    <div className="card" style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      gap: '1rem',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      padding: '1.25rem',
      background: 'var(--bg-card)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
        <Link
          to={`/profile/${tutorId}`}
          style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', textDecoration: 'none', color: 'inherit' }}
          title="View public profile"
        >
          <img
            src={match.avatarUrl || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(match.name)}`}
            alt={`${match.name}'s avatar`}
            style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border)' }}
          />
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>{match.name}</h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Can teach <strong style={{ color: 'var(--primary)' }}>{match.matchedSkill}</strong>
            </p>
          </div>
        </Link>
        <span className={`badge ${isAvailable ? 'badge-success' : 'badge-subtle'}`} style={{ fontSize: '0.7rem' }}>
          {isAvailable ? '🟢 Taking 1-on-1' : '⏸️ Paused'}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', background: 'var(--bg-subtle)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
          <span style={{ color: 'var(--text-muted)' }}>Overall Match:</span>
          <strong style={{ color: '#10b981' }}>{scorePercent}%</strong>
        </div>
        {typeof match.breakdown?.availabilityOverlap === 'number' && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <span>Schedule Overlap:</span>
            <span>{Math.round(match.breakdown.availabilityOverlap * 100)}%</span>
          </div>
        )}
        {typeof match.breakdown?.teachRepNorm === 'number' && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <span>Teaching Rep:</span>
            <span>{Math.round(match.breakdown.teachRepNorm * 100)} / 100</span>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <Link
          to={`/profile/${tutorId}`}
          className="btn btn-outline btn-sm"
          style={{ flex: 1, textDecoration: 'none', fontWeight: 600, minWidth: '120px' }}
        >
          👤 View Profile
        </Link>
        <button
          type="button"
          className={`btn ${isAvailable ? 'btn-primary' : 'btn-outline'} btn-sm`}
          style={{ flex: 1.5, opacity: isAvailable ? 1 : 0.7, minWidth: '160px' }}
          disabled={!isAvailable}
          onClick={() => onRequestSession(match)}
        >
          {isAvailable ? 'Request 1-on-1' : 'Paused'}
        </button>
      </div>
    </div>
  );
}

export default function DiscoveryFeed() {
  const [matches, setMatches] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchFeed = useCallback(async (pageNum) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/discovery/feed?page=${pageNum}`);
      setMatches(res.data?.results || []);
      setTotal(res.data?.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed(page);
  }, [page, fetchFeed]);

  const handleRequestSession = async (match) => {
    if (match.isAcceptingSessions === false) {
      alert('This tutor is currently not taking 1-on-1 session requests.');
      return;
    }
    try {
      await api.post('/tutoring/request', {
        tutorId: match.userId,
        skill: match.matchedSkill || 'Mentorship',
        scheduledTime: new Date(Date.now() + 86400000)
      });
      alert(`🎓 Session requested with ${match.name}! Check your Calendar.`);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to request session: ' + err.message);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Finding optimal peer matches…</div>;
  if (error) return <div style={{ color: 'var(--accent-rose, #ef4444)', padding: '1rem', background: 'rgba(239,68,68,0.1)', borderRadius: '8px' }}>Couldn't load discovery matches: {error}</div>;
  if (matches.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem 1rem', background: 'var(--bg-card)', borderRadius: '12px', border: '1px dashed rgba(255,255,255,0.1)' }}>
        <p style={{ fontSize: '1.1rem', fontWeight: 600 }}>No tutor matches found yet</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Add skills you want to learn in your profile preferences to trigger the multi-factor discovery engine.</p>
      </div>
    );
  }

  return (
    <div className="discovery-feed" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem' }}>
        {matches.map((m) => (
          <MatchCard key={m.userId} match={m} onRequestSession={handleRequestSession} />
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Previous
        </button>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Page {page} · {total} ranked matches
        </span>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page * matches.length >= total}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
