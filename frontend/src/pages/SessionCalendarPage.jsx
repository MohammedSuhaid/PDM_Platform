import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PostSessionModal from '../components/PostSessionModal';

export default function SessionCalendarPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [isAcceptingSessions, setIsAcceptingSessions] = useState(user?.isAcceptingSessions !== false);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  // Rating Modal State
  const [ratingSession, setRatingSession] = useState(null);

  const isTutor = user?.role === 'tutor' || user?.roles?.includes('tutor');

  useEffect(() => {
    fetchSessions();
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

  const fetchSessions = async () => {
    try {
      setLoading(true);
      // Calls /api/tutoring/sessions dynamically using active auth user session
      const res = await api.get('/tutoring/sessions');
      setSessions(res.data || []);
    } catch (err) {
      console.error('Error fetching sessions:', err);
      showToast?.({
        type: 'error',
        title: 'Error Loading Calendar',
        message: 'Could not fetch scheduled sessions'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (sessionId, status) => {
    try {
      await api.put(`/tutoring/sessions/${sessionId}/status`, { status });
      showToast?.({
        type: 'success',
        title: 'Status Updated',
        message: `Session has been marked as ${status}!`
      });
      fetchSessions();
    } catch (err) {
      console.error('Error updating status:', err);
      showToast?.({
        type: 'error',
        title: 'Update Error',
        message: err.response?.data?.message || 'Could not update session status'
      });
    }
  };

  const filteredSessions = sessions.filter((s) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return s.status === 'pending' || s.status === 'requested';
    return s.status === filter;
  });

  return (
    <div className="container" style={{ padding: '2rem 1rem', maxWidth: '900px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)' }}>
            📅 Tutoring Session Calendar
          </h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Track pending requests, confirmed meetings, and completed mentorship hours.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={fetchSessions}>
          🔄 Refresh
        </button>
      </div>

      {/* Tutor Availability Toggle Banner */}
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
                  ? 'Your profile is active in search & discovery feeds. Learners can request 1 session per day.'
                  : 'You have paused incoming 1-on-1 session requests. Existing scheduled sessions remain valid.'}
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

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {['all', 'pending', 'scheduled', 'completed', 'cancelled'].map((tab) => (
          <button
            key={tab}
            type="button"
            className={`btn btn-sm ${filter === tab ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setFilter(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Sessions Content */}
      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading active tutoring calendar...
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>No sessions found under &quot;{filter}&quot;.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredSessions.map((s) => {
            const currentUid = user?._id?.toString();
            const tutorUid = (s.tutor?._id || s.tutor)?.toString();
            const isTutor = currentUid === tutorUid;

            const counterpart = isTutor ? s.learner : s.tutor;
            const counterpartName = counterpart?.name || (isTutor ? 'Student' : 'Tutor');
            const counterpartAvatar = counterpart?.avatar;

            const isPending = s.status === 'pending' || s.status === 'requested';
            const isScheduled = s.status === 'scheduled';
            const isCompleted = s.status === 'completed';

            return (
              <div key={s._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  {counterpartAvatar ? (
                    <img
                      src={counterpartAvatar}
                      alt={counterpartName}
                      style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, var(--primary), #818cf8)',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700
                      }}
                    >
                      {counterpartName.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                      <span className="badge badge-primary">{s.skill}</span>
                      <span
                        className={`badge ${
                          isCompleted ? 'badge-primary' : isScheduled ? 'badge-gold' : 'badge-subtle'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>

                    <p style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                      {isTutor ? `Tutoring: ${counterpartName}` : `Mentor: ${counterpartName}`}
                    </p>

                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      🕒 {new Date(s.scheduledTime).toLocaleString()} ({s.durationMinutes || 60} mins)
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {isPending && isTutor && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-xs"
                        onClick={() => handleUpdateStatus(s._id, 'scheduled')}
                      >
                        ✓ Confirm Session
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => handleUpdateStatus(s._id, 'cancelled')}
                      >
                        Decline
                      </button>
                    </>
                  )}

                  {isPending && !isTutor && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => handleUpdateStatus(s._id, 'cancelled')}
                    >
                      Cancel Request
                    </button>
                  )}

                  {(isScheduled || s.status === 'in-progress') && (
                    <>
                      <a
                        href={`/tutoring/room/${s._id}`}
                        className="btn btn-outline btn-xs"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', borderColor: 'var(--primary)', color: 'var(--primary)' }}
                      >
                        🎥 Enter Teaching Room
                      </a>
                      {isTutor && (
                        <button
                          type="button"
                          className="btn btn-primary btn-xs"
                          onClick={() => handleUpdateStatus(s._id, 'completed')}
                        >
                          ✓ Settle Escrow (+20 pts)
                        </button>
                      )}
                    </>
                  )}

                  {isCompleted && (
                    <button
                      type="button"
                      className="btn btn-gold btn-xs"
                      onClick={() => setRatingSession(s)}
                    >
                      ⭐ Rate Session
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Post-Session Evaluation Modal */}
      {ratingSession && (
        <PostSessionModal
          session={ratingSession}
          isOpen={Boolean(ratingSession)}
          onClose={() => setRatingSession(null)}
          onSuccess={fetchSessions}
        />
      )}
    </div>
  );
}
