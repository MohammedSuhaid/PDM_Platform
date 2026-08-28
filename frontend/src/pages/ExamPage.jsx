import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function ExamPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Exam Form State
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState(45);
  const [notifyConnectedStudents, setNotifyConnectedStudents] = useState(true);
  const [questions, setQuestions] = useState([
    {
      questionText: 'What is the time complexity of searching in a balanced Binary Search Tree?',
      type: 'mcq',
      options: ['O(1)', 'O(log N)', 'O(N)', 'O(N^2)'],
      correctAnswer: 'O(log N)',
      points: 10
    },
    {
      questionText: 'Implement a function to reverse a linked list.',
      type: 'code',
      language: 'javascript',
      starterCode: 'function reverseList(head) {\n  // your implementation here\n}',
      points: 20
    }
  ]);

  // Submissions Storage & Grading Modal State
  const [activeStorageExam, setActiveStorageExam] = useState(null);
  const [storageData, setStorageData] = useState(null);
  const [loadingStorage, setLoadingStorage] = useState(false);
  const [gradesInput, setGradesInput] = useState({});
  const [feedbackInput, setFeedbackInput] = useState({});
  const [gradingSubmitting, setGradingSubmitting] = useState({});
  const [invigilatorTargetId, setInvigilatorTargetId] = useState('');
  const [assigningInvigilator, setAssigningInvigilator] = useState(false);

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

  const handleAddQuestion = (type = 'mcq') => {
    let newQ = {
      questionText: '',
      type,
      points: 10
    };

    if (type === 'mcq') {
      newQ.options = ['Option A', 'Option B', 'Option C', 'Option D'];
      newQ.correctAnswer = 'Option A';
    } else if (type === 'code') {
      newQ.language = 'javascript';
      newQ.starterCode = '// Write your code solution below\nfunction solution() {\n\n}';
    } else if (type === 'writing') {
      newQ.prompt = 'Explain your reasoning and methodology in detail.';
    } else if (type === 'form') {
      newQ.formFields = [{ label: 'Response', inputType: 'text' }];
    }

    setQuestions([...questions, newQ]);
  };

  const handleUpdateQuestion = (index, field, value) => {
    const updated = [...questions];
    updated[index][field] = value;
    setQuestions(updated);
  };

  const handleUpdateOption = (qIdx, optIdx, val) => {
    const updated = [...questions];
    updated[qIdx].options[optIdx] = val;
    setQuestions(updated);
  };

  const handleRemoveQuestion = (index) => {
    if (questions.length <= 1) {
      showToast?.({ type: 'warning', title: 'Minimum 1 Question', message: 'Exam must have at least 1 question.' });
      return;
    }
    setQuestions(questions.filter((_, idx) => idx !== index));
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const res = await api.post('/exams', {
        title: title.trim(),
        description: description.trim(),
        durationMinutes: duration,
        isPublished: true,
        isLaunched: notifyConnectedStudents,
        questions
      });

      setShowCreate(false);
      setTitle('');
      setDescription('');
      fetchExams();

      showToast?.({
        type: 'success',
        title: 'Exam Published',
        message: notifyConnectedStudents
          ? '🚀 Exam launched and live notifications dispatched to connected students!'
          : '📝 Exam created and published successfully.'
      });
    } catch (err) {
      console.error('Error creating exam:', err);
      showToast?.({
        type: 'error',
        title: 'Creation Failed',
        message: err.response?.data?.message || 'Failed to create exam'
      });
    }
  };

  const handleOpenStorage = async (exam) => {
    try {
      setActiveStorageExam(exam);
      setLoadingStorage(true);
      const res = await api.get(`/exams/${exam._id}/submissions`);
      setStorageData(res.data);

      const initialGrades = {};
      const initialFeedback = {};
      (res.data.submissions || []).forEach((sub) => {
        const uId = sub.user?._id || sub.user;
        initialGrades[uId] = sub.grade !== undefined ? sub.grade : (sub.score || 0);
        initialFeedback[uId] = sub.feedback || '';
      });
      setGradesInput(initialGrades);
      setFeedbackInput(initialFeedback);
    } catch (err) {
      showToast?.({
        type: 'error',
        title: 'Access Denied',
        message: err.response?.data?.message || 'Only creator/invigilator can access storage.'
      });
      setActiveStorageExam(null);
    } finally {
      setLoadingStorage(false);
    }
  };

  const handleGradeSubmission = async (examineeUserId) => {
    if (!activeStorageExam) return;
    try {
      setGradingSubmitting((prev) => ({ ...prev, [examineeUserId]: true }));
      const gradeVal = Number(gradesInput[examineeUserId] || 0);
      const feedbackVal = feedbackInput[examineeUserId] || '';

      await api.post(`/exams/${activeStorageExam._id}/submissions/${examineeUserId}/grade`, {
        grade: gradeVal,
        feedback: feedbackVal
      });

      showToast?.({
        type: 'success',
        title: 'Grade Recorded',
        message: 'Graded script saved and student notified successfully!'
      });

      // Refresh submissions
      const updated = await api.get(`/exams/${activeStorageExam._id}/submissions`);
      setStorageData(updated.data);
    } catch (err) {
      showToast?.({
        type: 'error',
        title: 'Grading Error',
        message: err.response?.data?.message || 'Failed to submit grade'
      });
    } finally {
      setGradingSubmitting((prev) => ({ ...prev, [examineeUserId]: false }));
    }
  };

  const handleAssignInvigilator = async (e) => {
    e.preventDefault();
    if (!activeStorageExam || !invigilatorTargetId.trim()) return;

    try {
      setAssigningInvigilator(true);
      await api.post(`/exams/${activeStorageExam._id}/invigilators`, {
        targetUserId: invigilatorTargetId.trim()
      });

      showToast?.({
        type: 'success',
        title: 'Invigilator Assigned',
        message: 'User assigned as invigilator and notified!'
      });
      setInvigilatorTargetId('');

      // Refresh storage
      const res = await api.get(`/exams/${activeStorageExam._id}/submissions`);
      setStorageData(res.data);
    } catch (err) {
      showToast?.({
        type: 'error',
        title: 'Assignment Failed',
        message: err.response?.data?.message || 'Could not assign invigilator'
      });
    } finally {
      setAssigningInvigilator(false);
    }
  };

  const isCreatorOrAdmin = user?.role === 'tutor' || user?.role === 'admin';

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)' }}>📝 Online Exams & Proctoring</h2>
          <p style={{ color: 'var(--text-muted)' }}>Multi-user proctoring, live exam room chat, custom question builders, and creator script storage</p>
        </div>
        {isCreatorOrAdmin && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowCreate(!showCreate)}
          >
            {showCreate ? '✕ Cancel' : '+ Create Customized Exam'}
          </button>
        )}
      </div>

      {/* Customized Exam Creator Form */}
      {showCreate && (
        <div className="card" style={{ marginBottom: '2.5rem', border: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1.2rem', color: 'var(--text-main)' }}>
            🛠️ Create Customized Invigilated Exam
          </h3>
          <form onSubmit={handleCreateExam} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.3rem', display: 'block' }}>
                  Exam Title *
                </label>
                <input
                  className="input"
                  placeholder="e.g. Data Structures Midterm & Coding Lab"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.3rem', display: 'block' }}>
                  Duration (minutes) *
                </label>
                <input
                  className="input"
                  type="number"
                  min="5"
                  max="240"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  required
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.3rem', display: 'block' }}>
                Instructions / Rubric
              </label>
              <textarea
                className="textarea"
                rows="2"
                placeholder="Guidelines, permitted languages, anti-cheat regulations..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Questions Builder Section */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                  Questions ({questions.length})
                </h4>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => handleAddQuestion('mcq')}>
                    + Multiple Choice
                  </button>
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => handleAddQuestion('code')}>
                    + Live Coding
                  </button>
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => handleAddQuestion('writing')}>
                    + Essay / Writing
                  </button>
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => handleAddQuestion('form')}>
                    + Form Type
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {questions.map((q, qIdx) => (
                  <div
                    key={qIdx}
                    style={{
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      padding: '1rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--primary)' }}>
                        Q{qIdx + 1}: {q.type.toUpperCase()}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Points:</label>
                        <input
                          type="number"
                          className="input"
                          style={{ width: '70px', padding: '0.2rem 0.5rem', height: '30px' }}
                          value={q.points}
                          onChange={(e) => handleUpdateQuestion(qIdx, 'points', Number(e.target.value))}
                        />
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          style={{ color: '#ef4444' }}
                          onClick={() => handleRemoveQuestion(qIdx)}
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <input
                      className="input"
                      style={{ marginBottom: '0.6rem' }}
                      placeholder="Enter question text or prompt..."
                      value={q.questionText}
                      onChange={(e) => handleUpdateQuestion(qIdx, 'questionText', e.target.value)}
                      required
                    />

                    {/* MCQ Options */}
                    {q.type === 'mcq' && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem' }}>
                        {(q.options || []).map((opt, optIdx) => (
                          <div key={optIdx} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <input
                              type="radio"
                              name={`correct_${qIdx}`}
                              checked={q.correctAnswer === opt}
                              onChange={() => handleUpdateQuestion(qIdx, 'correctAnswer', opt)}
                              title="Mark as correct answer"
                            />
                            <input
                              className="input"
                              style={{ padding: '0.3rem 0.6rem' }}
                              value={opt}
                              onChange={(e) => handleUpdateOption(qIdx, optIdx, e.target.value)}
                              placeholder={`Option ${optIdx + 1}`}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Live Coding Options */}
                    {q.type === 'code' && (
                      <div>
                        <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '0.4rem', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Language:</span>
                          <select
                            className="select"
                            style={{ width: '150px', padding: '0.2rem 0.5rem' }}
                            value={q.language}
                            onChange={(e) => handleUpdateQuestion(qIdx, 'language', e.target.value)}
                          >
                            <option value="javascript">JavaScript</option>
                            <option value="python">Python</option>
                            <option value="java">Java</option>
                            <option value="cpp">C++</option>
                          </select>
                        </div>
                        <textarea
                          className="textarea"
                          rows="3"
                          style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
                          placeholder="Starter code / boilerplate function..."
                          value={q.starterCode}
                          onChange={(e) => handleUpdateQuestion(qIdx, 'starterCode', e.target.value)}
                        />
                      </div>
                    )}

                    {/* Writing / Essay Options */}
                    {q.type === 'writing' && (
                      <textarea
                        className="textarea"
                        rows="2"
                        placeholder="Additional writing instructions, rubric guidelines, word limits..."
                        value={q.prompt}
                        onChange={(e) => handleUpdateQuestion(qIdx, 'prompt', e.target.value)}
                      />
                    )}

                    {/* Google Forms Type Options */}
                    {q.type === 'form' && (
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        📋 Form Question: Candidates will enter structured text responses with live validation.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Launch & Notify Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', background: 'var(--bg-subtle)', padding: '0.8rem 1rem', borderRadius: '8px' }}>
              <input
                type="checkbox"
                id="notifyCheck"
                checked={notifyConnectedStudents}
                onChange={(e) => setNotifyConnectedStudents(e.target.checked)}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <label htmlFor="notifyCheck" style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer' }}>
                🚀 Launch exam immediately & notify all connected peers/students in real time
              </label>
            </div>

            <button type="submit" className="btn btn-primary" style={{ padding: '0.75rem', fontWeight: 700 }}>
              Publish & Launch Exam
            </button>
          </form>
        </div>
      )}

      {/* Submissions Storage & Grading Modal */}
      {activeStorageExam && (
        <div className="modal-backdrop">
          <div className="card" style={{ maxWidth: '850px', width: '95%', maxHeight: '90vh', overflowY: 'auto', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '0.8rem', marginBottom: '1.2rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
                  📦 Exam Scripts Storage & Grading: {activeStorageExam.title}
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Only visible to exam creator & assigned invigilators.
                </p>
              </div>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => setActiveStorageExam(null)}>
                ✕ Close
              </button>
            </div>

            {/* Add Invigilator Section */}
            <div style={{ background: 'var(--bg-subtle)', padding: '0.8rem 1rem', borderRadius: '8px', marginBottom: '1.2rem', border: '1px solid var(--border)' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 700, margin: '0 0 0.5rem', color: 'var(--text-main)' }}>
                🛡️ Assign Co-Invigilator
              </h4>
              <form onSubmit={handleAssignInvigilator} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  className="input"
                  placeholder="Enter User ID to assign as invigilator..."
                  value={invigilatorTargetId}
                  onChange={(e) => setInvigilatorTargetId(e.target.value)}
                  style={{ flex: 1, minWidth: '220px' }}
                />
                <button type="submit" className="btn btn-outline btn-sm" disabled={assigningInvigilator}>
                  {assigningInvigilator ? 'Assigning...' : '+ Add Invigilator'}
                </button>
              </form>
              {storageData?.invigilators?.length > 0 && (
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Current Invigilators:</span>
                  {storageData.invigilators.map((inv) => (
                    <span key={inv._id} className="badge badge-primary" style={{ fontSize: '0.75rem' }}>
                      🛡️ {inv.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Submissions List */}
            {loadingStorage ? (
              <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Loading stored scripts...</p>
            ) : (storageData?.submissions || []).length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                No student submissions recorded for this exam yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                {storageData.submissions.map((sub, idx) => {
                  const student = sub.user || {};
                  const studentId = student._id || student;
                  const isExpelled = sub.status === 'expelled';
                  const isGraded = sub.status === 'graded';

                  return (
                    <div
                      key={sub._id || idx}
                      style={{
                        background: 'var(--bg-card)',
                        border: `1px solid ${isExpelled ? '#ef4444' : isGraded ? '#10b981' : 'var(--border)'}`,
                        borderRadius: '10px',
                        padding: '1.2rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.8rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <img
                            src={student.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${student.name || 'Candidate'}`}
                            alt={student.name}
                            style={{ width: '40px', height: '40px', borderRadius: '50%' }}
                          />
                          <div>
                            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
                              {student.name || 'Candidate'}
                            </h4>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{student.email}</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          <span className={`badge ${isExpelled ? 'badge-danger' : isGraded ? 'badge-success' : 'badge-gold'}`}>
                            {isExpelled ? '🚫 Expelled' : isGraded ? '✓ Graded' : '⏳ Pending Review'}
                          </span>
                          <span className="badge badge-subtle">
                            Infractions: {sub.infractionCount || 0}
                          </span>
                        </div>
                      </div>

                      {/* Answers Scripts Viewer */}
                      <div style={{ background: 'var(--bg-subtle)', borderRadius: '8px', padding: '0.8rem', marginBottom: '1rem' }}>
                        <h5 style={{ fontSize: '0.85rem', fontWeight: 700, margin: '0 0 0.5rem', color: 'var(--text-main)' }}>
                          Exam Script Responses:
                        </h5>
                        {(sub.answers || []).length === 0 ? (
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>No written answers submitted.</p>
                        ) : (
                          (sub.answers || []).map((ans, aIdx) => {
                            const q = storageData.questions?.[ans.questionIndex];
                            return (
                              <div key={aIdx} style={{ marginBottom: '0.6rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.4rem' }}>
                                <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', margin: '0 0 0.2rem' }}>
                                  Q{ans.questionIndex + 1}: {q?.questionText || 'Question'} ({q?.points || 10} pts)
                                </p>
                                {q?.type === 'code' ? (
                                  <pre style={{ background: '#0f172a', color: '#38bdf8', padding: '0.6rem', borderRadius: '6px', fontSize: '0.8rem', overflowX: 'auto' }}>
                                    <code>{ans.answer || '// empty'}</code>
                                  </pre>
                                ) : (
                                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, whiteSpace: 'pre-wrap' }}>
                                    {String(ans.answer || 'No answer')}
                                  </p>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Grading Form */}
                      <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                        <div style={{ width: '100px' }}>
                          <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>
                            Score (/{storageData.totalPoints}):
                          </label>
                          <input
                            type="number"
                            className="input"
                            style={{ height: '36px', padding: '0.3rem 0.5rem' }}
                            value={gradesInput[studentId] !== undefined ? gradesInput[studentId] : ''}
                            onChange={(e) => setGradesInput({ ...gradesInput, [studentId]: e.target.value })}
                          />
                        </div>
                        <div style={{ flex: 1, minWidth: '220px' }}>
                          <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>
                            Instructor Feedback:
                          </label>
                          <input
                            className="input"
                            style={{ height: '36px', padding: '0.3rem 0.5rem' }}
                            placeholder="Write grading feedback for candidate..."
                            value={feedbackInput[studentId] || ''}
                            onChange={(e) => setFeedbackInput({ ...feedbackInput, [studentId]: e.target.value })}
                          />
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ height: '36px' }}
                          disabled={gradingSubmitting[studentId]}
                          onClick={() => handleGradeSubmission(studentId)}
                        >
                          {gradingSubmitting[studentId] ? 'Saving...' : '💾 Save Grade'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active Exams Grid */}
      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading active examinations...</p>
      ) : exams.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>No active exams found.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {exams.map((exam) => {
            const isCreator = (exam.supervisor?._id || exam.supervisor)?.toString() === user?._id?.toString();
            const isInvigilator = (exam.invigilators || []).some(
              (inv) => (inv?._id || inv)?.toString() === user?._id?.toString()
            );
            const canManage = isCreator || isInvigilator || user?.role === 'admin';

            return (
              <div key={exam._id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>{exam.title}</h3>
                    {exam.isLaunched && (
                      <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>
                        🔴 LIVE
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    {exam.description || 'Proctored online examination with real-time browser integrity.'}
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
                    <span className="badge badge-primary">⏱️ {exam.durationMinutes} mins</span>
                    <span className="badge badge-gold">📋 {(exam.questions || []).length} Questions</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ width: '100%' }}
                    onClick={() => navigate(`/exams/${exam._id}/room`)}
                  >
                    Enter Proctored Exam Room
                  </button>

                  {canManage && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ width: '100%' }}
                      onClick={() => handleOpenStorage(exam)}
                    >
                      📦 Submissions & Grading Storage
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
