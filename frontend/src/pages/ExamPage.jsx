import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function ExamPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Exam Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState(30);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExams = async () => {
    try {
      setLoading(true);
      const res = await api.get('/exams');
      setExams(res.data || []);
    } catch (err) {
      console.error('Error fetching exams:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    try {
      await api.post('/exams', {
        title,
        description,
        durationMinutes: duration,
        isPublished: true,
        questions: [
          {
            questionText: 'What is the time complexity of searching in a balanced Binary Search Tree?',
            type: 'mcq',
            options: ['O(1)', 'O(log N)', 'O(N)', 'O(N^2)'],
            correctAnswer: 'O(log N)',
            points: 10
          },
          {
            questionText: 'Which React hook is used to manage mutable state across renders without causing a re-render?',
            type: 'mcq',
            options: ['useState', 'useRef', 'useEffect', 'useMemo'],
            correctAnswer: 'useRef',
            points: 10
          }
        ]
      });
      setShowCreate(false);
      fetchExams();
      alert('📝 Exam created and published successfully!');
    } catch (err) {
      console.error('Error creating exam:', err);
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>📝 Online Exams & Proctoring</h2>
          <p style={{ color: 'var(--text-muted)' }}>Real-time invigilation, browser-focus infraction logging, and auto-scoring</p>
        </div>
        {(user?.role === 'tutor' || user?.role === 'admin') && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCreate(!showCreate)}>
            {showCreate ? 'Cancel' : '+ Create New Exam'}
          </button>
        )}
      </div>

      {showCreate && (
        <div className="card" style={{ marginBottom: '2rem', maxWidth: '600px' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Create New Invigilated Exam</h3>
          <form onSubmit={handleCreateExam} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <input className="input" placeholder="Exam Title (e.g. Data Structures Midterm)" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <textarea className="textarea" placeholder="Exam Instructions / Description" value={description} onChange={(e) => setDescription(e.target.value)} />
            <input className="input" type="number" placeholder="Duration in minutes" value={duration} onChange={(e) => setDuration(Number(e.target.value))} required />
            <button type="submit" className="btn btn-primary btn-sm">Publish Exam</button>
          </form>
        </div>
      )}

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading exams...</p>
      ) : exams.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>No active exams found.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {exams.map((exam) => (
            <div key={exam._id} className="card">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.4rem' }}>{exam.title}</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>{exam.description || 'Proctored online examination.'}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span className="badge badge-primary">⏱️ {exam.durationMinutes} mins</span>
                <span className="badge badge-gold">📋 {(exam.questions || []).length} Questions</span>
              </div>
              <button type="button" className="btn btn-primary btn-sm" style={{ width: '100%' }} onClick={() => navigate(`/exams/${exam._id}/room`)}>
                Enter Proctored Room
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
