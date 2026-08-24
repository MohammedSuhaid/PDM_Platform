import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="container" style={{ padding: '4rem 1rem', textAlign: 'center' }}>
      <div style={{ maxWidth: '780px', margin: '0 auto' }}>
        <span className="badge badge-primary" style={{ marginBottom: '1.25rem', padding: '0.4rem 1rem', fontSize: '0.95rem' }}>
          🚀 Welcome to <strong className="brand-text-gradient" style={{ marginLeft: '4px' }}>NexusEdu</strong> — Next-Gen Peer Learning
        </span>
        <h1 style={{ fontSize: '3.2rem', fontWeight: 800, lineHeight: 1.15, marginBottom: '1.5rem', background: 'linear-gradient(135deg, #fff 0%, #94a3b8 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Learn Faster. Explain Better. Earn Reputation.
        </h1>
        <p style={{ fontSize: '1.15rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '2.5rem' }}>
          A collaborative peer-learning ecosystem featuring a live social feed, vertical video shorts, peer matching, live proctored exams, and an Elo-based reputation economy.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {user ? (
            <>
              <Link to="/feed" className="btn btn-primary" style={{ padding: '0.8rem 2rem', fontSize: '1.05rem' }}>
                🌐 Explore Feed
              </Link>
              <Link to="/reels" className="btn btn-outline" style={{ padding: '0.8rem 2rem', fontSize: '1.05rem' }}>
                🎬 Watch Video Reels
              </Link>
            </>
          ) : (
            <>
              <Link to="/register" className="btn btn-primary" style={{ padding: '0.8rem 2rem', fontSize: '1.05rem' }}>
                Get Started Free
              </Link>
              <Link to="/login" className="btn btn-outline" style={{ padding: '0.8rem 2rem', fontSize: '1.05rem' }}>
                Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
