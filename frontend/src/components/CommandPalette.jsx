import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function CommandPalette({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [userResults, setUserResults] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const commands = [
    { id: 'feed', title: 'Peer Feed', subtitle: 'Browse latest peer questions & discussion posts', icon: '🌐', path: '/feed' },
    { id: 'reels', title: 'Video Reels & Shorts', subtitle: 'Watch bite-sized educational video lessons', icon: '🎬', path: '/reels' },
    { id: 'timeline', title: 'My Timeline Profile', subtitle: 'View your posts, shared content & connections', icon: '👤', path: '/timeline' },
    { id: 'inbox', title: 'Direct Messages & Inbox', subtitle: 'Chat with connected tutors & study partners', icon: '💬', path: '/messages' },
    { id: 'browse', title: 'Browse Explanations', subtitle: 'Search tutorials, rubrics & AI summaries', icon: '🔍', path: '/explanations' },
    { id: 'tutoring', title: 'Find Peer Tutors', subtitle: 'Discover mentors matched by complementary skills', icon: '🎓', path: '/tutoring' },
    { id: 'calendar', title: 'Tutoring Calendar', subtitle: 'Manage upcoming & past mentoring sessions', icon: '📅', path: '/calendar' },
    { id: 'exams', title: 'Live Proctored Exams', subtitle: 'Take supervised exams with anti-cheating telemetry', icon: '📝', path: '/exams' },
    { id: 'shop', title: 'Privilege & Token Shop', subtitle: 'Redeem skill points for badges & neon themes', icon: '🪙', path: '/shop' },
    { id: 'analytics', title: 'Personal Analytics & GDPR', subtitle: 'Telemetry dashboard & compliant data export', icon: '📊', path: '/analytics' },
    { id: 'admin', title: 'Admin Moderation Queue', subtitle: 'Review flagged content & manage system taxonomy', icon: '🛡️', path: '/admin' }
  ];

  const filteredCommands = commands.filter((c) =>
    c.title.toLowerCase().includes(query.toLowerCase()) ||
    c.subtitle.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (!query.trim()) {
      setUserResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearchingUsers(true);
        const res = await api.get(`/users/discovery?search=${encodeURIComponent(query.trim())}`);
        const formattedUsers = (res.data || []).slice(0, 6).map((u) => ({
          id: `user_${u._id}`,
          title: u.name,
          subtitle: `👤 Academic Profile • ${u.role || 'student'} • ⚡ Elo ${u.reputation?.elo || 1200}${u.skillsTeach?.length ? ' • Teaches ' + u.skillsTeach.slice(0, 2).join(', ') : ''}`,
          icon: '👤',
          avatar: u.avatar,
          path: `/profile/${u._id}`
        }));
        setUserResults(formattedUsers);
      } catch (err) {
        console.warn('User search error in CommandPalette:', err);
      } finally {
        setSearchingUsers(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  const allItems = [...userResults, ...filteredCommands];

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setUserResults([]);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % (allItems.length || 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + allItems.length) % (allItems.length || 1));
      } else if (e.key === 'Enter' && allItems[selectedIndex]) {
        e.preventDefault();
        navigate(allItems[selectedIndex].path);
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, allItems, selectedIndex, navigate, onClose]);

  if (!isOpen) return null;

  return (
    <div className="command-palette-backdrop" onClick={onClose}>
      <div
        className="card"
        style={{
          maxWidth: '560px',
          width: '100%',
          padding: 0,
          background: 'rgba(15, 23, 42, 0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid var(--border)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.6)',
          overflow: 'hidden'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', padding: '0.85rem 1.25rem', borderBottom: '1px solid var(--border)' }}>
          <span style={{ fontSize: '1.2rem', marginRight: '0.75rem', opacity: 0.7 }}>🔍</span>
          <input
            ref={inputRef}
            type="text"
            placeholder="Search peers, tutors, or jump to page... (Esc to close)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-main)',
              fontSize: '1rem',
              width: '100%',
              outline: 'none'
            }}
          />
          {searchingUsers ? (
            <span className="badge" style={{ background: 'var(--bg-subtle)', color: 'var(--primary)', fontSize: '0.7rem' }}>Searching...</span>
          ) : (
            <span className="badge" style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)', fontSize: '0.7rem' }}>ESC</span>
          )}
        </div>

        <div style={{ maxHeight: '340px', overflowY: 'auto', padding: '0.5rem' }}>
          {allItems.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', padding: '1.5rem', textAlign: 'center', fontSize: '0.9rem' }}>
              No matching pages, tutors, or peers found.
            </p>
          ) : (
            allItems.map((cmd, idx) => (
              <div
                key={cmd.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  background: selectedIndex === idx ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                  border: selectedIndex === idx ? '1px solid var(--primary)' : '1px solid transparent',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => {
                  navigate(cmd.path);
                  onClose();
                }}
              >
                {cmd.avatar ? (
                  <img
                    src={cmd.avatar}
                    alt={cmd.title}
                    style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border)' }}
                  />
                ) : (
                  <span style={{ fontSize: '1.3rem' }}>{cmd.icon}</span>
                )}
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 600, fontSize: '0.92rem', color: selectedIndex === idx ? 'var(--primary)' : 'var(--text-main)' }}>
                    {cmd.title}
                  </p>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{cmd.subtitle}</p>
                </div>
                {selectedIndex === idx && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600 }}>
                    {cmd.path.startsWith('/profile') ? '👤 View Profile' : '↵ Jump'}
                  </span>
                )}
              </div>
            ))
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 1.25rem', background: 'var(--bg-subtle)', borderTop: '1px solid var(--border)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <span>Navigation: <kbd style={{ background: 'var(--bg-card)', padding: '2px 5px', borderRadius: '4px', border: '1px solid var(--border)' }}>↑</kbd> <kbd style={{ background: 'var(--bg-card)', padding: '2px 5px', borderRadius: '4px', border: '1px solid var(--border)' }}>↓</kbd></span>
          <span>Select: <kbd style={{ background: 'var(--bg-card)', padding: '2px 5px', borderRadius: '4px', border: '1px solid var(--border)' }}>Enter</kbd></span>
          <span>NexusEdu Spotlight</span>
        </div>
      </div>
    </div>
  );
}
