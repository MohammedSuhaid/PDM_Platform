import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DiscoveryFeed from '../components/DiscoveryFeed';

export default function TutoringPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('search'); // 'search' | 'discovery'
  const [skill, setSkill] = useState('');
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isAcceptingSessions, setIsAcceptingSessions] = useState(user?.isAcceptingSessions !== false);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const isTutor = user?.role === 'tutor' || user?.roles?.includes('tutor');

  useEffect(() => {
    handleSearch('');
    if (isTutor) {
      fetchAvailability();
    }
  }, [user?._id]);

  const fetchAvailability = async () => {
    try {
      const res = await api.get('/tutoring/availability');
      if (res.data?.isAcceptingSessions !== undefined) {
        setIsAcceptingSessions(res.data.isAcceptingSessions);
      }
    } catch (err) {
      console.error('Error fetching availability:', err);
    }
  };

  const handleToggleAvailability = async () => {
    try {
      setTogglingAvailability(true);
      const nextState = !isAcceptingSessions;
      const res = await api.put('/tutoring/availability', { isAcceptingSessions: nextState });
      setIsAcceptingSessions(res.data.isAcceptingSessions);
      showToast?.({
        type: 'success',
        title: res.data.isAcceptingSessions ? '🟢 Taking 1-on-1 Sessions' : '⏸️ 1-on-1 Sessions Paused',
        message: res.data.isAcceptingSessions
          ? 'Learners can now book 1-on-1 sessions with you.'
          : 'You are no longer accepting 1-on-1 session requests.'
      });
    } catch (err) {
      console.error('Error toggling availability:', err);
      showToast?.({
        type: 'error',
        title: 'Update Error',
        message: 'Could not update session availability'
      });
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleSearch = async (overrideSkill) => {
    try {
      setLoading(true);
      const querySkill = typeof overrideSkill === 'string' ? overrideSkill : skill;
      const res = await api.get(`/tutoring/matches?skill=${encodeURIComponent(querySkill || '')}`);
      setMatches(res.data || []);
    } catch (err) {
      console.error('Error finding matches:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async (tutorId, isAccepting) => {
    if (isAccepting === false) {
      showToast?.({
        type: 'warning',
        title: 'Tutor Unavailable',
        message: 'This tutor is currently not accepting 1-on-1 session requests.'
      });
      return;
    }
    try {
      await api.post('/tutoring/request', {
        tutorId,
        skill: skill || 'General Mentorship',
        scheduledTime: new Date(Date.now() + 86400000)
      });
      showToast?.({
        type: 'success',
        title: 'Session Requested',
        message: '🎓 Session requested successfully! Check your Calendar page.'
      });
    } catch (err) {
      console.error('Error requesting session:', err);
      showToast?.({
        type: 'error',
        title: 'Request Failed',
        message: err.response?.data?.message || 'Failed to request session'
      });
    }
  };

  const POPULAR_SKILLS = ['All', 'JavaScript', 'Python', 'React', 'Algorithms', 'Machine Learning', 'System Design', 'SQL'];

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>🎓 Tutoring & Skill Matching</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Find mentors based on Elo reputation, multi-factor overlap, and mutual skill-swap algorithms</p>

      {/* Tutor Availability Banner */}
      {isTutor && (
        <div
          className="card"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.5rem',
            padding: '1rem 1.25rem',
            background: isAcceptingSessions ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
            border: isAcceptingSessions ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '1.4rem' }}>{isAcceptingSessions ? '🟢' : '⏸️'}</span>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-main)' }}>
                {isAcceptingSessions ? 'Taking 1-on-1 Sessions (Active)' : 'Not Taking 1-on-1 Sessions (Paused)'}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {isAcceptingSessions
                  ? 'Your profile accepts 1 session request per learner per day.'
                  : 'You have paused new incoming requests. Existing sessions remain valid.'}
              </div>
            </div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${isAcceptingSessions ? 'btn-outline' : 'btn-primary'}`}
            onClick={handleToggleAvailability}
            disabled={togglingAvailability}
          >
            {togglingAvailability ? 'Updating...' : isAcceptingSessions ? 'Pause 1-on-1 Requests' : 'Resume Taking Requests'}
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '0.75rem', borderBottom: '1px solid var(--border-color, rgba(255,255,255,0.1))', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
        <button
          type="button"
          className={`btn ${activeTab === 'search' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('search')}
        >
          ⚡ Instant Skill Search
        </button>
        <button
          type="button"
          className={`btn ${activeTab === 'discovery' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('discovery')}
        >
          🌐 Multi-Factor Discovery Feed
        </button>
      </div>

      {activeTab === 'discovery' ? (
        <DiscoveryFeed />
      ) : (
        <>
          <div style={{ display: 'flex', gap: '1rem', maxWidth: '600px', marginBottom: '1rem' }}>
            <input
              className="input"
              placeholder="Enter skill you want to learn (e.g. React, Python)..."
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <button type="button" className="btn btn-primary" onClick={() => handleSearch()} disabled={loading}>
              {loading ? 'Searching...' : 'Find Matches'}
            </button>
          </div>

          {/* Quick Filter Chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '2rem' }}>
            {POPULAR_SKILLS.map((s) => {
              const isSelected = (s === 'All' && !skill) || skill.toLowerCase() === s.toLowerCase();
              return (
                <button
                  key={s}
                  type="button"
                  className={`btn btn-xs ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => {
                    const target = s === 'All' ? '' : s;
                    setSkill(target);
                    handleSearch(target);
                  }}
                  style={{ borderRadius: '999px' }}
                >
                  {s}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {matches.map((m) => {
              const isAvailable = m.tutor?.isAcceptingSessions !== false;
              const tutorId = m.tutor?._id || m.tutor?.id;
              return (
                <div key={tutorId} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <Link
                      to={`/profile/${tutorId}`}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', color: 'inherit' }}
                      title="View public profile and stats"
                    >
                      <img
                        src={m.tutor?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                        alt={m.tutor?.name}
                        style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border)' }}
                      />
                      <div>
                        <p style={{ fontWeight: 700, fontSize: '0.95rem', margin: 0, color: 'var(--text-main)' }}>
                          {m.tutor?.name}
                        </p>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>⚡ Elo {m.tutor?.reputation?.elo || 1200}</span>
                      </div>
                    </Link>
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                      <span className="badge badge-gold">{m.matchScore}% Match</span>
                      <span className={`badge ${isAvailable ? 'badge-success' : 'badge-subtle'}`} style={{ fontSize: '0.7rem' }}>
                        {isAvailable ? '🟢 Taking 1-on-1' : '⏸️ Paused'}
                      </span>
                    </div>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0' }}>Can Teach: {(m.tutor?.skillsTeach || []).join(', ')}</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0' }}>Wants to Learn: {(m.tutor?.skillsLearn || []).join(', ')}</p>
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
                      className={`btn btn-sm ${isAvailable ? 'btn-primary' : 'btn-outline'}`}
                      style={{ flex: 1.5, opacity: isAvailable ? 1 : 0.7, minWidth: '160px' }}
                      disabled={!isAvailable}
                      onClick={() => handleRequest(tutorId, isAvailable)}
                    >
                      {isAvailable ? 'Request 1-on-1' : 'Paused'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
