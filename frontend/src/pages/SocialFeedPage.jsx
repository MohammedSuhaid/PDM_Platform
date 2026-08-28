import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import OnboardingTopicModal from '../components/OnboardingTopicModal';
import ShareModal from '../components/ShareModal';
import ConnectRoleModal from '../components/ConnectRoleModal';
import ConnectButton from '../components/ConnectButton';
import PreferencesModal from '../components/PreferencesModal';
import MediaUploader from '../components/MediaUploader';
import ReelMedia from '../components/ReelMedia';
import { SkeletonPost } from '../components/SkeletonLoader';

const TOPICS = [
  'All', 'JavaScript', 'Python', 'React', 'Node.js',
  'Data Structures', 'Algorithms', 'Machine Learning',
  'System Design', 'DevOps', 'SQL', 'Cybersecurity'
];

export default function SocialFeedPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [posts, setPosts] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('All');
  const [newContent, setNewContent] = useState('');
  const [postTopic, setPostTopic] = useState('General');
  const [postVisibility, setPostVisibility] = useState('public');
  const [attachedMedia, setAttachedMedia] = useState(null);
  const [showUploader, setShowUploader] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [commentInputs, setCommentInputs] = useState({});
  const [openComments, setOpenComments] = useState({});
  const [showTopicModal, setShowTopicModal] = useState(false);
  const [showPrefsModal, setShowPrefsModal] = useState(false);

  const [shareModalPost, setShareModalPost] = useState(null);
  const [connectModalUser, setConnectModalUser] = useState(null);
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [connectionMap, setConnectionMap] = useState({
    accepted: new Set(),
    pendingSent: new Set(),
    pendingReceived: new Set()
  });

  useEffect(() => {
    fetchPosts(selectedTopic);
    if (user) {
      fetchSuggestions();
      fetchConnections();
      const forcePref = typeof localStorage !== 'undefined' && localStorage.getItem('nexus_show_preferences') === 'true';
      if (forcePref || (!user.preferences?.hasCompletedOnboarding && (!user.skillsTeach || user.skillsTeach.length === 0))) {
        setShowPrefsModal(true);
        if (typeof localStorage !== 'undefined') localStorage.removeItem('nexus_show_preferences');
      }
    }
  }, [selectedTopic, user]);

  const fetchConnections = async () => {
    if (!user) return;
    try {
      const res = await api.get('/connections/my');
      const accepted = new Set((res.data.accepted || []).map((c) => {
        const peer = c.requester?._id === user._id ? c.recipient : c.requester;
        return (peer?._id || peer)?.toString();
      }));
      const pendingSent = new Set((res.data.pendingSent || []).map((c) => (c.recipient?._id || c.recipient)?.toString()));
      const pendingReceived = new Set((res.data.pendingReceived || []).map((c) => (c.requester?._id || c.requester)?.toString()));
      setConnectionMap({ accepted, pendingSent, pendingReceived });
    } catch (err) {
      console.warn('Could not fetch user connections:', err);
    }
  };

  const fetchPosts = async (topic) => {
    try {
      setLoading(true);
      const url = topic && topic !== 'All' ? `/posts/feed?topic=${encodeURIComponent(topic)}` : '/posts/feed';
      const res = await api.get(url);
      setPosts(res.data.posts || []);
    } catch (err) {
      console.error('Error fetching posts:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuggestions = async () => {
    try {
      const res = await api.get('/connections/suggestions?limit=4');
      setSuggestedUsers(res.data || []);
    } catch (err) {
      console.error('Error fetching suggestions:', err);
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newContent.trim() && !attachedMedia) return;

    try {
      setSubmitting(true);
      const payload = {
        content: newContent || 'Shared educational media',
        topic: postTopic,
        visibility: postVisibility,
        postType: attachedMedia?.source === 'mp4' ? 'reel' : 'post',
        videoUrl: attachedMedia?.url || '',
        media: attachedMedia ? [attachedMedia] : []
      };

      const res = await api.post('/posts', payload);
      setPosts([res.data, ...posts]);
      setNewContent('');
      setAttachedMedia(null);
      setShowUploader(false);
      showToast({
        type: 'success',
        title: '🚀 Post Published',
        message: `Shared to #${postTopic} feed successfully (${postVisibility})!`
      });
    } catch (err) {
      console.error('Error creating post:', err);
      showToast({
        type: 'error',
        title: 'Post Failed',
        message: err.response?.data?.message || 'Could not publish post'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await fetchPosts(selectedTopic);
      if (user) await fetchConnections();
      showToast({ type: 'info', title: 'Feed Refreshed', message: 'Loaded latest community posts' });
    } finally {
      setRefreshing(false);
    }
  };

  const handleLike = async (postId) => {
    if (!user) {
      showToast({
        type: 'warning',
        title: 'Authentication Required',
        message: 'Please log in to like posts'
      });
      return;
    }

    setPosts((prev) =>
      prev.map((p) => {
        if (p._id === postId) {
          const currentLikes = p.likes || [];
          const hasLiked = currentLikes.some((id) => id === user._id || id?._id === user._id);
          const updatedLikes = hasLiked
            ? currentLikes.filter((id) => id !== user._id && id?._id !== user._id)
            : [...currentLikes, user._id];
          return { ...p, likes: updatedLikes };
        }
        return p;
      })
    );

    try {
      const res = await api.post(`/posts/${postId}/like`);
      setPosts((prev) =>
        prev.map((p) => (p._id === postId ? { ...p, likes: res.data.likes } : p))
      );
    } catch (err) {
      console.error('Error liking post:', err);
      fetchPosts(selectedTopic);
    }
  };

  const toggleComments = (postId) => {
    setOpenComments((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const handleAddComment = async (postId) => {
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;

    try {
      const res = await api.post(`/posts/${postId}/comment`, { text });
      setPosts((prev) =>
        prev.map((p) => (p._id === postId ? { ...p, comments: res.data } : p))
      );
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      showToast({
        type: 'success',
        title: 'Comment Added',
        message: 'Your reply has been posted'
      });
    } catch (err) {
      console.error('Error adding comment:', err);
      showToast({
        type: 'error',
        title: 'Failed',
        message: 'Could not post comment'
      });
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 1rem', maxWidth: '1100px' }}>
      {/* Onboarding Topic Modal */}
      {showTopicModal && (
        <OnboardingTopicModal
          onClose={() => setShowTopicModal(false)}
          onSave={() => {
            setShowTopicModal(false);
            fetchPosts(selectedTopic);
          }}
        />
      )}

      {/* Share Modal */}
      {shareModalPost && (
        <ShareModal
          post={shareModalPost}
          onClose={() => setShareModalPost(null)}
          onShared={(newPost) => {
            setPosts([newPost, ...posts]);
            setShareModalPost(null);
          }}
        />
      )}

      {/* Preferences Modal (Floating Window for new accounts) */}
      <PreferencesModal
        isOpen={showPrefsModal}
        onClose={() => setShowPrefsModal(false)}
        onComplete={() => {
          setShowPrefsModal(false);
          fetchPosts(selectedTopic);
        }}
      />

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '2rem' }}>
        {/* Left Sidebar */}
        <div>
          <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Topics</h3>
              <button
                type="button"
                className="btn btn-outline btn-xs"
                onClick={() => setShowTopicModal(true)}
              >
                ⚙️ Prefs
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`btn btn-sm ${selectedTopic === t ? 'btn-primary' : 'btn-outline'}`}
                  style={{ justifyContent: 'flex-start', border: 'none' }}
                  onClick={() => setSelectedTopic(t)}
                >
                  {t === 'All' ? '🌐 All Topics' : `# ${t}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Main Feed */}
        <div>
          {/* Post Creation */}
          {user && (
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <form onSubmit={handleCreatePost}>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder={`What's on your mind, ${user.name}? Share insights, attach videos or files...`}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  style={{ marginBottom: '0.75rem' }}
                />

                {showUploader && (
                  <MediaUploader
                    onUploadSuccess={(mediaObj) => {
                      setAttachedMedia(mediaObj);
                      showToast({ type: 'success', title: 'Media Attached', message: `${mediaObj.source.toUpperCase()} ready to publish` });
                    }}
                    onError={(err) => showToast({ type: 'error', title: 'Upload Failed', message: err })}
                  />
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      className="select"
                      style={{ width: 'auto', padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                      value={postTopic}
                      onChange={(e) => setPostTopic(e.target.value)}
                      title="Post Topic"
                    >
                      {TOPICS.filter((t) => t !== 'All').map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <select
                      className="select"
                      style={{ width: 'auto', padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                      value={postVisibility}
                      onChange={(e) => setPostVisibility(e.target.value)}
                      title="Post Visibility"
                      aria-label="Select post visibility"
                    >
                      <option value="public">🌐 Public (Everyone)</option>
                      <option value="private">🔒 Private (Connections Only)</option>
                    </select>
                    <button
                      type="button"
                      className={`btn btn-xs ${showUploader ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setShowUploader(!showUploader)}
                    >
                      📎 {attachedMedia ? 'Change Media' : 'Attach Video/File'}
                    </button>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                    {submitting ? 'Publishing...' : '🚀 Post to Feed'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Feed Header with Refresh */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
                {selectedTopic === 'All' ? '🌐 Community Pulse' : `#${selectedTopic} Feed`}
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {posts.length} {posts.length === 1 ? 'post' : 'posts'} displayed
              </span>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <span style={{ display: 'inline-block', transform: refreshing ? 'rotate(360deg)' : 'none', transition: 'transform 0.5s ease' }}>🔄</span>
              {refreshing ? 'Refreshing...' : 'Refresh Feed'}
            </button>
          </div>

          {/* Posts Feed */}
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <SkeletonPost />
              <SkeletonPost />
              <SkeletonPost />
            </div>
          ) : posts.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <p style={{ color: 'var(--text-muted)' }}>No posts found for #{selectedTopic}. Be the first to share!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {posts.map((post) => {
                const isLiked = user && (post.likes || []).some((id) => id === user._id || id?._id === user._id);
                const authorIdStr = (post.author?._id || post.author)?.toString();
                const isConnectedPeer = connectionMap.accepted.has(authorIdStr);
                const isPendingSent = connectionMap.pendingSent.has(authorIdStr);
                const isPendingReceived = connectionMap.pendingReceived.has(authorIdStr);

                return (
                  <div key={post._id} className="card">
                    {/* Author Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <Link
                        to={`/profile/${authorIdStr}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none', color: 'inherit' }}
                        title="View user profile & statistics"
                      >
                        <img
                          src={post.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                          alt={post.author?.name}
                          style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover', cursor: 'pointer' }}
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer' }}>{post.author?.name}</span>
                            <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>#{post.topic}</span>
                            <span className="badge badge-subtle" style={{ fontSize: '0.65rem' }}>
                              {post.visibility === 'private' ? '🔒 Private' : '🌐 Public'}
                            </span>
                          </div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {new Date(post.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </Link>
                      {user && user._id !== authorIdStr && (
                        isConnectedPeer ? (
                          <span className="badge badge-subtle" style={{ fontSize: '0.75rem', opacity: 0.85 }}>✓ Connected</span>
                        ) : isPendingSent ? (
                          <span className="badge badge-subtle" style={{ fontSize: '0.75rem', opacity: 0.85 }}>⏳ Request Sent</span>
                        ) : isPendingReceived ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-xs"
                            onClick={async () => {
                              try {
                                await api.post(`/connections/${authorIdStr}/accept`);
                                fetchConnections();
                                showToast({ type: 'success', title: 'Connected', message: `Connected with ${post.author?.name}` });
                              } catch (err) {
                                console.error('Accept error:', err);
                              }
                            }}
                          >
                            ✓ Accept
                          </button>
                        ) : (
                          <ConnectButton targetUserId={authorIdStr} onChange={fetchConnections} />
                        )
                      )}
                    </div>

                    {/* Post Content */}
                    <p style={{ fontSize: '0.95rem', lineHeight: '1.5', marginBottom: '1rem' }}>{post.content}</p>

                    {/* Attached Media Rendering */}
                    {post.media && post.media.length > 0 && (
                      <div style={{ marginBottom: '1rem', borderRadius: '8px', overflow: 'hidden', maxHeight: '420px', background: '#000' }}>
                        <ReelMedia media={post.media[0]} title={post.content} isActive={false} />
                      </div>
                    )}

                    {/* Shared Post Embedding */}
                    {post.sharedPost && (
                      <div style={{ background: 'var(--bg-subtle)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                          <img
                            src={post.sharedPost.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                            alt={post.sharedPost.author?.name}
                            style={{ width: '24px', height: '24px', borderRadius: '50%' }}
                          />
                          <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{post.sharedPost.author?.name}</span>
                          <span className="badge badge-primary" style={{ fontSize: '0.65rem' }}>#{post.sharedPost.topic || 'General'}</span>
                        </div>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{post.sharedPost.content}</p>
                      </div>
                    )}

                    {/* Shared Explanation Embedding */}
                    {post.sharedExplanation && (
                      <div style={{ background: 'rgba(99, 102, 241, 0.06)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(99, 102, 241, 0.2)', marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                          <img
                            src={post.sharedExplanation.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                            alt={post.sharedExplanation.author?.name}
                            style={{ width: '24px', height: '24px', borderRadius: '50%' }}
                          />
                          <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{post.sharedExplanation.author?.name}</span>
                          <span className="badge badge-primary" style={{ fontSize: '0.65rem' }}>💡 Explanation</span>
                        </div>
                        <h4 style={{ margin: '0.3rem 0', fontSize: '0.95rem', color: 'var(--accent-primary, #6366f1)' }}>
                          {post.sharedExplanation.title}
                        </h4>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                          {(post.sharedExplanation.content || '').slice(0, 180)}…
                        </p>
                      </div>
                    )}

                    {/* Action Bar */}
                    <div style={{ display: 'flex', gap: '1rem', borderTop: '1px solid var(--border-light)', paddingTop: '0.75rem' }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${isLiked ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => handleLike(post._id)}
                      >
                        ❤️ {(post.likes || []).length}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => toggleComments(post._id)}
                      >
                        💬 {(post.comments || []).length} Comments
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setShareModalPost(post)}
                      >
                        🚀 Share {(post.sharesCount ? `(${post.sharesCount})` : '')}
                      </button>
                    </div>

                    {/* Comments Drawer */}
                    {openComments[post._id] && (
                      <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                          <input
                            type="text"
                            className="input"
                            placeholder="Write a comment..."
                            value={commentInputs[post._id] || ''}
                            onChange={(e) => setCommentInputs({ ...commentInputs, [post._id]: e.target.value })}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddComment(post._id)}
                          />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleAddComment(post._id)}
                          >
                            Send
                          </button>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                          {(post.comments || []).map((c, i) => (
                            <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                              <img
                                src={c.user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                                alt=""
                                style={{ width: '28px', height: '28px', borderRadius: '50%' }}
                              />
                              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.5rem 0.75rem', borderRadius: '8px', flex: 1 }}>
                                <span style={{ fontWeight: 600, fontSize: '0.8rem', display: 'block' }}>{c.user?.name || 'User'}</span>
                                <span style={{ fontSize: '0.85rem', color: 'var(--text)' }}>{c.text}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Share Modal */}
      {shareModalPost && (
        <ShareModal
          isOpen={Boolean(shareModalPost)}
          onClose={() => setShareModalPost(null)}
          item={shareModalPost}
          onShareSuccess={() => {
            fetchPosts();
            showToast?.({ type: 'success', title: 'Shared', message: 'Post reshared successfully!' });
          }}
        />
      )}
    </div>
  );
}
