import { useState, useEffect } from 'react';
import api from '../services/api';

export default function CalendarPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await api.get('/tutoring/sessions/my');
      setSessions(res.data || []);
    } catch (err) {
      console.error('Error fetching sessions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (sessionId, status) => {
    try {
      await api.put(`/tutoring/sessions/${sessionId}/status`, { status });
      fetchSessions();
      alert(`Session marked as ${status}!`);
    } catch (err) {
      console.error('Error updating session:', err);
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>📅 My Tutoring Calendar</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Manage scheduled mentorship sessions and joint study hours</p>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading sessions...</p>
      ) : sessions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>No scheduled sessions found.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {sessions.map((s) => (
            <div key={s._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                  <span className="badge badge-primary">{s.skill}</span>
                  <span className="badge badge-gold">{s.status}</span>
                </div>
                <p style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                  Tutor: {s.tutor?.name} | Learner: {s.learner?.name}
                </p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Scheduled: {new Date(s.scheduledTime).toLocaleString()} ({s.durationMinutes} min)
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {s.status === 'requested' && (
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => handleUpdateStatus(s._id, 'scheduled')}>
                    Confirm Session
                  </button>
                )}
                {s.status === 'scheduled' && (
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => handleUpdateStatus(s._id, 'completed')}>
                    Complete Session (+20 pts)
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
