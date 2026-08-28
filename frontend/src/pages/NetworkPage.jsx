import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import ConnectButton from '../components/ConnectButton';

export default function NetworkPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('connections');
  const [connections, setConnections] = useState({ accepted: [], pendingReceived: [], pendingSent: [] });
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNetworkData();
  }, []);

  const fetchNetworkData = async () => {
    try {
      setLoading(true);
      const [connRes, sugRes] = await Promise.all([
        api.get('/connections/my'),
        api.get('/connections/suggestions?limit=10')
      ]);
      setConnections(connRes.data || { accepted: [], pendingReceived: [], pendingSent: [] });
      setSuggestions(sugRes.data || []);
    } catch (err) {
      console.error('Error fetching network data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRespond = async (userId, action) => {
    try {
      if (action === 'accept') {
        await api.post(`/connections/${userId}/accept`);
        showToast({ type: 'success', title: 'Connected', message: 'You are now connected!' });
      } else {
        await api.post(`/connections/${userId}/reject`);
        showToast({ type: 'info', title: 'Declined', message: 'Connection request declined.' });
      }
      fetchNetworkData();
    } catch (err) {
      console.error('Error responding to connection:', err);
      showToast({ type: 'error', title: 'Error', message: 'Could not process connection response' });
    }
  };

  const handleCancelSent = async (targetUserId) => {
    try {
      await api.delete(`/connections/${targetUserId}`);
      showToast({ type: 'info', title: 'Request Withdrawn', message: 'Connection request cancelled.' });
      fetchNetworkData();
    } catch (err) {
      console.error('Error cancelling request:', err);
      showToast({ type: 'error', title: 'Error', message: 'Could not cancel request' });
    }
  };

  const handleStartDM = async (peerId) => {
    try {
      await api.post('/messages/conversations', { recipientId: peerId });
      navigate(`/messages?user=${peerId}`);
    } catch (err) {
      console.error('Error starting conversation:', err);
      showToast({
        type: 'warning',
        title: 'Connection Required',
        message: 'You can only message users you are connected with!'
      });
    }
  };

  const getUserInitials = (name) => {
    return (name || '?')
      .split(' ')
      .filter(Boolean)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';
  };

  return (
    <div className="container" style={{ padding: '2rem 1rem', maxWidth: '1000px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>🌐 Learning Network</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Connect with peer students, senior mentors, and specialized tutors.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={fetchNetworkData}>
            🔄 Refresh
          </button>
          <Link to="/profile/edit" className="btn btn-outline btn-sm">
            ⚙️ My Profile
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border)', marginBottom: '1.5rem', paddingBottom: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'connections' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('connections')}
        >
          🤝 Connected ({(connections.accepted || []).length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'pending' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('pending')}
        >
          📥 Received ({(connections.pendingReceived || []).length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'sent' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('sent')}
        >
          📤 Sent Requests ({(connections.pendingSent || []).length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'discover' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('discover')}
        >
          🔍 Discover Tutors & Peers
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading network connections...</p>
      ) : (
        <>
          {/* Tab 1: Accepted Connections */}
          {activeTab === 'connections' && (
            <div>
              {(connections.accepted || []).length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    No connections yet. Send connection requests to build your study circle!
                  </p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveTab('discover')}>
                    🔍 Discover People
                  </button>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                  {connections.accepted.map((c) => {
                    const peer = c.requester?._id === user?._id ? c.recipient : c.requester;
                    if (!peer) return null;
                    return (
                      <div key={c._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {peer.avatar ? (
                            <img src={peer.avatar} alt={peer.name} style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover' }} />
                          ) : (
                            <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff' }}>
                              {getUserInitials(peer.name)}
                            </div>
                          )}
                          <div>
                            <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{peer.name}</h4>
                            <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>{peer.role?.toUpperCase()}</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-xs"
                            onClick={() => handleStartDM(peer._id)}
                            aria-label={`Send direct message to ${peer.name}`}
                          >
                            💬 DM
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Pending Requests */}
          {activeTab === 'pending' && (
            <div>
              {(connections.pendingReceived || []).length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                  <p style={{ color: 'var(--text-muted)' }}>No pending connection requests.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {connections.pendingReceived.map((c) => (
                    <div key={c._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {c.requester?.avatar ? (
                          <img src={c.requester.avatar} alt={c.requester.name} style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff' }}>
                            {getUserInitials(c.requester?.name)}
                          </div>
                        )}
                        <div>
                          <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{c.requester?.name}</h4>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{c.message || 'Wants to connect with you on NexusEdu'}</p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-xs"
                          onClick={() => handleRespond(c.requester?._id || c._id, 'accept')}
                        >
                          ✓ Accept
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          onClick={() => handleRespond(c.requester?._id || c._id, 'reject')}
                        >
                          ✕ Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Sent Requests */}
          {activeTab === 'sent' && (
            <div>
              {(connections.pendingSent || []).length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                  <p style={{ color: 'var(--text-muted)' }}>No sent requests awaiting peer response.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {connections.pendingSent.map((c) => (
                    <div key={c._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-subtle)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {c.recipient?.avatar ? (
                          <img src={c.recipient.avatar} alt={c.recipient.name} style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff' }}>
                            {getUserInitials(c.recipient?.name)}
                          </div>
                        )}
                        <div>
                          <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{c.recipient?.name}</h4>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>⏳ Waiting for peer acceptance</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => handleCancelSent(c.recipient?._id || c.recipient)}
                      >
                        ✕ Cancel Request
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 4: Discover Suggestions */}
          {activeTab === 'discover' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
              {suggestions.map((s) => (
                <div key={s._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    {s.avatar ? (
                      <img src={s.avatar} alt={s.name} style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff', fontSize: '1.1rem' }}>
                        {getUserInitials(s.name)}
                      </div>
                    )}
                    <div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>{s.name}</h4>
                      <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>{s.role?.toUpperCase()}</span>
                    </div>
                  </div>

                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', minHeight: '2.5rem' }}>
                    {s.bio || 'Active learning peer on NexusEdu.'}
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-light)', paddingTop: '0.5rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>⚡ Elo {s.reputation?.elo || 1200}</span>
                    <ConnectButton
                      targetUserId={s._id}
                      initialStatus="none"
                      onChange={() => fetchNetworkData()}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
