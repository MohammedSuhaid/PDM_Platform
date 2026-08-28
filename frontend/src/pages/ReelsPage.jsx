import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import ShareModal from '../components/ShareModal';
import MediaUploader from '../components/MediaUploader';
import { SkeletonReel } from '../components/SkeletonLoader';
import { fireConfetti } from '../utils/confetti';
import ReelMedia from '../components/ReelMedia';
import './ReelsPage.css';

const TOPICS = [
  'All', 'JavaScript', 'Python', 'React', 'Node.js',
  'Data Structures', 'Algorithms', 'Machine Learning',
  'System Design', 'DevOps', 'SQL', 'Cybersecurity'
];

function parseVideoSource(rawUrl) {
  if (!rawUrl) return { type: 'none' };

  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(rawUrl)) {
    return { type: 'mp4', url: rawUrl, watchUrl: rawUrl };
  }

  const ytMatch = rawUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  if (ytMatch && ytMatch[1]) {
    const videoId = ytMatch[1];
    const origin = typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : 'http%3A%2F%2Flocalhost%3A5000';
    return {
      type: 'youtube',
      videoId,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&enablejsapi=1&origin=${origin}&rel=0&modestbranding=1&controls=1`
    };
  }

  return { type: 'iframe', embedUrl: rawUrl, watchUrl: rawUrl };
}

export default function ReelsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [reels, setReels] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('All');
  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [commentInputs, setCommentInputs] = useState({});
  const [openComments, setOpenComments] = useState({});
  const [shareModalPost, setShareModalPost] = useState(null);
  const [heartBursts, setHeartBursts] = useState({});
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadTopic, setUploadTopic] = useState('General');
  const [uploadedMedia, setUploadedMedia] = useState(null);
  const [submittingReel, setSubmittingReel] = useState(false);

  const containerRef = useRef(null);
  const cardRefs = useRef([]);

  useEffect(() => {
    fetchReels(selectedTopic);
  }, [selectedTopic]);

  // Robust IntersectionObserver to track visible reel with zero scroll drift
  useEffect(() => {
    if (!containerRef.current || reels.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            const index = Number(entry.target.getAttribute('data-index'));
            if (!isNaN(index)) {
              setActiveReelIndex(index);
            }
          }
        });
      },
      {
        root: containerRef.current,
        threshold: [0.5, 0.75]
      }
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [reels]);

  // Keyboard navigation & hotkeys (ArrowDown/J: next, ArrowUp/K: prev, L: like)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (!containerRef.current) return;
      const clientHeight = containerRef.current.clientHeight;

      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        containerRef.current.scrollBy({ top: clientHeight, behavior: 'smooth' });
      } else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        containerRef.current.scrollBy({ top: -clientHeight, behavior: 'smooth' });
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        const activeReel = reels[activeReelIndex];
        if (activeReel) handleLike(activeReel._id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [reels, activeReelIndex]);

  const fetchReels = async (topic) => {
    try {
      setLoading(true);
      const url = topic && topic !== 'All' ? `/posts/reels?topic=${encodeURIComponent(topic)}` : '/posts/reels';
      const res = await api.get(url);
      setReels(res.data || []);
      setActiveReelIndex(0);
    } catch (err) {
      console.error('Error fetching reels:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (reelId) => {
    if (!user) {
      showToast({
        type: 'warning',
        title: 'Authentication Required',
        message: 'Please log in to like reels'
      });
      return;
    }

    setReels((prev) =>
      prev.map((r) => {
        if (r._id === reelId) {
          const currentLikes = r.likes || [];
          const hasLiked = currentLikes.some((id) => id === user._id || id?._id === user._id);
          const updatedLikes = hasLiked
            ? currentLikes.filter((id) => id !== user._id && id?._id !== user._id)
            : [...currentLikes, user._id];
          return { ...r, likes: updatedLikes };
        }
        return r;
      })
    );

    try {
      const res = await api.post(`/posts/${reelId}/like`);
      setReels((prev) =>
        prev.map((r) => (r._id === reelId ? { ...r, likes: res.data.likes } : r))
      );
    } catch (err) {
      console.error('Error liking reel:', err);
      fetchReels(selectedTopic);
    }
  };

  const handleDoubleClickVideo = (e, reelId) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const burstId = Date.now();

    setHeartBursts((prev) => ({ ...prev, [reelId]: { id: burstId, x, y } }));
    handleLike(reelId);

    try {
      fireConfetti();
    } catch (_e) {
      // safe fallback
    }

    setTimeout(() => {
      setHeartBursts((prev) => {
        const copy = { ...prev };
        delete copy[reelId];
        return copy;
      });
    }, 1000);
  };

  const handleAddComment = async (reelId) => {
    const text = commentInputs[reelId];
    if (!text || !text.trim()) return;

    try {
      const res = await api.post(`/posts/${reelId}/comment`, { text });
      setReels((prev) =>
        prev.map((r) => (r._id === reelId ? { ...r, comments: res.data } : r))
      );
      setCommentInputs((prev) => ({ ...prev, [reelId]: '' }));
      showToast({
        type: 'success',
        title: 'Comment Added',
        message: 'Your comment has been posted!'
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

  const handleCreateReelSubmit = async (e) => {
    e.preventDefault();
    if (!uploadTitle.trim() || !uploadedMedia) {
      showToast({ type: 'warning', title: 'Incomplete', message: 'Please provide a title and video file' });
      return;
    }

    try {
      setSubmittingReel(true);
      const payload = {
        content: uploadTitle,
        topic: uploadTopic,
        postType: 'reel',
        videoUrl: uploadedMedia.url,
        media: [uploadedMedia]
      };

      const res = await api.post('/posts', payload);
      setReels([res.data, ...reels]);
      setShowUploadModal(false);
      setUploadTitle('');
      setUploadedMedia(null);
      showToast({ type: 'success', title: '🎬 Reel Published', message: 'Your video reel is now live on the feed!' });
    } catch (err) {
      console.error('Error publishing reel:', err);
      showToast({ type: 'error', title: 'Upload Error', message: err.response?.data?.message || 'Could not publish reel' });
    } finally {
      setSubmittingReel(false);
    }
  };

  return (
    <div className="reels-container">
      {/* Top Header Bar with Topic Chips and Upload CTA */}
      <div className="reels-topic-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.8rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', flex: 1, paddingBottom: '2px' }}>
          {TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              className={`btn btn-xs ${selectedTopic === topic ? 'btn-primary' : 'btn-outline'}`}
              style={{ borderRadius: '999px', whiteSpace: 'nowrap' }}
              onClick={() => setSelectedTopic(topic)}
            >
              {topic === 'All' ? '🔥 All Topics' : `# ${topic}`}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-outline btn-xs"
            style={{ borderRadius: '999px', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
            onClick={() => {
              fetchReels(selectedTopic);
              showToast({ type: 'info', title: 'Reels Refreshed', message: 'Loaded latest reels' });
            }}
            disabled={loading}
          >
            <span>🔄</span> Refresh
          </button>
          {user && (
            <button
              type="button"
              className="btn btn-primary btn-xs"
              style={{ borderRadius: '999px', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              onClick={() => setShowUploadModal(true)}
            >
              ➕ Upload Reel
            </button>
          )}
        </div>
      </div>

      {/* Upload Reel Modal */}
      {showUploadModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="modal-content card" style={{ maxWidth: '500px', width: '100%', padding: '1.5rem', background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>🎬 Upload Educational Reel</h3>
              <button type="button" className="btn btn-xs btn-outline" onClick={() => setShowUploadModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateReelSubmit}>
              <div style={{ marginBottom: '0.8rem' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>Reel Title & Description</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g., Quick React Hook Explanation in 60s"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  required
                />
              </div>
              <div style={{ marginBottom: '0.8rem' }}>
                <label style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'block', marginBottom: '0.3rem' }}>Topic</label>
                <select className="select" value={uploadTopic} onChange={(e) => setUploadTopic(e.target.value)}>
                  {TOPICS.filter((t) => t !== 'All').map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '1.2rem' }}>
                <label style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'block', marginBottom: '0.3rem' }}>Video File (MP4, WebM, MOV ≤ 100MB)</label>
                <MediaUploader
                  accept="video/mp4,video/webm,video/quicktime"
                  onUploadSuccess={(mediaObj) => setUploadedMedia(mediaObj)}
                  onError={(msg) => showToast({ type: 'error', title: 'File Error', message: msg })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn btn-sm btn-outline" onClick={() => setShowUploadModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-sm btn-primary" disabled={submittingReel || !uploadedMedia}>
                  {submittingReel ? 'Publishing...' : '🚀 Publish Reel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vertical Snap-Scroll Reel Feed */}
      <div className="reels-feed-scroll" ref={containerRef}>
        {loading ? (
          <div style={{ padding: '2rem 1rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <SkeletonReel />
            <SkeletonReel />
          </div>
        ) : reels.length === 0 ? (
          <div className="reels-status-msg">No reels found for #{selectedTopic}.</div>
        ) : (
          reels.map((reel, index) => {
            const isLiked = user && (reel.likes || []).some((id) => id === user._id || id?._id === user._id);
            const isCurrentActive = index === activeReelIndex;
            const heartBurst = heartBursts[reel._id];
            const videoSource = parseVideoSource(reel.videoUrl);

            return (
              <div
                key={reel._id}
                data-index={index}
                ref={(el) => (cardRefs.current[index] = el)}
                className="reel-card-frame"
              >
                {/* 16:9 Video Canvas */}
                <div
                  className="reel-video-wrapper"
                  onDoubleClick={(e) => handleDoubleClickVideo(e, reel._id)}
                  style={{ position: 'relative', cursor: 'pointer', width: '100%', height: '100%' }}
                >
                  {/* Floating Heart Burst on Double Click */}
                  {heartBurst && (
                    <div
                      className="heart-burst-animate"
                      style={{
                        position: 'absolute',
                        left: `${heartBurst.x}px`,
                        top: `${heartBurst.y}px`,
                        transform: 'translate(-50%, -50%)',
                        fontSize: '3.5rem',
                        zIndex: 50,
                        pointerEvents: 'none'
                      }}
                    >
                      ❤️
                    </div>
                  )}

                  <ReelMedia
                    media={
                      reel.media && reel.media.length > 0
                        ? reel.media[0]
                        : {
                            source: videoSource.type === 'youtube' ? 'youtube' : videoSource.type === 'mp4' ? 'mp4' : 'youtube',
                            url: reel.videoUrl,
                            providerId: videoSource.videoId,
                            embeddable: true,
                            fallbackUrl: videoSource.watchUrl || reel.videoUrl,
                            status: 'live'
                          }
                    }
                    isActive={isCurrentActive}
                    title={reel.content}
                  />

                  {/* Creator Overlay */}
                  <div className="reel-creator-overlay">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <img
                          src={reel.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                          alt={reel.author?.name}
                          style={{ width: '36px', height: '36px', borderRadius: '50%', border: '2px solid white' }}
                        />
                        <div>
                          <p style={{ fontWeight: 700, fontSize: '0.95rem', color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
                            {reel.author?.name}
                          </p>
                          <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
                            #{reel.topic}
                          </span>
                        </div>
                      </div>
                    </div>
                    <p style={{ color: '#f1f5f9', fontSize: '0.9rem', marginTop: '0.4rem', textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
                      {reel.content}
                    </p>
                  </div>

                  {/* Floating Action Buttons */}
                  <div className="reel-actions-rail">
                    <button
                      type="button"
                      className={`btn-action-icon ${isLiked ? 'liked' : ''}`}
                      onClick={() => handleLike(reel._id)}
                    >
                      <span className="icon">❤️</span>
                      <span className="count">{(reel.likes || []).length}</span>
                    </button>

                    <button
                      type="button"
                      className="btn-action-icon"
                      onClick={() =>
                        setOpenComments((prev) => ({ ...prev, [reel._id]: !prev[reel._id] }))
                      }
                    >
                      <span className="icon">💬</span>
                      <span className="count">{(reel.comments || []).length}</span>
                    </button>

                    <button
                      type="button"
                      className="btn-action-icon"
                      onClick={() => setShareModalPost(reel)}
                    >
                      <span className="icon">🚀</span>
                      <span className="label">Share</span>
                    </button>
                  </div>
                </div>

                {/* Comment Drawer Slider */}
                {openComments[reel._id] && (
                  <div className="reel-comments-drawer">
                    <div className="drawer-header">
                      <h4>Comments ({(reel.comments || []).length})</h4>
                      <button
                        type="button"
                        className="btn-close"
                        onClick={() => setOpenComments((prev) => ({ ...prev, [reel._id]: false }))}
                      >
                        ✕
                      </button>
                    </div>

                    <div className="drawer-comments-list">
                      {(reel.comments || []).length === 0 ? (
                        <p className="no-comments-msg">No comments yet. Start the conversation!</p>
                      ) : (
                        (reel.comments || []).map((c, i) => (
                          <div key={i} className="comment-item-row">
                            <img
                              src={c.user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                              alt=""
                              className="comment-user-avatar"
                            />
                            <div className="comment-bubble">
                              <span className="comment-user-name">{c.user?.name || 'User'}</span>
                              <span className="comment-text-body">{c.text}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {user && (
                      <div className="drawer-input-row">
                        <input
                          type="text"
                          className="input drawer-text-input"
                          placeholder="Add a comment..."
                          value={commentInputs[reel._id] || ''}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({ ...prev, [reel._id]: e.target.value }))
                          }
                          onKeyDown={(e) => e.key === 'Enter' && handleAddComment(reel._id)}
                        />
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAddComment(reel._id)}
                        >
                          Send
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Share Modal */}
      {shareModalPost && (
        <ShareModal
          post={shareModalPost}
          onClose={() => setShareModalPost(null)}
          onShared={() => {
            showToast({ type: 'success', title: 'Shared', message: 'Reel shared to feed!' });
            setShareModalPost(null);
          }}
        />
      )}
    </div>
  );
}
