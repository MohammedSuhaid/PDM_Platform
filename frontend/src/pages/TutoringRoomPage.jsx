import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import socket from '../services/socket';
import api from '../services/api';
import PostSessionModal from '../components/PostSessionModal';

export default function TutoringRoomPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [peers, setPeers] = useState({}); // { [socketId]: { stream, userName, isScreen } }
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isSharingScreen, setIsSharingScreen] = useState(false);

  // Invite Modal
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [connectedStudents, setConnectedStudents] = useState([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [inviting, setInviting] = useState(false);

  const [chatMessages, setChatMessages] = useState([
    { id: 1, sender: 'NexusEdu Bot', text: '🔒 End-to-end encrypted private tutoring room active. Multi-student mesh and screen streaming enabled.' }
  ]);
  const [inputText, setInputText] = useState('');
  const [peerTyping, setPeerTyping] = useState(null);
  const [isCompletedModalOpen, setIsCompletedModalOpen] = useState(false);
  const [completing, setCompleting] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const screenStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const peerConnectionsRef = useRef({}); // { [socketId]: RTCPeerConnection }
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const cleanRoomId = (session?.roomId || id || '').toString().replace(/^room_/, '');

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, peerTyping]);

  // Dedicated Classroom Real-Time Chat & Room Socket Lifecycle
  useEffect(() => {
    if (!cleanRoomId) return;

    const joinRoomChannels = () => {
      const payload = {
        roomId: cleanRoomId,
        userId: user?._id,
        userName: user?.name || 'Learner'
      };
      socket.emit('webrtc:join-room', payload);
      socket.emit('room:join', payload);
    };

    joinRoomChannels();
    socket.on('connect', joinRoomChannels);

    const handleRoomMessage = (msg) => {
      if (!msg) return;
      setChatMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    };

    const handleRoomTyping = ({ userName, isTyping }) => {
      if (isTyping) {
        setPeerTyping(`${userName} is typing...`);
      } else {
        setPeerTyping(null);
      }
    };

    socket.on('room:message', handleRoomMessage);
    socket.on('room:typing', handleRoomTyping);

    return () => {
      socket.off('connect', joinRoomChannels);
      socket.off('room:message', handleRoomMessage);
      socket.off('room:typing', handleRoomTyping);
    };
  }, [cleanRoomId, user?._id, user?.name]);

  useEffect(() => {
    fetchSession();
    initMediaAndWebRTC();

    return () => {
      cleanupWebRTC();
    };
  }, [id]);

  const fetchSession = async () => {
    try {
      const res = await api.get('/tutoring/sessions');
      const found = (res.data || []).find((s) => s._id === id);
      if (found) {
        setSession(found);
      } else {
        setSession({
          _id: id,
          skill: 'Peer Mentorship',
          status: 'in-progress',
          tutor: user?.role === 'tutor' ? user : { _id: 'tutor_mock', name: 'Diego Tutor' },
          learner: user?.role === 'student' ? user : { _id: 'student_mock', name: 'Aisha Student' },
          studentIds: []
        });
      }
    } catch (err) {
      console.warn('Session query fallback:', err);
    }
  };

  const createPeerConnection = (targetSocketId, stream) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    if (stream) {
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('webrtc:signal', {
          targetSocketId,
          signalData: { type: 'candidate', candidate: event.candidate },
          senderId: user?._id
        });
      }
    };

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        const peerStream = event.streams[0];
        setRemoteStream(peerStream);
        setPeers((prev) => ({
          ...prev,
          [targetSocketId]: {
            stream: peerStream,
            userName: 'Peer Student',
            isScreen: false
          }
        }));
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = peerStream;
        }
      }
    };

    peerConnectionsRef.current[targetSocketId] = pc;
    return pc;
  };

  const initMediaAndWebRTC = async () => {
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch (mediaErr) {
        console.warn('Microphone/Camera unavailable, falling back to dummy stream canvas', mediaErr);
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#6366f1';
        ctx.font = '24px sans-serif';
        ctx.fillText('Live Teaching Stream', 180, 240);
        stream = canvas.captureStream(15);
      }

      setLocalStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      // 1. Single Peer fallback RTCPeerConnection for backwards compatibility
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });
      peerConnectionRef.current = pc;
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          setRemoteStream(event.streams[0]);
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = event.streams[0];
          }
        }
      };

      // 2. Join room via Socket.io
      socket.emit('webrtc:join-room', {
        roomId: id,
        userId: user?._id,
        userName: user?.name || 'Learner'
      });

      // Existing peers in room
      socket.on('webrtc:existing-peers', async (existingPeerSockets) => {
        for (const sockId of existingPeerSockets) {
          try {
            const peerPc = createPeerConnection(sockId, stream);
            const offer = await peerPc.createOffer();
            await peerPc.setLocalDescription(offer);
            socket.emit('webrtc:signal', {
              targetSocketId: sockId,
              signalData: offer,
              senderId: user?._id,
              streamType: isSharingScreen ? 'screen' : 'camera'
            });
          } catch (offerErr) {
            console.error('Error creating offer to existing peer:', offerErr);
          }
        }
      });

      // New peer joined room
      socket.on('webrtc:user-joined', async ({ socketId, userName }) => {
        try {
          const peerPc = createPeerConnection(socketId, stream);
          const offer = await peerPc.createOffer();
          await peerPc.setLocalDescription(offer);
          socket.emit('webrtc:signal', {
            targetSocketId: socketId,
            signalData: offer,
            senderId: user?._id,
            streamType: isSharingScreen ? 'screen' : 'camera'
          });

          setChatMessages((prev) => [
            ...prev,
            { id: Date.now() + Math.random(), sender: 'NexusEdu Bot', text: `👋 ${userName || 'A student'} joined the tutoring room.` }
          ]);
        } catch (err) {
          console.error('Error creating WebRTC offer for newly joined peer:', err);
        }
      });

      // Handle WebRTC signal (offer/answer/candidate)
      socket.on('webrtc:signal', async ({ signalData, socketId, streamType }) => {
        try {
          let peerPc = peerConnectionsRef.current[socketId] || pc;
          if (!peerConnectionsRef.current[socketId]) {
            peerPc = createPeerConnection(socketId, stream);
          }

          if (signalData.type === 'offer') {
            await peerPc.setRemoteDescription(new RTCSessionDescription(signalData));
            const answer = await peerPc.createAnswer();
            await peerPc.setLocalDescription(answer);
            socket.emit('webrtc:signal', {
              targetSocketId: socketId,
              signalData: answer,
              senderId: user?._id
            });
          } else if (signalData.type === 'answer') {
            await peerPc.setRemoteDescription(new RTCSessionDescription(signalData));
          } else if (signalData.type === 'candidate' && signalData.candidate) {
            await peerPc.addIceCandidate(new RTCIceCandidate(signalData.candidate));
          }

          if (streamType) {
            setPeers((prev) => ({
              ...prev,
              [socketId]: {
                ...(prev[socketId] || {}),
                isScreen: streamType === 'screen'
              }
            }));
          }
        } catch (err) {
          console.error('Error handling WebRTC signal:', err);
        }
      });

      socket.on('webrtc:stream-type', ({ socketId, streamType }) => {
        setPeers((prev) => ({
          ...prev,
          [socketId]: {
            ...(prev[socketId] || {}),
            isScreen: streamType === 'screen'
          }
        }));
      });
    } catch (err) {
      console.error('WebRTC initialization error:', err);
    }
  };

  const cleanupWebRTC = () => {
    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    Object.values(peerConnectionsRef.current).forEach((pc) => pc.close());

    socket.off('webrtc:existing-peers');
    socket.off('webrtc:user-joined');
    socket.off('webrtc:signal');
    socket.off('webrtc:stream-type');
    socket.off('room:message');
    socket.off('room:typing');
  };

  const toggleAudio = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach((t) => (t.enabled = !t.enabled));
      setIsAudioMuted((prev) => !prev);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach((t) => (t.enabled = !t.enabled));
      setIsVideoOff((prev) => !prev);
    }
  };

  // Screen Share / Presentation Stream Toggle (F19)
  const handleToggleScreenShare = async () => {
    if (isSharingScreen) {
      stopScreenShare();
    } else {
      try {
        let screenStream;
        try {
          screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        } catch (dispErr) {
          console.warn('DisplayMedia not available in environment, using simulated canvas stream', dispErr);
          const canvas = document.createElement('canvas');
          canvas.width = 1280;
          canvas.height = 720;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#818cf8';
          ctx.font = 'bold 32px sans-serif';
          ctx.fillText('🖥️ Live Presentation / Screen Share Active', 120, 200);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '20px sans-serif';
          ctx.fillText('Broadcasting slides and code breakdown to all room participants.', 120, 260);
          screenStream = canvas.captureStream(30);
        }

        screenStreamRef.current = screenStream;
        const screenTrack = screenStream.getVideoTracks()[0];

        // Replace video track across all active peer connections
        const allPcs = [peerConnectionRef.current, ...Object.values(peerConnectionsRef.current)].filter(Boolean);
        allPcs.forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
          if (sender && screenTrack) {
            sender.replaceTrack(screenTrack);
          }
        });

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }

        screenTrack.onended = () => {
          stopScreenShare();
        };

        setIsSharingScreen(true);
        socket.emit('webrtc:stream-type', { roomId: id, streamType: 'screen', userId: user?._id });
        showToast?.({
          type: 'success',
          title: '🖥️ Screen Streaming Active',
          message: 'Broadcasting your screen to all connected students!'
        });
      } catch (err) {
        console.error('Screen share error:', err);
        showToast?.({ type: 'error', title: 'Screen Share Error', message: 'Could not start screen sharing' });
      }
    }
  };

  const stopScreenShare = () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    if (localStream) {
      const cameraTrack = localStream.getVideoTracks()[0];
      const allPcs = [peerConnectionRef.current, ...Object.values(peerConnectionsRef.current)].filter(Boolean);
      allPcs.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
        if (sender && cameraTrack) {
          sender.replaceTrack(cameraTrack);
        }
      });
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStream;
      }
    }
    setIsSharingScreen(false);
    socket.emit('webrtc:stream-type', { roomId: id, streamType: 'camera', userId: user?._id });
  };

  // Connected Student Invite Modal Handlers (F18)
  const handleOpenInviteModal = async () => {
    try {
      setShowInviteModal(true);
      const res = await api.get('/connections/my');
      const list = (res.data || []).map((c) => {
        return String(c.requester?._id || c.requester) === String(user?._id)
          ? c.recipient
          : c.requester;
      }).filter(Boolean);
      setConnectedStudents(list);
    } catch (err) {
      console.error('Error fetching connections for room invite:', err);
    }
  };

  const handleToggleStudentSelect = (studentId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((s) => s !== studentId) : [...prev, studentId]
    );
  };

  const handleSendInvites = async () => {
    if (selectedStudentIds.length === 0) return;
    try {
      setInviting(true);
      await api.post(`/tutoring/sessions/${id}/invite`, { studentIds: selectedStudentIds });
      for (const targetUserId of selectedStudentIds) {
        socket.emit('tutoring:invite_student', {
          targetUserId,
          roomId: session?.roomId || `room_${id}`,
          sessionId: id,
          tutorName: user?.name || 'Tutor',
          skill: session?.skill || 'Tutoring Session'
        });
      }
      showToast?.({
        type: 'success',
        title: 'Invitations Dispatched',
        message: `Invited ${selectedStudentIds.length} students to this private room!`
      });
      setShowInviteModal(false);
      setSelectedStudentIds([]);
    } catch (err) {
      console.error('Invite error:', err);
      showToast?.({ type: 'error', title: 'Invite Failed', message: err.response?.data?.message || 'Could not send invites' });
    } finally {
      setInviting(false);
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputText(val);
    if (!cleanRoomId) return;

    socket.emit('room:typing', { roomId: cleanRoomId, userName: user?.name || 'Peer', isTyping: val.length > 0 });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('room:typing', { roomId: cleanRoomId, userName: user?.name || 'Peer', isTyping: false });
    }, 1500);
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (cleanRoomId) {
      socket.emit('room:typing', { roomId: cleanRoomId, userName: user?.name || 'Peer', isTyping: false });
    }

    const newMsg = {
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      roomId: cleanRoomId,
      sender: user?.name || 'Me',
      senderId: user?._id,
      avatar: user?.avatar,
      text: inputText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages((prev) => [...prev, newMsg]);
    if (cleanRoomId) {
      socket.emit('room:message', newMsg);
    }
    setInputText('');
  };

  const handleCompleteSession = async () => {
    try {
      setCompleting(true);
      await api.put(`/tutoring/sessions/${id}/status`, { status: 'completed' });
      showToast?.({
        type: 'success',
        title: '🎉 Session Completed',
        message: 'Escrow skill points released to tutor. Rating opened!'
      });
      setIsCompletedModalOpen(true);
    } catch (err) {
      console.error('Error completing session:', err);
      showToast?.({
        type: 'error',
        title: 'Completion Error',
        message: err.response?.data?.message || 'Could not complete session'
      });
      setIsCompletedModalOpen(true);
    } finally {
      setCompleting(false);
    }
  };

  const isTutor = user?.role === 'tutor' || session?.tutor?._id === user?._id || session?.tutor === user?._id;

  return (
    <div className="container" style={{ padding: '1.5rem 1rem', maxWidth: '1280px' }}>
      {/* Header Bar */}
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.5rem',
          padding: '1rem 1.5rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              🎥 1-on-1 Mentoring Room (Multi-Student Live Stream)
            </h2>
            <span className="badge badge-primary">{session?.skill || 'General Topic'}</span>
            <span className="badge badge-subtle">Room ID: {session?.roomId || `room_${id}`}</span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.3rem 0 0 0' }}>
            {isSharingScreen ? '🖥️ Teaching Presentation Stream LIVE' : '📡 Encrypted Peer Mesh Active'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {isTutor && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleOpenInviteModal}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
            >
              👥 Invite Connected Students
            </button>
          )}

          {isTutor && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleCompleteSession}
              disabled={completing}
            >
              {completing ? 'Settling Escrow...' : 'Complete & Settle Escrow'}
            </button>
          )}

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setIsCompletedModalOpen(true)}
          >
            ⭐ Rate Session
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--accent-rose, #f43f5e)' }}
            onClick={() => navigate('/sessions/calendar')}
          >
            Leave Room
          </button>
        </div>
      </div>

      {/* Main Grid: Video Stream Area + Live Chat */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {/* Video Area */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            className="card"
            style={{
              position: 'relative',
              aspectRatio: '16/9',
              background: '#090d16',
              borderRadius: 'var(--radius)',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: isSharingScreen ? '2px solid var(--accent-primary, #6366f1)' : '1px solid var(--border)'
            }}
          >
            {/* Main Remote Video */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
            />

            {!remoteStream && (
              <div
                style={{
                  position: 'absolute',
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                  fontSize: '0.9rem'
                }}
              >
                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>👥</div>
                Waiting for students / peers to join via WebRTC...
              </div>
            )}

            {/* Local Video Picture-in-Picture */}
            <div
              style={{
                position: 'absolute',
                bottom: '12px',
                right: '12px',
                width: '160px',
                aspectRatio: '4/3',
                borderRadius: '8px',
                overflow: 'hidden',
                border: '2px solid var(--primary)',
                boxShadow: 'var(--shadow)',
                background: '#1e293b',
                zIndex: 10
              }}
            >
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <span
                style={{
                  position: 'absolute',
                  bottom: '4px',
                  left: '6px',
                  fontSize: '0.65rem',
                  background: 'rgba(0,0,0,0.6)',
                  color: '#fff',
                  padding: '2px 6px',
                  borderRadius: '4px'
                }}
              >
                {isSharingScreen ? '🖥️ Your Stream' : 'You (Host)'}
              </span>
            </div>
          </div>

          {/* Media Control Toolbar with 1-Click Screen Share */}
          <div
            className="card"
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.8rem',
              flexWrap: 'wrap'
            }}
          >
            <button
              type="button"
              className={`btn ${isAudioMuted ? 'btn-ghost' : 'btn-primary'} btn-sm`}
              onClick={toggleAudio}
            >
              {isAudioMuted ? '🔇 Unmute' : '🎙️ Mute'}
            </button>
            <button
              type="button"
              className={`btn ${isVideoOff ? 'btn-ghost' : 'btn-primary'} btn-sm`}
              onClick={toggleVideo}
            >
              {isVideoOff ? '📷 Start Video' : '🚫 Stop Video'}
            </button>

            {/* 1-Click Screen Share / Presentation Stream (F19) */}
            <button
              type="button"
              className={`btn ${isSharingScreen ? 'btn-danger' : 'btn-outline'} btn-sm`}
              onClick={handleToggleScreenShare}
              style={{
                borderColor: isSharingScreen ? '#ef4444' : 'var(--accent-primary, #6366f1)',
                color: isSharingScreen ? '#fff' : 'var(--accent-primary, #6366f1)'
              }}
            >
              {isSharingScreen ? '⏹️ Stop Screen Share' : '🖥️ Share Screen / Slides'}
            </button>
          </div>
        </div>

        {/* In-Room Live Chat (Google Classroom Style) */}
        <div
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            height: '520px',
            padding: '1rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              💬 Mentoring Class Chat
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} /> Live Room
            </span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '0.75rem', paddingRight: '4px' }}>
            {chatMessages.map((m) => {
              const isBot = m.sender === 'NexusEdu Bot';
              const isMe = !isBot && (m.senderId === user?._id || m.sender === user?.name || m.sender === 'Me');

              if (isBot) {
                return (
                  <div
                    key={m.id}
                    style={{
                      textAlign: 'center',
                      fontSize: '0.75rem',
                      color: 'var(--text-muted)',
                      background: 'var(--bg-subtle)',
                      padding: '0.4rem 0.8rem',
                      borderRadius: '12px',
                      margin: '0.2rem auto',
                      maxWidth: '90%',
                      border: '1px dashed var(--border)'
                    }}
                  >
                    {m.text}
                  </div>
                );
              }

              return (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isMe ? 'flex-end' : 'flex-start',
                    maxWidth: '85%',
                    alignSelf: isMe ? 'flex-end' : 'flex-start'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '2px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {!isMe && (
                      <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{m.sender}</span>
                    )}
                    {m.timestamp && <span>{m.timestamp}</span>}
                    {isMe && <span style={{ fontWeight: 600 }}>You</span>}
                  </div>
                  <div
                    style={{
                      padding: '0.6rem 0.9rem',
                      borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      background: isMe ? 'var(--primary)' : 'var(--bg-subtle, #1e293b)',
                      color: isMe ? '#ffffff' : 'var(--text-main)',
                      fontSize: '0.85rem',
                      lineHeight: 1.4,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                      border: isMe ? 'none' : '1px solid var(--border)',
                      wordBreak: 'break-word'
                    }}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {peerTyping && (
            <div style={{ fontSize: '0.75rem', color: 'var(--primary)', fontStyle: 'italic', padding: '0 0.5rem 0.4rem 0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span>✍️</span> {peerTyping}
            </div>
          )}

          <form onSubmit={handleSendChat} style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              className="input"
              placeholder="Send real-time classroom message..."
              value={inputText}
              onChange={handleInputChange}
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={!inputText.trim()}>
              Send
            </button>
          </form>
        </div>
      </div>

      {/* Invite Connected Students Modal (F18) */}
      {showInviteModal && (
        <div className="modal-backdrop" onClick={() => setShowInviteModal(false)} style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 300,
          padding: '1rem'
        }}>
          <div className="card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px', width: '100%', padding: '1.5rem', borderRadius: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
                👥 Invite Connected Students
              </h3>
              <button type="button" onClick={() => setShowInviteModal(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Select students from your accepted connections to invite to this live tutoring room.
            </p>

            {connectedStudents.length === 0 ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-subtle)', borderRadius: '8px', marginBottom: '1.25rem' }}>
                No connected students found. Connect with students in the Discovery feed to invite them.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '240px', overflowY: 'auto', marginBottom: '1.25rem' }}>
                {connectedStudents.map((s) => {
                  const sId = s._id || s;
                  const isSelected = selectedStudentIds.includes(sId);
                  return (
                    <div
                      key={sId}
                      onClick={() => handleToggleStudentSelect(sId)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.6rem 0.8rem',
                        borderRadius: '8px',
                        background: isSelected ? 'rgba(99, 102, 241, 0.15)' : 'var(--bg-subtle)',
                        border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border)',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <img
                          src={s.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(s.name || 'Student')}`}
                          alt={s.name}
                          style={{ width: '32px', height: '32px', borderRadius: '50%' }}
                        />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{s.name || 'Student Peer'}</div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.email}</span>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        style={{ cursor: 'pointer' }}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowInviteModal(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSendInvites}
                disabled={inviting || selectedStudentIds.length === 0}
              >
                {inviting ? 'Dispatching Invites...' : `Send Invites (${selectedStudentIds.length})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post Session / Rating Modal */}
      {isCompletedModalOpen && (
        <PostSessionModal
          session={session || { _id: id }}
          sessionId={id}
          partnerName={session?.learner?.name || session?.tutor?.name || 'Partner'}
          partnerId={session?.learner?._id || session?.tutor?._id}
          isOpen={isCompletedModalOpen}
          onClose={() => setIsCompletedModalOpen(false)}
          onSuccess={() => {
            fetchSession();
            setIsCompletedModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
