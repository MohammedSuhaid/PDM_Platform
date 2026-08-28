import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import socket from '../services/socket';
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
  const [cameraStream, setCameraStream] = useState(null);

  // Live Multi-User Room State
  const [participants, setParticipants] = useState([]);
  const [joinNotifications, setJoinNotifications] = useState([]);
  const [showChat, setShowChat] = useState(true);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [activeTab, setActiveTab] = useState('exam'); // 'exam' | 'participants'

  // Debounce/cooldown ref for tab blur infractions
  const lastInfractionTimeRef = useRef(0);
  const cameraVideoRef = useRef(null);
  const peerConnectionsRef = useRef({});
  const chatBottomRef = useRef(null);

  const cleanExamId = (id || '').toString().replace(/^exam_/, '');

  useEffect(() => {
    fetchExam();
    initProctorWebcam();
  }, [id]);

  useEffect(() => {
    if (!user?._id || !cleanExamId) return;

    const isSupervisor = exam && (exam.supervisor?._id || exam.supervisor)?.toString() === user._id.toString();
    const isInvigilator = exam && (exam.invigilators || []).some(
      (inv) => (inv?._id || inv)?.toString() === user._id.toString()
    );
    const role = isSupervisor ? 'supervisor' : isInvigilator ? 'invigilator' : 'examinee';

    // Join live proctoring socket room
    socket.emit('exam:join', {
      examId: cleanExamId,
      role,
      userId: user._id,
      examineeName: user.name,
      userName: user.name,
      avatar: user.avatar
    });

    // In-room live notification when a participant joins
    const onUserJoined = (data) => {
      const banner = {
        id: Date.now() + Math.random(),
        text: `👋 ${data.userName} entered the exam room as ${data.role}`,
        time: data.timestamp
      };
      setJoinNotifications((prev) => [banner, ...prev.slice(0, 3)]);
      setTimeout(() => {
        setJoinNotifications((prev) => prev.filter((b) => b.id !== banner.id));
      }, 5000);
    };

    // Participants list update
    const onParticipantsUpdate = (list) => {
      setParticipants(list || []);
    };

    // Live side-by-side exam chat
    const onExamMessage = (msg) => {
      setChatMessages((prev) => [...prev, msg]);
      setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    };

    // Proctor warning listener
    const onWarning = (data) => {
      alert(`⚠️ Proctor Warning:\n${data.message || 'Please maintain focus on the exam window.'}`);
    };

    // Proctor suspension / expulsion listener
    const onSuspend = () => {
      alert('⛔ Your examination has been suspended by the proctor due to excessive infractions.');
      navigate('/exams');
    };

    const onExpelled = (data) => {
      if (data.targetUserId?.toString() === user._id.toString()) {
        alert(`⛔ EXPULSION NOTICE:\nYou have been expelled from this exam room by the proctor.\nReason: ${data.reason || 'Rule violation'}`);
        navigate('/exams');
      } else {
        showToast?.({
          type: 'warning',
          title: 'Candidate Expelled',
          message: `${data.targetUserName || 'A candidate'} was expelled from the exam room.`
        });
      }
    };

    // Signaling listener for invigilator camera feed WebRTC connection
    const onProctorSignal = async ({ signalData, socketId }) => {
      try {
        let pc = peerConnectionsRef.current[socketId];
        if (!pc && cameraStream) {
          pc = createProctorPeerConnection(socketId, cameraStream);
        }
        if (pc) {
          if (signalData.type === 'offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(signalData));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit('exam:proctor_signal', {
              targetSocketId: socketId,
              signalData: answer,
              userId: user?._id,
              name: user?.name
            });
          } else if (signalData.type === 'answer') {
            await pc.setRemoteDescription(new RTCSessionDescription(signalData));
          } else if (signalData.type === 'candidate' && signalData.candidate) {
            await pc.addIceCandidate(new RTCIceCandidate(signalData.candidate));
          }
        }
      } catch (err) {
        console.error('Error handling proctor WebRTC signal:', err);
      }
    };

    socket.on('exam:user_joined', onUserJoined);
    socket.on('exam:participants_update', onParticipantsUpdate);
    socket.on('exam:message', onExamMessage);
    socket.on('proctor:warning', onWarning);
    socket.on('exam:suspend', onSuspend);
    socket.on('exam:expelled', onExpelled);
    socket.on('exam:proctor_signal', onProctorSignal);

    return () => {
      socket.off('exam:user_joined', onUserJoined);
      socket.off('exam:participants_update', onParticipantsUpdate);
      socket.off('exam:message', onExamMessage);
      socket.off('proctor:warning', onWarning);
      socket.off('exam:suspend', onSuspend);
      socket.off('exam:expelled', onExpelled);
      socket.off('exam:proctor_signal', onProctorSignal);
    };
  }, [cleanExamId, user?._id, exam]);

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
      }
      Object.values(peerConnectionsRef.current).forEach((p) => p.close());
    };
  }, [cameraStream]);

  const createProctorPeerConnection = (targetSocketId, stream) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    if (stream) {
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('exam:proctor_signal', {
          targetSocketId,
          signalData: { type: 'candidate', candidate: event.candidate },
          userId: user?._id,
          name: user?.name
        });
      }
    };

    peerConnectionsRef.current[targetSocketId] = pc;
    return pc;
  };

  const initProctorWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, frameRate: 15 },
        audio: false
      });
      setCameraStream(stream);
      if (cameraVideoRef.current) {
        cameraVideoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn('Webcam not accessible or permission denied for proctor stream:', err);
    }
  };

  const fetchExam = async () => {
    try {
      const res = await api.get(`/exams/${cleanExamId}`);
      setExam(res.data);
      setTimeLeft((res.data.durationMinutes || 45) * 60);

      // Check if user already submitted
      const mySubmission = (res.data.examinees || []).find(
        (e) => (e.user?._id || e.user)?.toString() === user?._id?.toString()
      );
      if (mySubmission && (mySubmission.status === 'submitted' || mySubmission.status === 'graded')) {
        setSubmitted(true);
        setScoreResult({ score: mySubmission.grade || mySubmission.score, status: mySubmission.status });
      }
    } catch (err) {
      console.error('Error fetching exam:', err);
      showToast?.({ type: 'error', title: 'Load Failed', message: 'Could not load exam room' });
    }
  };

  // Anti-Cheating: Tab Focus Detection
  useEffect(() => {
    if (submitted) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerTabBlurInfraction('Tab switched / backgrounded');
      }
    };

    const handleWindowBlur = () => {
      triggerTabBlurInfraction('Window focus lost / application switch');
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [cleanExamId, submitted]);

  const triggerTabBlurInfraction = async (reason) => {
    const now = Date.now();
    if (now - lastInfractionTimeRef.current < 2500) return;
    lastInfractionTimeRef.current = now;

    try {
      socket.emit('tab-blur', {
        examId: cleanExamId,
        userId: user?._id,
        examineeName: user?.name || 'Candidate',
        details: reason
      });

      const res = await api.post(`/exams/${cleanExamId}/infraction`, {
        type: 'tab_switch',
        details: reason
      });

      setInfractionCount(res.data.infractionCount || 0);

      if (res.data.infractionCount >= 3) {
        showToast?.({
          type: 'error',
          title: 'Exam Flagged!',
          message: '🚨 Maximum infractions reached! Your exam script has been marked as flagged.'
        });
      } else {
        showToast?.({
          type: 'warning',
          title: 'Integrity Infraction Logged',
          message: `⚠️ Infraction ${res.data.infractionCount}/3: Please do not leave the exam window.`
        });
      }
    } catch (err) {
      console.error('Error reporting infraction:', err);
    }
  };

  // Timer countdown
  useEffect(() => {
    if (timeLeft <= 0 || submitted) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft, submitted]);

  const handleSelectAnswer = (qIndex, val) => {
    setAnswers((prev) => ({ ...prev, [qIndex]: val }));
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !user) return;

    const isSupervisor = exam && (exam.supervisor?._id || exam.supervisor)?.toString() === user._id.toString();
    const isInvigilator = exam && (exam.invigilators || []).some(
      (inv) => (inv?._id || inv)?.toString() === user._id.toString()
    );
    const role = isSupervisor ? 'supervisor' : isInvigilator ? 'invigilator' : 'examinee';

    const newMsg = {
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      examId: cleanExamId,
      sender: user.name || 'User',
      senderId: user._id,
      role,
      text: chatInput.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages((prev) => [...prev, newMsg]);
    socket.emit('exam:message', newMsg);
    setChatInput('');
    setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  const handleWarnParticipant = (targetUserId, targetUserName) => {
    const message = prompt(`Issue warning to ${targetUserName}:`, 'Focus on your exam screen. Any further distractions will be penalized.');
    if (message) {
      socket.emit('exam:warn_user', { examId: cleanExamId, targetUserId, message });
      showToast?.({ type: 'warning', title: 'Warning Dispatched', message: `Warning sent to ${targetUserName}` });
    }
  };

  const handleExpelParticipant = (targetUserId, targetUserName) => {
    if (window.confirm(`Are you sure you want to EXPEL ${targetUserName} from this exam?`)) {
      socket.emit('exam:expel_user', {
        examId: cleanExamId,
        targetUserId,
        targetUserName,
        reason: 'Violation of invigilated exam policies'
      });
      showToast?.({ type: 'error', title: 'Candidate Expelled', message: `${targetUserName} has been expelled.` });
    }
  };

  const handlePromoteInvigilator = async (targetUserId, targetUserName) => {
    try {
      await api.post(`/exams/${cleanExamId}/invigilators`, { targetUserId });
      socket.emit('exam:assign_invigilator', { examId: cleanExamId, targetUserId, targetUserName });
      showToast?.({ type: 'success', title: 'Role Promoted', message: `${targetUserName} assigned as Invigilator.` });
    } catch (err) {
      showToast?.({ type: 'error', title: 'Error', message: 'Could not assign invigilator' });
    }
  };

  const handleSubmit = async () => {
    try {
      const res = await api.post(`/exams/${cleanExamId}/submit`, { answers });
      setSubmitted(true);
      setScoreResult(res.data);
      fireConfetti();
      showToast?.({
        type: 'success',
        title: 'Exam Submitted',
        message: 'Exam completed! The instructor will review and grade your answers.'
      });
    } catch (err) {
      console.error('Error submitting exam:', err);
      showToast?.({ type: 'error', title: 'Submission Failed', message: 'Could not submit answers' });
    }
  };

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (!exam) return <div className="container" style={{ padding: '3rem', textAlign: 'center' }}>Loading proctored exam room...</div>;

  const isSupervisor = (exam.supervisor?._id || exam.supervisor)?.toString() === user?._id?.toString();
  const isInvigilator = (exam.invigilators || []).some(
    (inv) => (inv?._id || inv)?.toString() === user?._id?.toString()
  );
  const isStaff = isSupervisor || isInvigilator || user?.role === 'admin';

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      {/* Live In-Room Join Notifications Banners */}
      <div style={{ position: 'fixed', top: '75px', right: '20px', zIndex: 999, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        {joinNotifications.map((b) => (
          <div
            key={b.id}
            style={{
              background: 'rgba(15, 23, 42, 0.95)',
              color: '#38bdf8',
              border: '1px solid #38bdf8',
              padding: '0.6rem 1rem',
              borderRadius: '8px',
              boxShadow: '0 8px 20px rgba(0,0,0,0.4)',
              fontSize: '0.85rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <span>{b.text}</span>
            <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{b.time}</span>
          </div>
        ))}
      </div>

      {/* Header Info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>{exam.title}</h2>
            {isStaff && (
              <span className="badge badge-primary" style={{ fontSize: '0.75rem' }}>
                🛡️ {isSupervisor ? 'Exam Creator' : 'Invigilator'}
              </span>
            )}
          </div>
          <p style={{ color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>{exam.description}</p>
        </div>

        <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
          <div className="card" style={{ padding: '0.5rem 1rem', fontWeight: 800, fontSize: '1.1rem', color: timeLeft < 300 ? '#ef4444' : 'var(--primary)' }}>
            ⏱️ {formatTimer(timeLeft)}
          </div>
          <div className={`card ${infractionCount >= 3 ? 'badge-danger' : 'badge-subtle'}`} style={{ padding: '0.5rem 1rem', fontWeight: 700 }}>
            Infractions: {infractionCount}/3
          </div>
        </div>
      </div>

      {/* Main Grid: Exam Script + Side-by-Side Live Chat & Participants */}
      <div style={{ display: 'grid', gridTemplateColumns: showChat ? '1fr 340px' : '1fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left Column: Exam Questions or Finished State */}
        <div>
          {submitted ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-green)', marginBottom: '0.5rem' }}>
                🎉 Exam Submitted Successfully!
              </h3>
              <p style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
                Your Score: <strong>{scoreResult?.score || 0} pts</strong> (Status: {scoreResult?.status})
              </p>
              <button type="button" className="btn btn-primary" onClick={() => navigate('/exams')}>
                Return to Exams
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {(exam.questions || []).map((q, idx) => (
                <div key={idx} className="card" style={{ border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                      Question {idx + 1}: {q.questionText}
                    </h4>
                    <span className="badge badge-primary" style={{ fontSize: '0.75rem' }}>
                      {q.points || 10} pts
                    </span>
                  </div>

                  {/* MCQ Type */}
                  {q.type === 'mcq' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {(q.options || []).map((opt) => {
                        const isSelected = answers[idx] === opt;
                        return (
                          <label
                            key={opt}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.65rem',
                              padding: '0.75rem 1rem',
                              borderRadius: '8px',
                              border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border)',
                              background: isSelected ? 'rgba(99, 102, 241, 0.12)' : 'var(--bg-subtle)',
                              color: 'var(--text-main)',
                              cursor: 'pointer',
                              fontWeight: isSelected ? 600 : 400
                            }}
                          >
                            <input
                              type="radio"
                              name={`q_${idx}`}
                              value={opt}
                              checked={isSelected}
                              onChange={() => handleSelectAnswer(idx, opt)}
                              style={{ cursor: 'pointer' }}
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {/* Live Coding Type */}
                  {q.type === 'code' && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                        <span>Language: {q.language || 'javascript'}</span>
                        <span>Write your clean solution below:</span>
                      </div>
                      <textarea
                        className="textarea"
                        rows="8"
                        style={{ fontFamily: 'monospace', fontSize: '0.9rem', background: '#0b1120', color: '#38bdf8' }}
                        value={answers[idx] !== undefined ? answers[idx] : q.starterCode || ''}
                        onChange={(e) => handleSelectAnswer(idx, e.target.value)}
                        placeholder="Write code..."
                      />
                    </div>
                  )}

                  {/* Essay / Writing Type */}
                  {q.type === 'writing' && (
                    <div>
                      {q.prompt && (
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                          💡 {q.prompt}
                        </p>
                      )}
                      <textarea
                        className="textarea"
                        rows="6"
                        value={answers[idx] || ''}
                        onChange={(e) => handleSelectAnswer(idx, e.target.value)}
                        placeholder="Write detailed written explanation..."
                      />
                      <div style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                        Word Count: {(answers[idx] || '').trim().split(/\s+/).filter(Boolean).length}
                      </div>
                    </div>
                  )}

                  {/* Form Type */}
                  {q.type === 'form' && (
                    <div>
                      <input
                        className="input"
                        value={answers[idx] || ''}
                        onChange={(e) => handleSelectAnswer(idx, e.target.value)}
                        placeholder="Enter response..."
                      />
                    </div>
                  )}
                </div>
              ))}

              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.9rem', fontSize: '1rem', fontWeight: 700 }}
                onClick={handleSubmit}
              >
                Submit Answers & Finish Exam
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Side-by-Side Live Exam Chat & Participants */}
        {showChat && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', position: 'sticky', top: '80px' }}>
            {/* Tab Controls: Chat vs Participants */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
              <button
                type="button"
                className={`btn btn-sm ${activeTab === 'exam' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ flex: 1, borderRadius: '8px 8px 0 0' }}
                onClick={() => setActiveTab('exam')}
              >
                💬 Live Chat
              </button>
              <button
                type="button"
                className={`btn btn-sm ${activeTab === 'participants' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ flex: 1, borderRadius: '8px 8px 0 0' }}
                onClick={() => setActiveTab('participants')}
              >
                👥 Users ({participants.length})
              </button>
            </div>

            {activeTab === 'exam' ? (
              <div className="card" style={{ padding: '0.8rem', display: 'flex', flexDirection: 'column', height: '480px', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)', color: 'var(--text-main)' }}>
                  📢 Exam Room Live Chat
                </div>

                {/* Messages Feed */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem 0', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {chatMessages.length === 0 ? (
                    <div style={{ textAlign: 'center', margin: 'auto', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      Official exam chat is active. Ask invigilators or post questions here.
                    </div>
                  ) : (
                    chatMessages.map((msg) => {
                      const isMe = msg.senderId?.toString() === user?._id?.toString();
                      const isMsgStaff = msg.role === 'supervisor' || msg.role === 'invigilator';
                      return (
                        <div
                          key={msg.id}
                          style={{
                            alignSelf: isMe ? 'flex-end' : 'flex-start',
                            maxWidth: '90%',
                            background: isMe ? 'var(--primary)' : 'var(--bg-subtle)',
                            color: isMe ? '#fff' : 'var(--text-main)',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '8px',
                            border: `1px solid ${isMsgStaff ? '#f59e0b' : 'var(--border)'}`
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.75rem' }}>{msg.sender}</span>
                            {isMsgStaff && (
                              <span style={{ fontSize: '0.65rem', background: '#f59e0b', color: '#000', padding: '1px 4px', borderRadius: '4px', fontWeight: 800 }}>
                                {msg.role.toUpperCase()}
                              </span>
                            )}
                            <span style={{ fontSize: '0.65rem', opacity: 0.7 }}>{msg.timestamp}</span>
                          </div>
                          <p style={{ margin: 0, fontSize: '0.85rem', wordBreak: 'break-word' }}>{msg.text}</p>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatBottomRef} />
                </div>

                {/* Input */}
                <form onSubmit={handleSendChat} style={{ display: 'flex', gap: '0.4rem', borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
                  <input
                    className="input"
                    placeholder="Type message..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    style={{ height: '34px', fontSize: '0.85rem' }}
                  />
                  <button type="submit" className="btn btn-primary btn-xs" style={{ height: '34px' }}>
                    Send
                  </button>
                </form>
              </div>
            ) : (
              /* Participants List */
              <div className="card" style={{ padding: '0.8rem', display: 'flex', flexDirection: 'column', height: '480px', overflowY: 'auto', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)', color: 'var(--text-main)', marginBottom: '0.6rem' }}>
                  Active Participants ({participants.length})
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {participants.map((p) => {
                    const isSelf = p.userId?.toString() === user?._id?.toString();
                    const pIsStaff = p.role === 'supervisor' || p.role === 'invigilator';

                    return (
                      <div
                        key={p.userId}
                        style={{
                          background: 'var(--bg-subtle)',
                          borderRadius: '8px',
                          padding: '0.6rem',
                          border: '1px solid var(--border)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.4rem'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-main)' }}>
                              {p.name} {isSelf && '(You)'}
                            </span>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Joined: {p.joinedAt}</div>
                          </div>
                          <span className={`badge ${pIsStaff ? 'badge-gold' : 'badge-subtle'}`} style={{ fontSize: '0.65rem' }}>
                            {p.role}
                          </span>
                        </div>

                        {/* Proctor Controls */}
                        {isStaff && !pIsStaff && !isSelf && (
                          <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.2rem' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              onClick={() => handleWarnParticipant(p.userId, p.name)}
                              title="Issue live warning alert to student"
                            >
                              ⚠️ Warn
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              style={{ color: '#ef4444' }}
                              onClick={() => handleExpelParticipant(p.userId, p.name)}
                              title="Expel student from exam room"
                            >
                              🚫 Expel
                            </button>
                            {isSupervisor && (
                              <button
                                type="button"
                                className="btn btn-outline btn-xs"
                                onClick={() => handlePromoteInvigilator(p.userId, p.name)}
                                title="Promote to invigilator"
                              >
                                🛡️ Role
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Proctor Webcam Preview */}
      {!submitted && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            width: '180px',
            aspectRatio: '4/3',
            borderRadius: '12px',
            overflow: 'hidden',
            background: '#0f172a',
            border: '2px solid #10b981',
            boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
            zIndex: 200,
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <video
            ref={cameraVideoRef}
            autoPlay
            playsInline
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '4px',
              left: '4px',
              right: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(0,0,0,0.75)',
              padding: '2px 4px',
              borderRadius: '4px',
              fontSize: '0.65rem',
              color: '#10b981',
              fontWeight: 800,
              letterSpacing: '0.5px'
            }}
          >
            ● PROCTOR CAM ACTIVE
          </div>
        </div>
      )}
    </div>
  );
}
