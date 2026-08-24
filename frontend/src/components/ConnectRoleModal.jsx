import { useState } from 'react';
import api from '../services/api';

export default function ConnectRoleModal({ isOpen, onClose, targetUser, onConnectSuccess }) {
  const [role, setRole] = useState('Peer');
  const [loading, setLoading] = useState(false);

  if (!isOpen || !targetUser) return null;

  const handleSend = async () => {
    try {
      setLoading(true);
      await api.post('/connections/request', {
        recipientId: targetUser._id,
        relationshipRole: role
      });
      if (onConnectSuccess) onConnectSuccess();
      if (onClose) onClose();
      alert(`🤝 Connection request sent to ${targetUser.name} as ${role}!`);
    } catch (err) {
      console.error('Error connecting:', err);
      alert(err.response?.data?.message || 'Failed to send request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px', width: '90%', padding: '1.75rem' }}>
        <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>🤝 Connect with {targetUser.name}</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
          Select the relationship role for your peer connection:
        </p>

        <select className="select" value={role} onChange={(e) => setRole(e.target.value)} style={{ marginBottom: '1.5rem' }}>
          <option value="Peer">Peer / Study Partner</option>
          <option value="Student-Tutor">Student → Tutor (I want to learn)</option>
          <option value="Tutor-Learner">Tutor → Learner (I want to mentor)</option>
        </select>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={handleSend} disabled={loading}>
            {loading ? 'Sending...' : 'Send Request'}
          </button>
        </div>
      </div>
    </div>
  );
}
