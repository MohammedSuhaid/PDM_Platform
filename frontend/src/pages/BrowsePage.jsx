import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { SkeletonExplanationCard } from '../components/SkeletonLoader';
import api from '../services/api';

export default function BrowsePage() {
  const { showToast } = useToast();
  const [explanations, setExplanations] = useState([]);
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  const [loading, setLoading] = useState(true);
  const [summaryModal, setSummaryModal] = useState(null);
  const [quizModal, setQuizModal] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});

  useEffect(() => {
    fetchExplanations();
  }, [tag]);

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

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>🔍 Browse Explanations</h2>
          <p style={{ color: 'var(--text-muted)' }}>Discover peer-reviewed tutorials and interactive lessons</p>
        </div>
      </div>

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
          {explanations.map((exp) => (
            <div key={exp._id} className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
                <img
                  src={exp.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                  alt={exp.author?.name}
                  style={{ width: '32px', height: '32px', borderRadius: '50%' }}
                />
                <div>
                  <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{exp.author?.name}</p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>⚡ Elo {exp.author?.reputation?.elo || 1200}</span>
                </div>
              </div>

              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>{exp.title}</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: '1.4' }}>
                {exp.content.slice(0, 140)}...
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
                {(exp.tags || []).map((t) => (
                  <span key={t} className="badge badge-primary" style={{ fontSize: '0.7rem' }}>#{t}</span>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.75rem' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  style={{ flex: 1, fontSize: '0.75rem' }}
                  onClick={() => handleOpenSummary(exp._id)}
                >
                  ✨ AI Summary
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  style={{ flex: 1, fontSize: '0.75rem' }}
                  onClick={() => handleOpenQuiz(exp._id)}
                >
                  🧠 Practice Quiz
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-light)', paddingTop: '0.75rem', marginTop: '0.75rem' }}>
                <span className="badge badge-gold">⭐ {exp.averageRating || '5.0'} ({exp.ratingCount || 0})</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>👁️ {exp.views || 0} views</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* AI Key Takeaways Modal */}
      {summaryModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '1rem' }}>
          <div className="card" style={{ maxWidth: '540px', width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>✨ AI Key Takeaways</h3>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => setSummaryModal(null)}>✕</button>
            </div>
            <h4 style={{ fontSize: '1rem', color: 'var(--primary)', marginBottom: '0.4rem' }}>{summaryModal.title}</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              ⏱️ Estimated Reading Time: {summaryModal.estimatedReadingTimeMinutes} min | Author: {summaryModal.author}
            </p>
            <p style={{ fontSize: '0.9rem', marginBottom: '1.25rem', lineHeight: '1.5' }}>{summaryModal.summary}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.5rem' }}>
              {(summaryModal.keyTakeaways || []).map((bullet, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '0.5rem', fontSize: '0.85rem', background: 'var(--bg-subtle)', padding: '0.6rem 0.8rem', borderRadius: '6px', border: '1px solid var(--border-light)' }}>
                  <span>💡</span>
                  <span>{bullet}</span>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-primary btn-sm" style={{ width: '100%' }} onClick={() => setSummaryModal(null)}>
              Done
            </button>
          </div>
        </div>
      )}

      {/* AI Practice Quiz Modal */}
      {quizModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '1rem' }}>
          <div className="card" style={{ maxWidth: '600px', width: '100%', maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>🧠 {quizModal.title}</h3>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => setQuizModal(null)}>✕</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {(quizModal.questions || []).map((q, qIdx) => {
                const selectedOpt = quizAnswers[qIdx];
                const isAnswered = selectedOpt !== undefined;
                const isCorrect = selectedOpt === q.correctIndex;

                return (
                  <div key={q.questionId} style={{ background: 'var(--bg-subtle)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                    <p style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.75rem' }}>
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
    </div>
  );
}
