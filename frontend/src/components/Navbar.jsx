import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from './NotificationBell';

export default function Navbar({ onOpenCommandPalette }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const getUserInitials = (fullName) => {
    return (fullName || '?')
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';
  };

  return (
    <nav
      style={{
        background: 'var(--bg-card)',
        backdropFilter: 'blur(8px)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        padding: '0.75rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        <Link to="/" className="brand-logo">
          <span className="brand-icon">💡</span>
          <span>NexusEdu</span>
        </Link>

        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Link to="/feed" className={`btn btn-sm ${isActive('/feed') ? 'btn-primary' : 'btn-outline'}`} title="Peer Social Feed">
              🌐 Feed
            </Link>
            <Link to="/reels" className={`btn btn-sm ${isActive('/reels') ? 'btn-primary' : 'btn-outline'}`} title="Educational Video Reels">
              🎬 Reels
            </Link>
            <Link to="/network" className={`btn btn-sm ${isActive('/network') ? 'btn-primary' : 'btn-outline'}`} title="My Learning Network & Connections">
              🤝 Network
            </Link>
            {user.role !== 'admin' && (
              <Link to="/timeline" className={`btn btn-sm ${isActive('/timeline') ? 'btn-primary' : 'btn-outline'}`} title="My Timeline">
                👤 Timeline
              </Link>
            )}
            <Link to="/messages" className={`btn btn-sm ${isActive('/messages') ? 'btn-primary' : 'btn-outline'}`} title="Direct & Group Messaging">
              💬 Inbox
            </Link>
            <Link to="/explanations" className={`btn btn-sm ${isActive('/explanations') ? 'btn-primary' : 'btn-outline'}`} title="Browse Explanations">
              🔍 Browse
            </Link>
            <Link to="/tutoring" className={`btn btn-sm ${isActive('/tutoring') ? 'btn-primary' : 'btn-outline'}`} title="Tutoring & Matching">
              🎓 Tutoring
            </Link>
            <Link to="/calendar" className={`btn btn-sm ${isActive('/calendar') ? 'btn-primary' : 'btn-outline'}`} title="Schedule & Sessions">
              📅 Calendar
            </Link>
            <Link to="/exams" className={`btn btn-sm ${isActive('/exams') ? 'btn-primary' : 'btn-outline'}`} title="Exams & Proctoring">
              📝 Exams
            </Link>
            <Link to="/shop" className={`btn btn-sm ${isActive('/shop') || isActive('/tokens') ? 'btn-primary' : 'btn-outline'}`} title="Token Privilege Shop">
              🪙 Shop
            </Link>
            <Link to="/analytics" className={`btn btn-sm ${isActive('/analytics') ? 'btn-primary' : 'btn-outline'}`} title="Analytics & GDPR">
              📊 Analytics
            </Link>
            {user.role === 'admin' && (
              <Link to="/admin" className={`btn btn-sm ${isActive('/admin') ? 'btn-primary' : 'btn-outline'}`} title="Admin Moderation">
                🛡️ Admin
              </Link>
            )}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        {/* E3 Fix: Dark / Light Theme Toggle */}
        <button
          type="button"
          className="btn btn-outline btn-xs theme-toggle"
          onClick={toggle}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          style={{ fontSize: '0.95rem', padding: '0.3rem 0.6rem' }}
        >
          {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
        </button>

        <button
          type="button"
          className="btn btn-outline btn-xs"
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', padding: '0.3rem 0.6rem' }}
          onClick={onOpenCommandPalette}
          title="Search users, tutors, or jump to page (Ctrl + K)"
        >
          <span>🔍 Search users...</span>
          <kbd style={{ background: 'rgba(0,0,0,0.2)', padding: '1px 5px', borderRadius: '4px', fontSize: '0.7rem', border: '1px solid var(--border)' }}>Ctrl K</kbd>
        </button>

        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {/* D1 Fix: Interactive Token Points Chip Navigating to /tokens /shop */}
            <Link
              to="/tokens"
              className="badge badge-gold"
              title="Skill Point Balance - Click to visit Privilege Shop"
              aria-label="Skill Point Balance - Navigate to Privilege Shop"
              style={{
                textDecoration: 'none',
                cursor: 'pointer',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                outline: 'none'
              }}
              tabIndex={0}
            >
              🪙 {user.tokenBalance || 0} pts
            </Link>

            {/* D2 Fix: Interactive Elo Points Chip Navigating to /analytics */}
            <Link
              to="/analytics"
              className="badge badge-primary"
              title="Elo Reputation Score - Click to view Analytics Dashboard"
              aria-label="Elo Reputation Score - Navigate to Analytics Dashboard"
              style={{
                textDecoration: 'none',
                cursor: 'pointer',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                outline: 'none'
              }}
              tabIndex={0}
            >
              ⚡ {user.reputation?.elo || 1200}
            </Link>

            {/* Facebook-style Notification Bell */}
            <NotificationBell />

            {/* D4 & D5 Fix: Interactive Profile Target with Initials Fallback */}
            <Link
              to="/profile/edit"
              aria-label="Your Profile - Click to Edit Profile"
              title="Your Profile - Edit settings"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                textDecoration: 'none',
                color: 'inherit',
                padding: '0.25rem 0.5rem',
                borderRadius: '8px',
                transition: 'background 0.15s ease',
                outline: 'none'
              }}
              tabIndex={0}
            >
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '2px solid var(--accent-primary, #6366f1)'
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: '#ffffff'
                  }}
                  aria-hidden
                >
                  {getUserInitials(user.name)}
                </div>
              )}
              <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{user.name}</span>
            </Link>

            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={() => { logout(); navigate('/login'); }}
            >
              Logout
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Link to="/login" className="btn btn-outline btn-sm">Login</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
          </div>
        )}
      </div>
    </nav>
  );
}
