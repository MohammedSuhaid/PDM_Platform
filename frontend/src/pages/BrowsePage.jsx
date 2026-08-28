import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { SkeletonExplanationCard } from '../components/SkeletonLoader';
import StarRating from '../components/StarRating';
import RubricSlider from '../components/RubricSlider';
import ShareModal from '../components/ShareModal';
import api from '../services/api';

export default function BrowsePage() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [explanations, setExplanations] = useState([]);
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  const [loading, setLoading] = useState(true);

  // Share Modal state
  const [shareItem, setShareItem] = useState(null);

  // AI Modals
  const [summaryModal, setSummaryModal] = useState(null);
  const [quizModal, setQuizModal] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});

  // Authoring / Editing Modal
  const [showAuthorModal, setShowAuthorModal] = useState(false);
  const [authorForm, setAuthorForm] = useState({
    id: null,
    title: '',
    content: '',
    tags: '',
    difficulty: 'Intermediate'
  });
  const [authorBusy, setAuthorBusy] = useState(false);

  // Review Modal
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    overallScore: 5,
    clarity: 5,
    depth: 5,
    structure: 5,
    feedback: ''
  });
  const [reviewBusy, setReviewBusy] = useState(false);
  const [userReviews, setUserReviews] = useState(() => {
    try {
      const saved = localStorage.getItem('nexus_user_reviews');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const computeRubricScore = (clarity, depth, structure) => {
    const weighted = (Number(clarity) * 0.4) + (Number(depth) * 0.35) + (Number(structure) * 0.25);
    return Math.min(5, Math.max(1, Math.round(weighted)));
  };

  const fetchUserReviews = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await api.get('/explanations/ratings/my');
      if (Array.isArray(res.data)) {
        const map = {};
        res.data.forEach((r) => {
          const expId = r.explanation?._id || r.explanation;
          if (expId) {
            map[expId.toString()] = {
              overallScore: r.overallScore,
              rubricScores: r.rubricScores
            };
          }
        });
        setUserReviews((prev) => {
          const merged = { ...prev, ...map };
          try {
            localStorage.setItem('nexus_user_reviews', JSON.stringify(merged));
          } catch {}
          return merged;
        });
      }
    } catch (err) {
      console.warn('Could not fetch user reviews:', err);
    }
  };

  useEffect(() => {
    fetchExplanations();
    fetchUserReviews();
  }, [tag, user]);

  const fetchExplanations = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (tag) params.tag = tag;
      const res = await api.get('/explanations', { params });
      setExplanations(res.data.explanations || []);
    } catch (err) {
      console.error('Error fetching explanations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSummary = async (id) => {
    try {
      const res = await api.get(`/explanations/${id}/summary`);
      setSummaryModal(res.data);
    } catch (err) {
      console.error('Error fetching summary:', err);
      showToast({
        type: 'error',
        title: 'Summary Error',
        message: 'Failed to generate AI summary'
      });
    }
  };

  const handleOpenQuiz = async (id) => {
    try {
      setQuizAnswers({});
      const res = await api.get(`/explanations/${id}/quiz`);
      setQuizModal(res.data);
    } catch (err) {
      console.error('Error fetching quiz:', err);
      showToast({
        type: 'error',
        title: 'Quiz Error',
        message: 'Failed to generate practice quiz'
      });
    }
  };

  // Author or Edit submission
  const handleSaveExplanation = async (e) => {
    e.preventDefault();
    if (!authorForm.title.trim() || !authorForm.content.trim()) {
      showToast({ type: 'warning', title: 'Validation', message: 'Title and content are required' });
      return;
    }

    try {
      setAuthorBusy(true);
      const tagsArray = authorForm.tags
        ? authorForm.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : ['General'];

      if (authorForm.id) {
        // Edit existing
        const res = await api.put(`/explanations/${authorForm.id}`, {
          title: authorForm.title,
          content: authorForm.content,
          tags: tagsArray,
          difficulty: authorForm.difficulty
        });
        setExplanations((prev) => prev.map((exp) => (exp._id === authorForm.id ? res.data : exp)));
        showToast({ type: 'success', title: 'Updated', message: 'Explanation updated successfully' });
      } else {
        // Create new
        const res = await api.post('/explanations', {
          title: authorForm.title,
          content: authorForm.content,
          tags: tagsArray,
          difficulty: authorForm.difficulty
        });
        setExplanations((prev) => [res.data, ...prev]);
        showToast({ type: 'success', title: 'Published', message: 'New explanation published!' });
      }

      setShowAuthorModal(false);
      setAuthorForm({ id: null, title: '', content: '', tags: '', difficulty: 'Intermediate' });
    } catch (err) {
      console.error('Error saving explanation:', err);
      showToast({
        type: 'error',
        title: 'Save Failed',
        message: err.response?.data?.message || 'Could not save explanation'
      });
    } finally {
      setAuthorBusy(false);
    }
  };

  // Delete author explanation
  const handleDeleteExplanation = async (id) => {
    if (!window.confirm('Are you sure you want to delete this explanation?')) return;
    try {
      await api.delete(`/explanations/${id}`);
      setExplanations((prev) => prev.filter((exp) => exp._id !== id));
      showToast({ type: 'success', title: 'Deleted', message: 'Explanation has been removed' });
    } catch (err) {
      console.error('Error deleting explanation:', err);
      showToast({ type: 'error', title: 'Delete Failed', message: 'Could not delete explanation' });
    }
  };

  // Submit multi-criteria rubric review
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;

    try {
      setReviewBusy(true);
      const evaluatedScore = computeRubricScore(reviewForm.clarity, reviewForm.depth, reviewForm.structure);
      const res = await api.post(`/explanations/${reviewModal._id}/rate`, {
        overallScore: evaluatedScore,
        rubricScores: {
          clarity: Number(reviewForm.clarity),
          depth: Number(reviewForm.depth),
          structure: Number(reviewForm.structure)
        },
        feedback: reviewForm.feedback
      });

      const actualScore = res.data.rating?.overallScore ?? evaluatedScore;

      // Update local state if ratings returned
      const newAvg = typeof res.data.averageRating === 'number'
        ? res.data.averageRating
        : (typeof res.data.explanationSummary?.averageRating === 'number'
            ? res.data.explanationSummary.averageRating
            : (typeof res.data.rating?.overallScore === 'number'
                ? res.data.rating.overallScore
                : (typeof reviewModal.averageRating === 'number' ? reviewModal.averageRating : actualScore)));

      const newCount = typeof res.data.ratingCount === 'number'
        ? res.data.ratingCount
        : (typeof res.data.explanationSummary?.ratingCount === 'number'
            ? res.data.explanationSummary.ratingCount
            : (reviewModal.ratingCount || 0) + 1);

      const reviewData = {
        overallScore: actualScore,
        rubricScores: {
          clarity: Number(reviewForm.clarity),
          depth: Number(reviewForm.depth),
          structure: Number(reviewForm.structure)
        }
      };

      setUserReviews((prev) => {
        const next = {
          ...prev,
          [reviewModal._id]: reviewData
        };
        try {
          localStorage.setItem('nexus_user_reviews', JSON.stringify(next));
        } catch {}
        return next;
      });

      setExplanations((prev) =>
        prev.map((exp) => {
          if (exp._id === reviewModal._id) {
            return {
              ...exp,
              isReviewed: true,
              userReview: reviewData,
              averageRating: newAvg,
              ratingCount: newCount
            };
          }
          return exp;
        })
      );

      showToast({ type: 'success', title: 'Review Submitted', message: `Your peer evaluation (${actualScore}★) has been recorded!` });
      setReviewModal(null);
    } catch (err) {
      console.error('Error submitting review:', err);
      showToast({
        type: 'error',
        title: 'Review Failed',
        message: err.response?.data?.message || 'Could not submit review'
      });
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>🔍 Browse Explanations</h2>
          <p style={{ color: 'var(--text-muted)' }}>Discover peer-reviewed tutorials and interactive lessons</p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setAuthorForm({ id: null, title: '', content: '', tags: '', difficulty: 'Intermediate' });
            setShowAuthorModal(true);
          }}
        >
          ✍️ Author Explanation
        </button>
      </div>

      {/* Search Bar */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <input
          className="input"
          placeholder="Search by keyword, topic, or concept..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && fetchExplanations()}
        />
        <button type="button" className="btn btn-primary" onClick={fetchExplanations}>
          Search
        </button>
      </div>

      {/* Content Grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          <SkeletonExplanationCard />
          <SkeletonExplanationCard />
          <SkeletonExplanationCard />
        </div>
      ) : explanations.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>No explanations found matching your query.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {explanations.map((exp) => {
            const isAuthor = user && (user._id === (exp.author?._id || exp.author));
            return (
              <div key={exp._id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <Link
                    to={`/profile/${exp.author?._id || exp.author}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', color: 'inherit' }}
                    title="View user profile & statistics"
                  >
                    <img
                      src={exp.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                      alt={exp.author?.name}
                      style={{ width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer' }}
                    />
                    <div>
                      <p style={{ fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer' }}>{exp.author?.name || 'Academic Contributor'}</p>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        ⚡ Elo {exp.author?.reputation?.elo || 1200}
                      </span>
                    </div>
                  </Link>

                  {/* Contextual Author Actions */}
                  {isAuthor && (
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        title="Edit Explanation"
                        onClick={() => {
                          setAuthorForm({
                            id: exp._id,
                            title: exp.title,
                            content: exp.content,
                            tags: (exp.tags || []).join(', '),
                            difficulty: exp.difficulty || 'Intermediate'
                          });
                          setShowAuthorModal(true);
                        }}
                      >
                        ✏️
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        title="Delete Explanation"
                        style={{ color: 'var(--accent-rose, #f43f5e)' }}
                        onClick={() => handleDeleteExplanation(exp._id)}
                      >
                        🗑️
                      </button>
                    </div>
                  )}
                </div>

                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>{exp.title}</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: '1.4', flex: 1 }}>
                  {exp.content.slice(0, 140)}...
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
                  {(exp.tags || []).map((t) => (
                    <span key={t} className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
                      #{t}
                    </span>
                  ))}
                  {exp.difficulty && (
                    <span className="badge badge-outline" style={{ fontSize: '0.7rem' }}>
                      {exp.difficulty}
                    </span>
                  )}
                </div>

                {/* Primary Action Buttons */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.35rem', marginTop: 'auto' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    style={{ fontSize: '0.72rem', padding: '0.3rem 0.2rem' }}
                    onClick={() => handleOpenSummary(exp._id)}
                  >
                    ✨ Summary
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-xs"
                    style={{ fontSize: '0.72rem', padding: '0.3rem 0.2rem' }}
                    onClick={() => handleOpenQuiz(exp._id)}
                  >
                    🧠 Quiz
                  </button>
                  {isAuthor ? (
                    <button
                      type="button"
                      className="btn btn-subtle btn-xs"
                      style={{ fontSize: '0.72rem', padding: '0.3rem 0.2rem', opacity: 0.6, cursor: 'not-allowed' }}
                      disabled
                      title="You cannot evaluate your own explanation"
                    >
                      👤 Author
                    </button>
                  ) : (exp.isReviewed || userReviews[exp._id]) ? (
                    <button
                      type="button"
                      className="btn btn-subtle btn-xs"
                      style={{
                        fontSize: '0.72rem',
                        padding: '0.3rem 0.2rem',
                        color: '#10b981',
                        borderColor: 'rgba(16,185,129,0.3)',
                        background: 'rgba(16,185,129,0.15)',
                        fontWeight: 600,
                        cursor: 'default'
                      }}
                      title={`Your evaluation: ${userReviews[exp._id]?.overallScore ?? exp.userReview?.overallScore ?? 5}/5`}
                      disabled
                    >
                      ✓ Reviewed ({userReviews[exp._id]?.overallScore ?? exp.userReview?.overallScore ?? 5}★)
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      style={{ fontSize: '0.72rem', padding: '0.3rem 0.2rem' }}
                      onClick={() => {
                        setReviewModal(exp);
                        setReviewForm({ overallScore: 5, clarity: 5, depth: 5, structure: 5, feedback: '' });
                      }}
                    >
                      ⭐ Review
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    style={{ fontSize: '0.72rem', padding: '0.3rem 0.2rem' }}
                    onClick={() => setShareItem(exp)}
                  >
                    🚀 Share
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-light)', paddingTop: '0.75rem', marginTop: '0.75rem' }}>
                  <span className="badge badge-gold">
                    ⭐ {typeof exp.averageRating === 'number' ? exp.averageRating.toFixed(1) : (typeof exp.averageRating === 'string' ? exp.averageRating : (exp.averageRating?.overallScore || '5.0'))} ({exp.ratingCount || 0})
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>👁️ {exp.views || 0} views</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Author / Edit Modal */}
      {showAuthorModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '1rem' }}>
          <div className="card" style={{ maxWidth: '600px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                {authorForm.id ? '✏️ Edit Explanation' : '✍️ Author New Explanation'}
              </h3>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => setShowAuthorModal(false)}>✕</button>
            </div>

            <form onSubmit={handleSaveExplanation}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Title *</label>
                <input
                  className="input"
                  placeholder="e.g. Understanding Dijkstra Shortest Path"
                  value={authorForm.title}
                  onChange={(e) => setAuthorForm({ ...authorForm, title: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Tags (comma-separated)</label>
                  <input
                    className="input"
                    placeholder="Algorithms, Graphs, CS"
                    value={authorForm.tags}
                    onChange={(e) => setAuthorForm({ ...authorForm, tags: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Difficulty</label>
                  <select
                    className="input"
                    value={authorForm.difficulty}
                    onChange={(e) => setAuthorForm({ ...authorForm, difficulty: e.target.value })}
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Explanation Content (Markdown supported) *</label>
                <textarea
                  className="input"
                  style={{ minHeight: '160px', resize: 'vertical' }}
                  placeholder="Provide an intuitive breakdown, key analogies, and technical proof..."
                  value={authorForm.content}
                  onChange={(e) => setAuthorForm({ ...authorForm, content: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAuthorModal(false)} disabled={authorBusy}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={authorBusy}>
                  {authorBusy ? 'Saving...' : authorForm.id ? 'Save Changes' : 'Publish Explanation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Multi-Criteria Rubric Review Modal */}
      {reviewModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '1rem' }}>
          <div className="card" style={{ maxWidth: '540px', width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>⭐ Peer Evaluation & Rubric</h3>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => setReviewModal(null)}>✕</button>
            </div>

            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Reviewing: <strong>{reviewModal.title}</strong>
            </p>

            <form onSubmit={handleSubmitReview}>
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                    Overall Evaluation Score
                  </label>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fbbf24' }}>
                    {reviewForm.overallScore} / 5 Stars
                  </span>
                </div>
                <StarRating
                  value={reviewForm.overallScore}
                  setValue={(val) => {
                    const s = Number(val);
                    setReviewForm((prev) => ({ ...prev, overallScore: s, clarity: s, depth: s, structure: s }));
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '8px' }}>
                <RubricSlider
                  label="Clarity & Articulation (Weight: 40%)"
                  value={reviewForm.clarity}
                  setValue={(val) => {
                    const c = Number(val);
                    const composite = computeRubricScore(c, reviewForm.depth, reviewForm.structure);
                    setReviewForm((prev) => ({ ...prev, clarity: c, overallScore: composite }));
                  }}
                  min={1}
                  max={5}
                />
                <RubricSlider
                  label="Depth & Rigor (Weight: 35%)"
                  value={reviewForm.depth}
                  setValue={(val) => {
                    const d = Number(val);
                    const composite = computeRubricScore(reviewForm.clarity, d, reviewForm.structure);
                    setReviewForm((prev) => ({ ...prev, depth: d, overallScore: composite }));
                  }}
                  min={1}
                  max={5}
                />
                <RubricSlider
                  label="Engagement & Structure (Weight: 25%)"
                  value={reviewForm.structure}
                  setValue={(val) => {
                    const s = Number(val);
                    const composite = computeRubricScore(reviewForm.clarity, reviewForm.depth, s);
                    setReviewForm((prev) => ({ ...prev, structure: s, overallScore: composite }));
                  }}
                  min={1}
                  max={5}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Feedback & Suggestions</label>
                <textarea
                  className="input"
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  placeholder="Share constructive feedback to improve this explanation..."
                  value={reviewForm.feedback}
                  onChange={(e) => setReviewForm({ ...reviewForm, feedback: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setReviewModal(null)} disabled={reviewBusy}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={reviewBusy}>
                  {reviewBusy ? 'Submitting...' : 'Submit Evaluation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Key Takeaways Modal */}
      {summaryModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '1rem' }}>
          <div className="card" style={{ maxWidth: '540px', width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>✨ AI Key Takeaways</h3>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => setSummaryModal(null)}>✕</button>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              ⏱️ Estimated Reading Time: <strong>{summaryModal.estimatedReadingTimeMinutes || 3} min</strong>
            </p>
            <div style={{ background: 'var(--bg-main)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
              <ul style={{ paddingLeft: '1.2rem', fontSize: '0.9rem', lineHeight: '1.6' }}>
                {(summaryModal.keyTakeaways || []).map((t, idx) => (
                  <li key={idx} style={{ marginBottom: '0.4rem' }}>{t}</li>
                ))}
              </ul>
            </div>
            <button type="button" className="btn btn-outline btn-sm" style={{ width: '100%' }} onClick={() => setSummaryModal(null)}>
              Close Takeaways
            </button>
          </div>
        </div>
      )}

      {/* AI Practice Quiz Modal */}
      {quizModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '1rem' }}>
          <div className="card" style={{ maxWidth: '640px', width: '100%', maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>🧠 Practice Quiz</h3>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => setQuizModal(null)}>✕</button>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Test your understanding of core concepts:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {(quizModal.questions || []).map((q, qIdx) => {
                const selectedOpt = quizAnswers[qIdx];
                const isAnswered = selectedOpt !== undefined;
                const isCorrect = selectedOpt === q.correctIndex;

                return (
                  <div key={qIdx} style={{ background: 'var(--bg-main)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                    <p style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.75rem' }}>
                      {qIdx + 1}. {q.question}
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {q.options.map((opt, optIdx) => {
                        let bg = 'var(--bg-card)';
                        if (isAnswered) {
                          if (optIdx === q.correctIndex) bg = 'rgba(16, 185, 129, 0.2)';
                          else if (selectedOpt === optIdx) bg = 'rgba(244, 63, 94, 0.2)';
                        }
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            style={{
                              textAlign: 'left',
                              padding: '0.6rem 0.8rem',
                              borderRadius: '6px',
                              border: selectedOpt === optIdx ? '1px solid var(--primary)' : '1px solid var(--border)',
                              background: bg,
                              color: 'var(--text-main)',
                              fontSize: '0.85rem',
                              cursor: 'pointer'
                            }}
                            onClick={() => setQuizAnswers({ ...quizAnswers, [qIdx]: optIdx })}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {isAnswered && (
                      <p style={{ fontSize: '0.8rem', marginTop: '0.6rem', color: isCorrect ? 'var(--accent-green)' : 'var(--accent-gold)' }}>
                        {isCorrect ? '✅ Correct! ' : '💡 Explanation: '} {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ width: '100%', marginTop: '1.25rem' }} onClick={() => setQuizModal(null)}>
              Finish Practice Quiz
            </button>
          </div>
        </div>
      )}

      {/* Share Explanation Modal */}
      {shareItem && (
        <ShareModal
          isOpen={Boolean(shareItem)}
          onClose={() => setShareItem(null)}
          item={shareItem}
          onShareSuccess={() => {
            showToast?.({ type: 'success', title: 'Explanation Shared', message: 'Shared explanation to your social feed!' });
          }}
        />
      )}
    </div>
  );
}
