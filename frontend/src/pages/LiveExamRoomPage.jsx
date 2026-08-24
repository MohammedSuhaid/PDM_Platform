import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { fireConfetti } from '../utils/confetti';

export default function LiveExamRoomPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [infractionCount, setInfractionCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [scoreResult, setScoreResult] = useState(null);

  // Issue 5 Fix: Debounce/cooldown ref for tab blur infractions
  const lastInfractionTimeRef = useRef(0);

  useEffect(() => {
    fetchExam();
  }, [id]);

  useEffect(() => {
    // Issue 5 Fix: Tab focus / blur anti-cheating detection with 2-second cooldown
    const handleBlur = async () => {
      if (submitted) return;
      const now = Date.now();
      if (now - lastInfractionTimeRef.current < 2000) return; // 2s cooldown debounce

      lastInfractionTimeRef.current = now;
      try {
        const res = await api.post(`/exams/${id}/infraction`, {
          type: 'tab_switch',
          details: 'Window lost focus / Tab switched during live proctoring'
        });
        setInfractionCount(res.data.infractionCount);
        alert(`⚠️ Warning: Window focus lost! Infraction count: ${res.data.infractionCount}/3`);
      } catch (err) {
        console.error('Error logging infraction:', err);
      }
    };

    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, [id, submitted]);

  const fetchExam = async () => {
    try {
      const res = await api.get(`/exams/${id}`);
      setExam(res.data);
      setTimeLeft((res.data.durationMinutes || 30) * 60);
    } catch (err) {
      console.error('Error fetching exam:', err);
    }
  };

  const handleSelectAnswer = (qIndex, option) => {
    setAnswers({ ...answers, [qIndex]: option });
  };

  const handleSubmit = async () => {
    try {
      const payloadAnswers = Object.entries(answers).map(([qIndex, answer]) => ({
        questionIndex: Number(qIndex),
        answer
      }));

      const res = await api.post(`/exams/${id}/submit`, { answers: payloadAnswers });
      setSubmitted(true);
      setScoreResult(res.data);
      fireConfetti({ particleCount: 75, spread: 80 });
      showToast({
        type: 'success',
        title: '🎉 Exam Submitted',
        message: `Scored ${res.data?.score || 0} pts with status: ${res.data?.status || 'passed'}`
      });
    } catch (err) {
      console.error('Error submitting exam:', err);
      showToast({
        type: 'error',
        title: 'Submission Error',
        message: 'Could not submit exam responses'
      });
    }
  };

  if (!exam) return <div className="container" style={{ padding: '2rem' }}>Loading Exam Room...</div>;

  return (
    <div className="container" style={{ maxWidth: '800px', padding: '2rem 1rem' }}>
      {/* Live Proctoring Header */}
      <div className="card" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>{exam.title}</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Live Proctoring Active | Candidate: {user?.name}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <span className="badge badge-gold">Infractions: {infractionCount}/3</span>
          <span className="badge badge-primary">Status: {submitted ? 'Submitted' : 'In-Progress'}</span>
        </div>
      </div>

      {submitted ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-green)', marginBottom: '0.5rem' }}>
            🎉 Exam Submitted Successfully!
          </h3>
          <p style={{ fontSize: '1.1rem', marginBottom: '1.5rem' }}>
            Your Score: <strong>{scoreResult?.score || 0} pts</strong> (Status: {scoreResult?.status})
          </p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/exams')}>
            Return to Exams
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {(exam.questions || []).map((q, idx) => (
            <div key={idx} className="card">
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                Question {idx + 1}: {q.questionText}
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {(q.options || []).map((opt) => {
                  const isSelected = answers[idx] === opt;
                  return (
                    <label
                      key={opt}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        padding: '0.65rem 1rem',
                        borderRadius: '8px',
                        background: isSelected ? 'var(--primary-light)' : 'var(--bg-subtle)',
                        border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border)',
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="radio"
                        name={`q_${idx}`}
                        checked={isSelected}
                        onChange={() => handleSelectAnswer(idx, opt)}
                      />
                      <span style={{ fontSize: '0.9rem' }}>{opt}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          <button type="button" className="btn btn-primary" style={{ padding: '0.8rem' }} onClick={handleSubmit}>
            Submit Answers & Finish Exam
          </button>
        </div>
      )}
    </div>
  );
}
