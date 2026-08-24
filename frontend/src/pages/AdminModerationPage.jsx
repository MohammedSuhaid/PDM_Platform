import { useState, useEffect } from 'react';
import api from '../services/api';

export default function AdminModerationPage() {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQueue();
  }, []);

  const fetchQueue = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/moderation-queue');
      setQueue(res.data || []);
    } catch (err) {
      console.error('Error loading moderation queue:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleModerate = async (id, action) => {
    try {
      await api.put(`/admin/moderate/${id}`, { action });
      fetchQueue();
      alert(`Explanation ${action}d successfully!`);
    } catch (err) {
      console.error('Error moderating explanation:', err);
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>🛡️ Admin Moderation Queue</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Review flagged lessons, peer reports, and maintain platform standards</p>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading moderation queue...</p>
      ) : queue.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>🎉 Moderation queue is completely clear! No flagged content.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {queue.map((item) => (
            <div key={item._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.3rem' }}>{item.title}</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--accent-rose)', marginBottom: '0.4rem' }}>
                  Flag Reason: {item.flagReason || 'Reported by community'}
                </p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Author: {item.author?.name} ({item.author?.email})</p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="btn btn-primary btn-xs" onClick={() => handleModerate(item._id, 'approve')}>
                  Approve (Unflag)
                </button>
                <button type="button" className="btn btn-outline btn-xs" onClick={() => handleModerate(item._id, 'reject')}>
                  Reject (Remove)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
