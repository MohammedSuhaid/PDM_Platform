import { useState } from 'react';
import api from '../services/api';

export default function CreateGroupChatModal({ isOpen, onClose, connections = [], onGroupCreated }) {
  const [groupName, setGroupName] = useState('');
  const [selectedPeers, setSelectedPeers] = useState([]);
  const [creating, setCreating] = useState(false);

  if (!isOpen) return null;

  const togglePeer = (id) => {
    setSelectedPeers((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleCreate = async () => {
    if (!groupName.trim()) {
      alert('Please enter a group name');
      return;
    }
    if (selectedPeers.length === 0) {
      alert('Please select at least one connected peer');
      return;
    }

    try {
      setCreating(true);
      const res = await api.post('/messages/conversations/group', {
        groupName,
        participantIds: selectedPeers
      });
      if (onGroupCreated) onGroupCreated(res.data);
      if (onClose) onClose();
      alert(`🎉 Group "${groupName}" created successfully!`);
    } catch (err) {
      console.error('Error creating group:', err);
      alert(err.response?.data?.message || 'Failed to create group');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px', width: '90%', padding: '1.75rem' }}>
        <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>👥 Create Study Group Chat</h3>

        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.4rem', color: 'var(--text-muted)' }}>Group Name</label>
          <input
            className="input"
            placeholder="e.g. React 19 Study Squad, CS Prep"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.4rem', color: 'var(--text-muted)' }}>Select Connected Peers</label>
          <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'var(--bg-subtle)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            {connections.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No accepted connections found to add.</p>
            ) : (
              connections.map((c) => {
                const peer = c.recipient?._id ? c.recipient : c.requester;
                const isSelected = selectedPeers.includes(peer._id);
                return (
                  <div
                    key={peer._id}
                    onClick={() => togglePeer(peer._id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.5rem',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      background: isSelected ? 'rgba(99, 102, 241, 0.15)' : 'transparent'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <img src={peer.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'} alt={peer.name} style={{ width: '28px', height: '28px', borderRadius: '50%' }} />
                      <span style={{ fontSize: '0.9rem' }}>{peer.name}</span>
                    </div>
                    <span>{isSelected ? '✅' : '⚪'}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={handleCreate} disabled={creating}>
            {creating ? 'Creating...' : 'Create Group'}
          </button>
        </div>
      </div>
    </div>
  );
}
