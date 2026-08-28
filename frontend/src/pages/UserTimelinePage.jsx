import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import CreateGroupChatModal from '../components/CreateGroupChatModal';
import AvatarPicker from '../components/AvatarPicker';
import './UserTimelinePage.css';

export default function UserTimelinePage() {
  const { user, updateCurrentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState(
    location.pathname === '/profile/edit' || location.search.includes('tab=profile') ? 'profile' : 'posts'
  );
  const [timelinePosts, setTimelinePosts] = useState([]);
  const [connections, setConnections] = useState({ accepted: [], pendingReceived: [], pendingSent: [] });
  const [loading, setLoading] = useState(true);

  // Quick Post State
  const [quickContent, setQuickContent] = useState('');
  const [quickTopic, setQuickTopic] = useState('General');
  const [quickVisibility, setQuickVisibility] = useState('public');
  const [creatingPost, setCreatingPost] = useState(false);

  // Profile Edit State
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState('');
  const [skillsTeach, setSkillsTeach] = useState('');
  const [skillsLearn, setSkillsLearn] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [showGroupModal, setShowGroupModal] = useState(false);

  useEffect(() => {
    if (location.pathname === '/profile/edit' || location.search.includes('tab=profile')) {
      setActiveTab('profile');
    }
  }, [location]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setBio(user.bio || '');
      setAvatar(user.avatar || '');
      setSkillsTeach((user.skillsTeach || []).join(', '));
      setSkillsLearn((user.skillsLearn || []).join(', '));
      fetchTimelineData();
    }
  }, [user]);

  const fetchTimelineData = async () => {
    try {
      setLoading(true);
      const [postsRes, connRes] = await Promise.all([
        api.get('/posts/timeline/my'),
        api.get('/connections/my')
      ]);
      setTimelinePosts(postsRes.data || []);
      setConnections(connRes.data || { accepted: [], pendingReceived: [], pendingSent: [] });
    } catch (err) {
      console.error('Error loading timeline data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRespondConnection = async (connectionId, action) => {
    try {
      await api.put(`/connections/${connectionId}/respond`, { action });
      fetchTimelineData();
      showToast({
        type: 'success',
        title: 'Network Updated',
        message: `Connection request ${action}ed.`
      });
    } catch (err) {
      console.error('Error responding to connection:', err);
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: 'Failed to update connection'
      });
    }
  };

  const handleCancelSentRequest = async (recipientId) => {
    try {
      await api.delete(`/connections/${recipientId}`);
      fetchTimelineData();
      showToast({
        type: 'info',
        title: 'Request Cancelled',
        message: 'Connection request was withdrawn.'
      });
    } catch (err) {
      console.error('Error cancelling request:', err);
      showToast({
        type: 'error',
        title: 'Failed',
        message: 'Could not cancel request'
      });
    }
  };

  const handleCreateTimelinePost = async (e) => {
    e.preventDefault();
    if (!quickContent.trim()) return;
    try {
      setCreatingPost(true);
      await api.post('/posts', {
        content: quickContent.trim(),
        topic: quickTopic,
        visibility: quickVisibility,
        postType: 'post'
      });
      setQuickContent('');
      await fetchTimelineData();
      showToast({
        type: 'success',
        title: '🚀 Post Published',
        message: 'Your timeline has been updated!'
      });
    } catch (err) {
      console.error('Error creating timeline post:', err);
      showToast({
        type: 'error',
        title: 'Failed',
        message: err.response?.data?.message || 'Could not create post'
      });
    } finally {
      setCreatingPost(false);
    }
  };

  const handleStartChat = async (peerId) => {
    try {
      await api.post('/messages/conversations', { recipientId: peerId });
      navigate('/messages');
    } catch (err) {
      console.error('Error starting conversation:', err);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      const res = await api.put('/users/me', {
        name,
        bio,
        avatar: avatar || null,
        skillsTeach: skillsTeach.split(',').map((s) => s.trim()).filter(Boolean),
        skillsLearn: skillsLearn.split(',').map((s) => s.trim()).filter(Boolean)
      });
      updateCurrentUser(res.data);
      showToast({
        type: 'success',
        title: '✅ Profile Saved',
        message: 'Your profile bio, avatar and skills were updated.'
      });
    } catch (err) {
      console.error('Error updating profile:', err);
      showToast({
        type: 'error',
        title: 'Save Failed',
        message: err.response?.data?.message || 'Could not save profile'
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const getUserInitials = (fullName) => {
    return (fullName || '?')
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';
  };

  if (!user) return null;

  return (
    <div className="container" style={{ padding: '2rem 1rem', maxWidth: '1000px' }}>
      {/* Profile Header Hero Card */}
      <div className="card" style={{ marginBottom: '2rem', padding: '2rem', background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8), rgba(15, 23, 42, 0.95))' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--accent-primary)' }}
            />
          ) : (
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.8rem',
                fontWeight: 700,
                color: '#ffffff',
                border: '3px solid rgba(255,255,255,0.2)'
              }}
            >
              {getUserInitials(user.name)}
            </div>
          )}

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{user.name}</h2>
              <span className="badge badge-primary">{user.role?.toUpperCase()}</span>
              {(user.reputation?.badges || []).map((b, i) => (
                <span key={i} className="badge badge-gold">🏅 {b}</span>
              ))}
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '0.4rem' }}>
              {user.bio || 'No biography provided yet. Click "Edit Profile" below to share your background!'}
            </p>

            <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1rem', fontSize: '0.85rem' }}>
              <div><strong>⚡ Elo Rating:</strong> {user.reputation?.elo || 1200}</div>
              <div><strong>🪙 Tokens:</strong> {user.tokenBalance || 0} pts</div>
              <div><strong>🤝 Connections:</strong> {(connections.accepted || []).length}</div>
            </div>
          </div>

          <div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setActiveTab('profile')}
            >
              ⚙️ Edit Profile
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border)', marginBottom: '1.5rem', paddingBottom: '0.5rem' }}>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'posts' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('posts')}
        >
          📝 My Posts & Activity
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'network' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('network')}
        >
          🤝 Network & Connections ({(connections.accepted || []).length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'profile' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('profile')}
        >
          ⚙️ Edit Profile
        </button>
      </div>

      {/* Tab 1: Posts & Activity */}
      {activeTab === 'posts' && (
        <div>
          {/* Quick Post Authoring on Timeline */}
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem' }}>✍️ Share an Update to Your Timeline</h3>
            <form onSubmit={handleCreateTimelinePost}>
              <textarea
                className="textarea"
                rows={2}
                placeholder="What's new in your study journey today?"
                value={quickContent}
                onChange={(e) => setQuickContent(e.target.value)}
                style={{ marginBottom: '0.75rem' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <select
                    className="select"
                    style={{ width: 'auto', padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
                    value={quickTopic}
                    onChange={(e) => setQuickTopic(e.target.value)}
                  >
                    {['General', 'JavaScript', 'Python', 'React', 'Algorithms', 'Machine Learning', 'System Design'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <select
                    className="select"
                    style={{ width: 'auto', padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
                    value={quickVisibility}
                    onChange={(e) => setQuickVisibility(e.target.value)}
                    title="Visibility"
                  >
                    <option value="public">🌐 Public</option>
                    <option value="private">🔒 Private</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={creatingPost}>
                  {creatingPost ? 'Posting...' : '🚀 Post to Timeline'}
                </button>
              </div>
            </form>
          </div>

          {loading ? (
            <p style={{ color: 'var(--text-muted)' }}>Loading your activity timeline...</p>
          ) : timelinePosts.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <p style={{ color: 'var(--text-muted)' }}>No posts published yet. Share your thoughts on the peer feed!</p>
              <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }} onClick={() => navigate('/feed')}>
                🚀 Go to Social Feed
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {timelinePosts.map((post) => (
                <div key={post._id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <span className="badge badge-primary">{post.postType === 'shared' ? '🚀 Shared Post' : `📝 ${post.topic}`}</span>
                      <span className="badge badge-subtle" style={{ fontSize: '0.65rem' }}>{post.visibility === 'private' ? '🔒 Private' : '🌐 Public'}</span>
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(post.createdAt).toLocaleDateString()}</span>
                  </div>

                  <p style={{ fontSize: '0.95rem', marginBottom: '0.75rem' }}>{post.content}</p>

                  {/* Shared Post Inner Card */}
                  {post.sharedPost && (
                    <div style={{ background: 'var(--bg-subtle)', padding: '0.85rem', borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                        {post.sharedPost.author?.avatar ? (
                          <img
                            src={post.sharedPost.author.avatar}
                            alt={post.sharedPost.author.name}
                            style={{ width: '24px', height: '24px', borderRadius: '50%' }}
                          />
                        ) : (
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', color: '#fff' }}>
                            {getUserInitials(post.sharedPost.author?.name)}
                          </div>
                        )}
                        <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{post.sharedPost.author?.name}</span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{post.sharedPost.content}</p>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    <span>❤️ {(post.likes || []).length} Likes</span>
                    <span>💬 {(post.comments || []).length} Comments</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Network Connections */}
      {activeTab === 'network' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Pending Incoming Requests */}
          {(connections.pendingReceived || []).length > 0 && (
            <div className="card">
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--accent-gold)' }}>
                ⏳ Pending Incoming Connection Requests ({connections.pendingReceived.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {connections.pendingReceived.map((c) => (
                  <div key={c._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-subtle)', padding: '0.75rem', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {c.requester?.avatar ? (
                        <img src={c.requester.avatar} alt={c.requester.name} style={{ width: '36px', height: '36px', borderRadius: '50%' }} />
                      ) : (
                        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff' }}>
                          {getUserInitials(c.requester?.name)}
                        </div>
                      )}
                      <div>
                        <p style={{ fontWeight: 700, fontSize: '0.9rem' }}>{c.requester?.name}</p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Role: {c.relationshipRole || 'Peer'}</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button type="button" className="btn btn-primary btn-xs" onClick={() => handleRespondConnection(c._id, 'accepted')}>Accept</button>
                      <button type="button" className="btn btn-outline btn-xs" onClick={() => handleRespondConnection(c._id, 'declined')}>Decline</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Outgoing Sent Requests */}
          {(connections.pendingSent || []).length > 0 && (
            <div className="card">
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--accent-blue, #3b82f6)' }}>
                📤 Sent Connection Requests ({connections.pendingSent.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {connections.pendingSent.map((c) => (
                  <div key={c._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-subtle)', padding: '0.75rem', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {c.recipient?.avatar ? (
                        <img src={c.recipient.avatar} alt={c.recipient.name} style={{ width: '36px', height: '36px', borderRadius: '50%' }} />
                      ) : (
                        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff' }}>
                          {getUserInitials(c.recipient?.name)}
                        </div>
                      )}
                      <div>
                        <p style={{ fontWeight: 700, fontSize: '0.9rem' }}>{c.recipient?.name}</p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Status: ⏳ Waiting for peer to accept</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() => handleCancelSentRequest(c.recipient?._id || c.recipient)}
                    >
                      ✕ Cancel
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Accepted Connections List */}
          <div className="card">
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>🤝 Connected Peers ({(connections.accepted || []).length})</h3>
            {(connections.accepted || []).length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No connections yet. Connect with tutors and learners from the Social Feed!</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                {connections.accepted.map((c) => {
                  const peer = c.requester?._id === user._id ? c.recipient : c.requester;
                  if (!peer) return null;
                  return (
                    <div key={c._id} style={{ background: 'var(--bg-subtle)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {peer.avatar ? (
                          <img src={peer.avatar} alt={peer.name} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff' }}>
                            {getUserInitials(peer.name)}
                          </div>
                        )}
                        <div>
                          <p style={{ fontWeight: 700, fontSize: '0.95rem' }}>{peer.name}</p>
                          <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>{c.relationshipRole || 'Peer'}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => handleStartChat(peer._id)}
                      >
                        💬 Chat
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Edit Profile */}
      {activeTab === 'profile' && (
        <div className="card" style={{ maxWidth: '640px' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '1.25rem' }}>⚙️ Edit Profile Information</h3>
          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Real Avatar Picker with upload & initials fallback */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Profile Photo</label>
              <AvatarPicker
                value={avatar}
                onChange={(url) => setAvatar(url || '')}
                displayName={name}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>Display Name</label>
              <input
                className="input"
                name="displayName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>Bio Headline</label>
              <textarea
                className="textarea"
                rows={3}
                name="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell peers about your background and study interests..."
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>Skills You Can Teach (comma-separated)</label>
              <input
                className="input"
                name="skillsTeach"
                value={skillsTeach}
                onChange={(e) => setSkillsTeach(e.target.value)}
                placeholder="React, Node.js, Python"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>Skills You Want to Learn (comma-separated)</label>
              <input
                className="input"
                name="skillsLearn"
                value={skillsLearn}
                onChange={(e) => setSkillsLearn(e.target.value)}
                placeholder="Machine Learning, System Design, SQL"
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
                {savingProfile ? 'Saving Changes...' : '💾 Save Profile'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Group Modal */}
      <CreateGroupChatModal
        isOpen={showGroupModal}
        onClose={() => setShowGroupModal(false)}
        connections={connections.accepted || []}
        onGroupCreated={() => navigate('/messages')}
      />
    </div>
  );
}
