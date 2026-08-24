import { Link, useLocation } from 'react-router-dom';

export default function MobileBottomNav() {
  const location = useLocation();

  const navItems = [
    { path: '/feed', label: 'Feed', icon: '🌐' },
    { path: '/reels', label: 'Reels', icon: '🎬' },
    { path: '/messages', label: 'Inbox', icon: '💬' },
    { path: '/exams', label: 'Exams', icon: '📝' },
    { path: '/timeline', label: 'Profile', icon: '👤' }
  ];

  return (
    <div className="mobile-bottom-nav">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
              color: isActive ? 'var(--primary)' : 'var(--text-muted)',
              fontSize: '0.72rem',
              fontWeight: isActive ? 700 : 500,
              gap: '2px',
              flex: 1,
              height: '100%'
            }}
          >
            <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
