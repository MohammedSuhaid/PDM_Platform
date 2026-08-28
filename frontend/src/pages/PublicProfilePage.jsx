import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ConnectButton from '../components/ConnectButton';

export default function PublicProfilePage() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProfile();
  }, [id]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/users/${id}`);
      setProfile(res.data);
    } catch (err) {
      console.error('Error fetching profile:', err);
      setError('User profile could not be loaded');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading profile portfolio...
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="container" style={{ padding: '3rem 1rem', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '500px', margin: '0 auto' }}>
          <h3>Profile Not Found</h3>
          <p style={{ color: 'var(--text-muted)', margin: '1rem 0' }}>The requested academic profile does not exist or has been removed.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/network')}>
            Return to Network
          </button>
        </div>
      </div>
    );
  }

  const isSelf = currentUser?._id === profile._id;
  const initials = profile.name
    ? profile.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  return (
    <div className="container" style={{ maxWidth: '850px', padding: '2rem 1rem' }}>
      {/* Profile Header Card */}
      <div className="card" style={{ marginBottom: '1.5rem', position: 'relative', overflow: 'hidden' }}>
        <div
          style={{
            height: '90px',
            background: 'linear-gradient(135deg, var(--primary), #6366f1)',
            margin: '-1.5rem -1.5rem 1.5rem -1.5rem',
            opacity: 0.85
          }}
        />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginTop: '-45px', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem' }}>
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt={profile.name}
                style={{
                  width: '88px',
                  height: '88px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '4px solid var(--bg-card)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                }}
              />
            ) : (
              <div
                style={{
                  width: '88px',
                  height: '88px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--primary), #818cf8)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '1.85rem',
                  border: '4px solid var(--bg-card)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                }}
              >
                {initials}
              </div>
            )}

            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.2rem' }}>
                {profile.name}
              </h1>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="badge badge-primary">{profile.role || 'student'}</span>
                <span className="badge badge-gold">⚡ Elo {profile.reputation?.elo || 1200}</span>
                {profile.role === 'tutor' && (
                  <span className={`badge ${profile.isAcceptingSessions !== false ? 'badge-success' : 'badge-subtle'}`}>
                    {profile.isAcceptingSessions !== false ? '🟢 Taking 1-on-1 Sessions' : '⏸️ Not Taking Sessions'}
                  </span>
                )}
                {profile.tokenBalance !== undefined && isSelf && (
                  <span className="badge badge-subtle">🪙 {profile.tokenBalance} Tokens</span>
                )}
              </div>
            </div>
          </div>

          {!isSelf && (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {profile.role === 'tutor' && (
                <button
                  type="button"
                  className={`btn ${profile.isAcceptingSessions !== false ? 'btn-primary' : 'btn-outline'} btn-sm`}
                  disabled={profile.isAcceptingSessions === false}
                  onClick={() => navigate(`/tutoring/discovery?search=${encodeURIComponent(profile.name)}`)}
                >
                  {profile.isAcceptingSessions !== false ? '📅 Book 1-on-1' : '⏸️ Sessions Paused'}
                </button>
              )}
              <ConnectButton targetUser={profile} size="sm" />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => navigate(`/messages?recipient=${profile._id}`)}
              >
                💬 Message
              </button>
            </div>
          )}
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginTop: '0.5rem' }}>
          {profile.bio || 'This user has not yet authored a public biography.'}
        </p>
      </div>

      {/* Session & Explanation Detailed Star Statistics (Item 2) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <StarDistributionModule
          title="Mentorship & Tutoring Sessions"
          icon="🤝"
          totalLabel="Completed Sessions"
          totalCount={profile.sessionStats?.totalCompleted || 0}
          averageRating={profile.sessionStats?.averageRating || 5.0}
          ratingTotal={profile.sessionStats?.ratedCount || 0}
          distribution={profile.sessionStats?.starDistribution || {}}
        />

        <StarDistributionModule
          title="Authored Explanations & Lessons"
          icon="📚"
          totalLabel="Published Lessons"
          totalCount={profile.explanationStats?.totalPublished || 0}
          averageRating={profile.explanationStats?.averageRating || 5.0}
          ratingTotal={profile.explanationStats?.totalReviewsReceived || 0}
          distribution={profile.explanationStats?.starDistribution || {}}
        />
      </div>

      {/* Skills Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Can Teach */}
        <div className="card">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-main)' }}>
            🎓 Teaching Proficiencies
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {(profile.skillsTeach || []).length > 0 ? (
              profile.skillsTeach.map((s, idx) => (
                <span key={idx} className="badge badge-primary">{s}</span>
              ))
            ) : (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No teaching skills specified.</p>
            )}
          </div>
        </div>

        {/* Wants to Learn */}
        <div className="card">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-main)' }}>
            🎯 Learning Goals
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {(profile.skillsLearn || []).length > 0 ? (
              profile.skillsLearn.map((s, idx) => (
                <span key={idx} className="badge badge-gold">{s}</span>
              ))
            ) : (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No learning goals specified.</p>
            )}
          </div>
        </div>
      </div>

      {/* Weekly Availability Schedule */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-main)' }}>
          🗓️ Weekly Availability Schedule
        </h3>
        {(profile.weeklyAvailability || []).length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
            {profile.weeklyAvailability.map((slot, idx) => (
              <div
                key={idx}
                style={{
                  padding: '0.75rem',
                  borderRadius: '8px',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)'
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>{slot.day}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {slot.startTime} – {slot.endTime}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No weekly availability hours published.</p>
        )}
      </div>

      {/* Reputation Badges */}
      {(profile.reputation?.badges || []).length > 0 && (
        <div className="card">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-main)' }}>
            🏆 Academic Accolades & Badges
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {profile.reputation.badges.map((badge, idx) => (
              <span key={idx} className="badge badge-gold">⭐ {badge}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StarDistributionModule({ title, icon, totalLabel, totalCount, averageRating, ratingTotal, distribution = {} }) {
  const maxCount = Math.max(1, ...Object.values(distribution));

  return (
    <div className="card" style={{ flex: 1, minWidth: '300px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)' }}>
            <span>{icon}</span> {title}
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {totalLabel}: <strong style={{ color: 'var(--text-main)' }}>{totalCount || 0}</strong>
          </span>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#f59e0b', lineHeight: 1 }}>
            ★ {typeof averageRating === 'number' ? averageRating.toFixed(1) : (averageRating || '5.0')}
          </div>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            {ratingTotal || 0} reviews
          </span>
        </div>
      </div>

      {/* Breakdown Rows: 5★ down to 1★ */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
        {[5, 4, 3, 2, 1].map((stars) => {
          const count = distribution[stars] || 0;
          const pct = ratingTotal > 0 ? Math.round((count / ratingTotal) * 100) : 0;
          const barWidth = maxCount > 0 ? Math.round((count / maxCount) * 100) : 0;

          return (
            <div key={stars} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.8rem' }}>
              <span style={{ width: '28px', color: '#f59e0b', fontWeight: 700, textAlign: 'right' }}>
                {stars}★
              </span>

              <div
                style={{
                  flex: 1,
                  height: '8px',
                  background: 'var(--bg-subtle, rgba(255,255,255,0.06))',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  position: 'relative'
                }}
              >
                <div
                  style={{
                    width: `${barWidth}%`,
                    height: '100%',
                    background: stars >= 4 ? '#10b981' : stars === 3 ? '#f59e0b' : '#ef4444',
                    borderRadius: '4px',
                    transition: 'width 0.4s ease'
                  }}
                />
              </div>

              <span style={{ width: '56px', color: 'var(--text-muted)', fontSize: '0.75rem', textAlign: 'right' }}>
                {count} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
