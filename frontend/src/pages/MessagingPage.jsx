import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function MessagingPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (activeConv) {
      fetchMessages(activeConv._id);
    }
  }, [activeConv]);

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

  const fetchMessages = async (convId) => {
    try {
      const res = await api.get(`/messages/conversations/${convId}/messages`);
      setMessages(res.data || []);
    } catch (err) {
      console.error('Error fetching messages:', err);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeConv) return;

    try {
      const res = await api.post(`/messages/conversations/${activeConv._id}/messages`, { text });
      setMessages([...messages, res.data]);
      setText('');
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1.5rem' }}>💬 Inbox & Group Chats</h2>

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '1.5rem', height: '650px' }}>
        {/* Conversations List */}
        <div className="card" style={{ overflowY: 'auto', padding: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Conversations</h3>
          {conversations.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No conversations yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {conversations.map((c) => {
                const isCurrent = activeConv?._id === c._id;
                const peer = c.participants?.find((p) => p._id !== user?._id) || c.participants?.[0];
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
                      background: isCurrent ? 'var(--primary-light)' : 'transparent',
                      border: isCurrent ? '1px solid var(--primary)' : '1px solid transparent'
                    }}
                  >
                    <img src={peer?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50'} alt={c.groupName || peer?.name} style={{ width: '36px', height: '36px', borderRadius: '50%' }} />
                    <div style={{ overflow: 'hidden' }}>
                      <p style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                        {c.isGroup ? `👥 ${c.groupName}` : peer?.name}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                        {c.lastMessage || 'No messages yet'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Chat Window */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '1rem' }}>
          {activeConv ? (
            <>
              {/* Header */}
              <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                  {activeConv.isGroup ? `👥 ${activeConv.groupName}` : (activeConv.participants?.find((p) => p._id !== user?._id)?.name || 'Peer Chat')}
                </h3>
              </div>

              {/* Messages Area */}
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
                {messages.map((m) => {
                  const isMe = m.sender?._id === user?._id;
                  return (
                    <div
                      key={m._id}
                      style={{
                        alignSelf: isMe ? 'flex-end' : 'flex-start',
                        maxWidth: '70%',
                        background: isMe ? 'var(--primary)' : 'var(--border)',
                        color: '#fff',
                        padding: '0.6rem 0.9rem',
                        borderRadius: '12px',
                        fontSize: '0.9rem'
                      }}
                    >
                      {!isMe && <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '2px', color: '#93c5fd' }}>{m.sender?.name}</span>}
                      {m.text}
                    </div>
                  );
                })}
              </div>

              {/* Input Bar */}
              <form onSubmit={handleSend} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  className="input"
                  placeholder="Type your message..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">Send</button>
              </form>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
              Select a conversation to start chatting
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
