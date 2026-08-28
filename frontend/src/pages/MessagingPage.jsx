import { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import socket from '../services/socket';

export default function MessagingPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const recipientParam = searchParams.get('recipient');

  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  // Connected peers & search
  const [connectedPeers, setConnectedPeers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [modalSearch, setModalSearch] = useState('');

  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchConversations();
    fetchConnectedPeers();
  }, []);

  useEffect(() => {
    if (recipientParam && connectedPeers.length > 0) {
      startConversationWithPeer(recipientParam);
    }
  }, [recipientParam, connectedPeers]);

  useEffect(() => {
    if (activeConv) {
      fetchMessages(activeConv._id);
      socket.emit('conversation:join', activeConv._id);

      const handleIncomingMessage = (incomingMsg) => {
        if (!incomingMsg) return;
        const convId = incomingMsg.conversationId || incomingMsg.conversation;
        if (convId === activeConv._id) {
          setMessages((prev) => {
            if (prev.some((m) => m._id === incomingMsg._id)) return prev;
            return [...prev, incomingMsg];
          });
        }
      };

      socket.on('message:received', handleIncomingMessage);
      return () => {
        socket.off('message:received', handleIncomingMessage);
      };
    }
  }, [activeConv]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const res = await api.get('/messages/conversations/my');
      setConversations(res.data || []);
      if (res.data?.length > 0 && !activeConv) {
        setActiveConv(res.data[0]);
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchConnectedPeers = async () => {
    try {
      const res = await api.get('/connections/my');
      const accepted = res.data?.accepted || [];
      const peers = accepted.map((c) => {
        const reqId = c.requester?._id?.toString() || c.requester?.toString();
        const myId = user?._id?.toString();
        const peerObj = reqId === myId ? c.recipient : c.requester;
        return peerObj;
      }).filter(Boolean);

      // Unique by _id
      const uniquePeersMap = new Map();
      peers.forEach((p) => {
        if (p?._id && p._id.toString() !== user?._id?.toString()) {
          uniquePeersMap.set(p._id.toString(), p);
        }
      });
      setConnectedPeers(Array.from(uniquePeersMap.values()));
    } catch (err) {
      console.warn('Error fetching connected peers:', err);
    }
  };

  const fetchMessages = async (convId) => {
    try {
      const res = await api.get(`/messages/conversations/${convId}/messages`);
      setMessages(res.data || []);
    } catch (err) {
      console.error('Error fetching messages:', err);
    }
  };

  const startConversationWithPeer = async (peerId) => {
    try {
      const res = await api.post('/messages/conversations', { recipientId: peerId });
      const conv = res.data;
      setConversations((prev) => {
        const existingIdx = prev.findIndex((c) => c._id === conv._id);
        if (existingIdx !== -1) {
          const updated = [...prev];
          updated[existingIdx] = conv;
          return updated;
        }
        return [conv, ...prev];
      });
      setActiveConv(conv);
      setShowNewChatModal(false);
      setSearchQuery('');
    } catch (err) {
      console.error('Error starting conversation with peer:', err);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeConv) return;

    const messageText = text.trim();
    setText('');

    try {
      const res = await api.post(`/messages/conversations/${activeConv._id}/messages`, { text: messageText });
      const savedMsg = res.data;

      setMessages((prev) => [...prev, savedMsg]);

      // Broadcast message to conversation room via Socket.io
      socket.emit('message:send', {
        conversationId: activeConv._id,
        message: {
          ...savedMsg,
          conversationId: activeConv._id
        }
      });
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  // Filter conversations
  const filteredConversations = conversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    if (c.isGroup && c.groupName?.toLowerCase().includes(q)) return true;
    const peer = c.participants?.find((p) => p._id !== user?._id) || c.participants?.[0];
    return peer?.name?.toLowerCase().includes(q) || peer?.email?.toLowerCase().includes(q);
  });

  // Filter connected peers not in active conversation or matching query
  const matchingConnectedPeers = connectedPeers.filter((p) => {
    if (!searchQuery.trim()) return false;
    const q = searchQuery.toLowerCase();
    const matchesQuery = p.name?.toLowerCase().includes(q) || p.email?.toLowerCase().includes(q) || p.skillsTeach?.some((s) => s.toLowerCase().includes(q));
    return matchesQuery;
  });

  const modalConnectedPeers = connectedPeers.filter((p) => {
    if (!modalSearch.trim()) return true;
    const q = modalSearch.toLowerCase();
    return p.name?.toLowerCase().includes(q) || p.email?.toLowerCase().includes(q) || p.skillsTeach?.some((s) => s.toLowerCase().includes(q));
  });

  const currentPeer = activeConv?.participants?.find((p) => p._id?.toString() !== user?._id?.toString()) || activeConv?.participants?.[0];

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.8rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>💬 Inbox & Direct Messages</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Chat with connected study partners, mentors, and peers in real time
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setShowNewChatModal(true)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}
        >
          <span>✍️ New Chat</span>
          <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', fontSize: '0.7rem' }}>
            {connectedPeers.length} Connected
          </span>
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '1.5rem', height: '680px' }}>
        {/* Conversations & Connected Users Sidebar */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', padding: '1rem', overflow: 'hidden' }}>
          {/* Search bar for connected users and conversations */}
          <div style={{ marginBottom: '0.75rem' }}>
            <input
              className="input"
              style={{ fontSize: '0.85rem', padding: '0.5rem 0.75rem', width: '100%' }}
              placeholder="🔍 Search chats or connected peers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {/* Matching Connected Peers (Quick Start Section) */}
            {searchQuery.trim() && matchingConnectedPeers.length > 0 && (
              <div style={{ borderBottom: '1px dashed var(--border)', paddingBottom: '0.6rem', marginBottom: '0.4rem' }}>
                <p style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--primary)', marginBottom: '0.4rem' }}>
                  🤝 Connected Peers ({matchingConnectedPeers.length})
                </p>
                {matchingConnectedPeers.map((peer) => (
                  <div
                    key={`peer_${peer._id}`}
                    onClick={() => startConversationWithPeer(peer._id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.5rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      background: 'rgba(99, 102, 241, 0.08)',
                      border: '1px solid rgba(99, 102, 241, 0.2)',
                      marginBottom: '0.3rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                      <img
                        src={peer.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                        alt={peer.name}
                        style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover' }}
                      />
                      <div style={{ overflow: 'hidden' }}>
                        <p style={{ fontWeight: 600, fontSize: '0.85rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', margin: 0 }}>
                          {peer.name}
                        </p>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {peer.role || 'Peer'} • ⚡ {peer.reputation?.elo || 1200}
                        </span>
                      </div>
                    </div>
                    <span className="badge badge-primary" style={{ fontSize: '0.7rem', fontWeight: 700 }}>+ Chat</span>
                  </div>
                ))}
              </div>
            )}

            {/* Conversation Threads */}
            <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)', margin: '0.3rem 0' }}>
              Recent Chats
            </h3>

            {loading ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem', textAlign: 'center' }}>Loading chats...</p>
            ) : filteredConversations.length === 0 ? (
              <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                  {searchQuery.trim() ? 'No chats match your search.' : 'No active chats yet.'}
                </p>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() => setShowNewChatModal(true)}
                >
                  🤝 Browse Connected Peers
                </button>
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isCurrent = activeConv?._id === c._id;
                const peer = c.participants?.find((p) => p._id?.toString() !== user?._id?.toString()) || c.participants?.[0];
                return (
                  <div
                    key={c._id}
                    onClick={() => setActiveConv(c)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.6rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      background: isCurrent ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                      border: isCurrent ? '1px solid var(--primary)' : '1px solid transparent',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <img
                      src={peer?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                      alt={c.groupName || peer?.name}
                      style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                    <div style={{ overflow: 'hidden', flex: 1 }}>
                      <p style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', margin: 0, color: isCurrent ? 'var(--primary)' : 'var(--text-main)' }}>
                        {c.isGroup ? `👥 ${c.groupName}` : peer?.name || 'Chat'}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', margin: 0 }}>
                        {c.lastMessage || 'Click to message'}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Chat Window */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '1.25rem', overflow: 'hidden' }}>
          {activeConv ? (
            <>
              {/* Header with Direct Profile Link */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <img
                    src={currentPeer?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                    alt={currentPeer?.name}
                    style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border)' }}
                  />
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
                      {activeConv.isGroup ? `👥 ${activeConv.groupName}` : currentPeer?.name || 'Peer Chat'}
                    </h3>
                    <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 600 }}>● Online via Real-Time Mesh</span>
                  </div>
                </div>

                {currentPeer?._id && !activeConv.isGroup && (
                  <Link
                    to={`/profile/${currentPeer._id}`}
                    className="btn btn-outline btn-xs"
                    title="View public profile and academic stats"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}
                  >
                    <span>👤 View Profile</span>
                  </Link>
                )}
              </div>

              {/* Messages Area */}
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingRight: '0.5rem', marginBottom: '1rem' }}>
                {messages.length === 0 ? (
                  <div style={{ textAlign: 'center', margin: 'auto', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    <p style={{ fontSize: '1.8rem', marginBottom: '0.5rem' }}>👋</p>
                    <p>No messages yet in this conversation.</p>
                    <p style={{ fontSize: '0.8rem' }}>Say hello and collaborate on NexusEdu!</p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const senderId = m.sender?._id?.toString() || m.sender?.toString();
                    const isMe = senderId === user?._id?.toString();
                    return (
                      <div
                        key={m._id || m.id || Math.random().toString()}
                        style={{
                          alignSelf: isMe ? 'flex-end' : 'flex-start',
                          maxWidth: '75%',
                          background: isMe ? 'var(--primary)' : 'var(--bg-subtle)',
                          color: isMe ? '#fff' : 'var(--text-main)',
                          padding: '0.65rem 1rem',
                          borderRadius: isMe ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                          border: isMe ? 'none' : '1px solid var(--border)',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
                          fontSize: '0.92rem'
                        }}
                      >
                        {!isMe && (
                          <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '2px', color: 'var(--primary)' }}>
                            {m.sender?.name || 'Peer'}
                          </span>
                        )}
                        <p style={{ margin: 0, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{m.text}</p>
                        <span style={{ display: 'block', textAlign: 'right', fontSize: '0.68rem', opacity: 0.7, marginTop: '4px' }}>
                          {m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Bar */}
              <form onSubmit={handleSend} style={{ display: 'flex', gap: '0.6rem' }}>
                <input
                  className="input"
                  placeholder={`Message ${currentPeer?.name || 'peer'}...`}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={!text.trim()} style={{ fontWeight: 700 }}>
                  Send ✉️
                </button>
              </form>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
              <span style={{ fontSize: '3rem', marginBottom: '1rem' }}>💬</span>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>Your Inbox</h3>
              <p style={{ fontSize: '0.9rem', maxWidth: '300px', textAlign: 'center', marginBottom: '1.25rem' }}>
                Select a conversation or search your connected peers to start collaborating.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowNewChatModal(true)}
              >
                🤝 Search Connected Peers
              </button>
            </div>
          )}
        </div>
      </div>

      {/* New Conversation with Connected Peer Modal */}
      {showNewChatModal && (
        <div className="modal-backdrop" onClick={() => setShowNewChatModal(false)}>
          <div
            className="modal card"
            style={{ maxWidth: '480px', width: '100%', padding: '1.5rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>Start New Conversation</h3>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => setShowNewChatModal(false)}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Select a connected peer to start direct messaging:
            </p>

            <input
              className="input"
              style={{ width: '100%', marginBottom: '1rem', fontSize: '0.9rem' }}
              placeholder="Search by name, skill, or email..."
              value={modalSearch}
              onChange={(e) => setModalSearch(e.target.value)}
              autoFocus
            />

            <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {modalConnectedPeers.length === 0 ? (
                <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <p style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>👥</p>
                  <p style={{ fontSize: '0.9rem' }}>No connected peers found.</p>
                  <p style={{ fontSize: '0.8rem' }}>Connect with tutors or peers across the platform first.</p>
                </div>
              ) : (
                modalConnectedPeers.map((peer) => (
                  <div
                    key={peer._id}
                    onClick={() => startConversationWithPeer(peer._id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      border: '1px solid var(--border)',
                      background: 'var(--bg-subtle)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <img
                        src={peer.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'}
                        alt={peer.name}
                        style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover' }}
                      />
                      <div>
                        <p style={{ fontWeight: 700, fontSize: '0.92rem', margin: 0 }}>{peer.name}</p>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {peer.role || 'Peer'} • ⚡ Elo {peer.reputation?.elo || 1200}
                          {peer.skillsTeach?.length ? ` • ${peer.skillsTeach.slice(0, 2).join(', ')}` : ''}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-xs"
                      style={{ fontWeight: 700 }}
                    >
                      💬 Chat
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

