import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function TutoringDiscoveryPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(user?.role === 'tutor' ? 'students' : 'tutors');
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAcceptingSessions, setIsAcceptingSessions] = useState(user?.isAcceptingSessions !== false);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const isTutor = user?.role === 'tutor' || user?.roles?.includes('tutor');

  // Booking Modal State
  const [selectedPeer, setSelectedPeer] = useState(null);
  const [bookingSkill, setBookingSkill] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  useEffect(() => {
    fetchDiscovery();
    if (isTutor) {
      api.get('/tutoring/availability').then(res => {
        if (res.data?.isAcceptingSessions !== undefined) {
          setIsAcceptingSessions(res.data.isAcceptingSessions);
        }
      }).catch(console.error);
    }
  }, [activeTab, user?._id]);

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

  const fetchDiscovery = async (customSkill = skillFilter, customSearch = search) => {
    try {
      setLoading(true);
      const targetRole = activeTab === 'tutors' ? 'tutor' : 'student';
      const params = new URLSearchParams();
      params.append('role', targetRole);
      if (customSkill) params.append('skill', customSkill);
      if (customSearch) params.append('search', customSearch);

      const res = await api.get(`/users/discovery?${params.toString()}`);
      setResults(res.data || []);
    } catch (err) {
      console.error('Error loading discovery:', err);
      showToast?.({
        type: 'error',
        title: 'Discovery Failed',
        message: 'Could not load community members'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDiscovery(skillFilter, search);
  };

  const handleOpenBooking = (peer) => {
    if (peer.isAcceptingSessions === false) {
      showToast?.({
        type: 'warning',
        title: 'Tutor Unavailable',
        message: 'This tutor is currently not accepting 1-on-1 session requests.'
      });
      return;
    }
    setSelectedPeer(peer);
    setBookingSkill(peer.skillsTeach?.[0] || peer.skillsLearn?.[0] || 'General Mentorship');
    // Default tomorrow at 10:00 AM
    const tomorrow = new Date(Date.now() + 86400000);
    tomorrow.setHours(10, 0, 0, 0);
    setScheduledDate(tomorrow.toISOString().slice(0, 16));
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedPeer) return;

    try {
      setBookingSubmitting(true);
      await api.post('/tutoring/request', {
        tutorId: selectedPeer._id,
        tutor: selectedPeer._id,
        studentId: user?._id,
        skill: bookingSkill,
        scheduledTime: new Date(scheduledDate).toISOString(),
        durationMinutes: 60,
        status: 'pending'
      });

      showToast?.({
        type: 'success',
        title: 'Session Requested',
        message: `Mentorship request sent to ${selectedPeer.name}!`
      });
      setSelectedPeer(null);
    } catch (err) {
      console.error('Booking error:', err);
      showToast?.({
        type: 'error',
        title: 'Booking Error',
        message: err.response?.data?.message || 'Could not request session'
      });
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)' }}>
          🔍 Tutoring & Academic Discovery
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Discover verified mentors and peer study partners filtered by academic expertise and Elo reputation.
        </p>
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
                  ? 'Your profile accepts 1 session request per learner per day.'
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

      {/* Role Tabs */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <button
          type="button"
          className={`btn ${activeTab === 'tutors' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('tutors')}
        >
          🎓 Qualified Tutors ({activeTab === 'tutors' ? results.length : '...'})
        </button>
        <button
          type="button"
          className={`btn ${activeTab === 'students' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('students')}
        >
          🎒 Students Seeking Mentors ({activeTab === 'students' ? results.length : '...'})
        </button>
      </div>

      {/* Search & Filter Bar */}
      <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
        <input
          className="input"
          placeholder="Search by name or bio..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: '1 1 240px' }}
        />
        <input
          className="input"
          placeholder="Filter by skill (e.g. React, Algorithms)..."
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          style={{ flex: '1 1 200px' }}
        />
        <button type="submit" className="btn btn-primary">
          Filter Directory
        </button>
      </form>

      {/* Results Grid */}
      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading active community members...
        </div>
      ) : results.length === 0 ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)' }}>No members found matching your query.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {results.map((peer) => {
            const initials = peer.name
              ? peer.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
              : '?';

            return (
              <div key={peer._id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.8rem' }}>
                    {peer.avatar ? (
                      <img
                        src={peer.avatar}
                        alt={peer.name}
                        style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', cursor: 'pointer' }}
                        onClick={() => navigate(`/profile/${peer._id}`)}
                      />
                    ) : (
                      <div
                        onClick={() => navigate(`/profile/${peer._id}`)}
                        style={{
                          width: '48px',
                          height: '48px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, var(--primary), #818cf8)',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '1rem',
                          cursor: 'pointer'
                        }}
                      >
                        {initials}
                      </div>
                    )}
                    <div style={{ flex: 1 }}>
                      <h3
                        style={{ fontSize: '1.05rem', fontWeight: 700, cursor: 'pointer', color: 'var(--text-main)' }}
                        onClick={() => navigate(`/profile/${peer._id}`)}
                      >
                        {peer.name}
                      </h3>
                      <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                        <span className="badge badge-gold">⚡ Elo {peer.reputation?.elo || 1200}</span>
                        <span className="badge badge-primary">{peer.role || 'student'}</span>
                        {peer.role === 'tutor' && (
                          <span className={`badge ${peer.isAcceptingSessions !== false ? 'badge-success' : 'badge-subtle'}`} style={{ fontSize: '0.7rem' }}>
                            {peer.isAcceptingSessions !== false ? '🟢 Taking 1-on-1' : '⏸️ Paused'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem', minHeight: '38px' }}>
                    {peer.bio || 'Active academic learner and peer educator on NexusEdu.'}
                  </p>

                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                      TEACHING CAPABILITIES:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginBottom: '0.6rem' }}>
                      {(peer.skillsTeach || []).length > 0 ? (
                        peer.skillsTeach.map((s, idx) => (
                          <span key={idx} className="badge badge-subtle">{s}</span>
                        ))
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>None specified</span>
                      )}
                    </div>

                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                      DESIRED LEARNING TOPICS:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                      {(peer.skillsLearn || []).length > 0 ? (
                        peer.skillsLearn.map((s, idx) => (
                          <span key={idx} className="badge badge-subtle">{s}</span>
                        ))
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>None specified</span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => navigate(`/profile/${peer._id}`)}
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    className={`btn ${peer.isAcceptingSessions !== false ? 'btn-primary' : 'btn-outline'} btn-sm`}
                    style={{ flex: 1, opacity: peer.isAcceptingSessions !== false ? 1 : 0.7 }}
                    disabled={peer.role === 'tutor' && peer.isAcceptingSessions === false}
                    onClick={() => handleOpenBooking(peer)}
                  >
                    {peer.role === 'tutor' && peer.isAcceptingSessions === false ? 'Currently Paused' : 'Book Session'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Modal */}
      {selectedPeer && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
          onClick={() => setSelectedPeer(null)}
        >
          <div
            className="card"
            style={{ width: '100%', maxWidth: '480px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem' }}>
              📅 Request 1-on-1 Session with {selectedPeer.name}
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Lock in a mentorship session. Tokens will be held in escrow until session completion.
            </p>

            <form onSubmit={handleConfirmBooking} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  Focus Topic / Skill:
                </label>
                <input
                  className="input"
                  value={bookingSkill}
                  onChange={(e) => setBookingSkill(e.target.value)}
                  placeholder="e.g. Graph Algorithms, React Hooks"
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  Date & Start Time:
                </label>
                <input
                  type="datetime-local"
                  className="input"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setSelectedPeer(null)}
                  disabled={bookingSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={bookingSubmitting}
                >
                  {bookingSubmitting ? 'Submitting...' : 'Confirm Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
