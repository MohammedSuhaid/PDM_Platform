import { useState, useEffect } from 'react';
import api from '../services/api';

export default function TutoringPage() {
  const [skill, setSkill] = useState('');
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/tutoring/matches?skill=${encodeURIComponent(skill)}`);
      setMatches(res.data || []);
    } catch (err) {
      console.error('Error finding matches:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async (tutorId) => {
    try {
      await api.post('/tutoring/request', {
        tutorId,
        skill: skill || 'General Mentorship',
        scheduledTime: new Date(Date.now() + 86400000)
      });
      alert('🎓 Session requested successfully! Check your Calendar page.');
    } catch (err) {
      console.error('Error requesting session:', err);
      alert('Failed to request session');
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>🎓 Tutoring & Skill Matching</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Find mentors based on Elo reputation and mutual skill-swap algorithms</p>

      <div style={{ display: 'flex', gap: '1rem', maxWidth: '600px', marginBottom: '2rem' }}>
        <input
          className="input"
          placeholder="Enter skill you want to learn (e.g. React, Python)..."
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button type="button" className="btn btn-primary" onClick={handleSearch} disabled={loading}>
          {loading ? 'Searching...' : 'Find Matches'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {matches.map((m) => (
          <div key={m.tutor?._id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <img src={m.tutor?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'} alt={m.tutor?.name} style={{ width: '40px', height: '40px', borderRadius: '50%' }} />
                <div>
                  <p style={{ fontWeight: 700, fontSize: '0.95rem' }}>{m.tutor?.name}</p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>⚡ Elo {m.tutor?.reputation?.elo || 1200}</span>
                </div>
              </div>
              <span className="badge badge-gold">{m.matchScore}% Match</span>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Can Teach: {(m.tutor?.skillsTeach || []).join(', ')}</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Wants to Learn: {(m.tutor?.skillsLearn || []).join(', ')}</p>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ width: '100%' }} onClick={() => handleRequest(m.tutor?._id)}>
              Request 1-on-1 Session
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
