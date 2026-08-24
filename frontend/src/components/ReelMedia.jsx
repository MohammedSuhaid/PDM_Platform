import { useState, useRef, useEffect } from 'react';

function extractYouTubeId(urlStr) {
  if (!urlStr) return '';
  const match = urlStr.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  return match ? match[1] : '';
}

function extractVimeoId(urlStr) {
  if (!urlStr) return '';
  const parts = urlStr.split('/').filter(Boolean);
  return parts[parts.length - 1] || '';
}

function extractTwitchSlug(urlStr) {
  if (!urlStr) return '';
  const parts = urlStr.split('/').filter(Boolean);
  const clipIndex = parts.indexOf('clip');
  if (clipIndex !== -1 && parts[clipIndex + 1]) {
    return parts[clipIndex + 1];
  }
  return parts[parts.length - 1] || '';
}

function prettySource(source) {
  if (!source) return 'External Media';
  return source.toUpperCase();
}

export default function ReelMedia({ media, isActive = true, title = 'Educational Reel' }) {
  const [loadError, setLoadError] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) {
      if (isActive) {
        videoRef.current.play().catch(() => {
          // Autoplay policy fallback: mute and play
          videoRef.current.muted = true;
          setIsMuted(true);
          videoRef.current.play().catch(() => setIsPlaying(false));
        });
      } else {
        videoRef.current.pause();
      }
    }
  }, [isActive]);

  if (!media) {
    return (
      <div className="reel-placeholder-cover">
        <span>🎬 Educational Media</span>
      </div>
    );
  }

  const { source = 'mp4', url, embeddable = true, poster, fallbackUrl, providerId, status } = media;

  const toggleMute = (e) => {
    e.stopPropagation();
    if (videoRef.current) {
      const nextMuted = !videoRef.current.muted;
      videoRef.current.muted = nextMuted;
      setIsMuted(nextMuted);
    }
  };

  const togglePlayPause = (e) => {
    e.stopPropagation();
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  // If flagged broken or load error, render resilient fallback card (NEVER raw URL redirect)
  if (loadError || status === 'broken') {
    return (
      <div
        className="reel-fallback-card"
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
          color: '#fff',
          padding: '2rem',
          textAlign: 'center',
          overflow: 'hidden'
        }}
      >
        <img
          src={poster || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600'}
          alt={title}
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.25 }}
        />
        <div style={{ position: 'relative', zIndex: 10, maxWidth: '320px' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.8rem' }}>🎓</div>
          <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.6rem', color: '#f8fafc' }}>
            {title}
          </h4>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '1.2rem' }}>
            Video stream source: {prettySource(source)}
          </p>
          <a
            href={fallbackUrl || url}
            target="_blank"
            rel="noreferrer noopener"
            className="btn btn-primary btn-sm"
            style={{ borderRadius: '999px', pointerEvents: 'auto', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
          >
            ▶ Open on {prettySource(source)}
          </a>
        </div>
      </div>
    );
  }

  // 1. Direct Self-Hosted / CDN MP4 or Cloudinary (Inline HTML5 Player)
  if (source === 'mp4' || source === 'cloudinary') {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%' }} onClick={togglePlayPause}>
        <video
          ref={videoRef}
          src={url}
          poster={poster || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600'}
          autoPlay
          muted={isMuted}
          loop
          playsInline
          preload="metadata"
          className="reel-iframe"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          onError={() => setLoadError(true)}
        />
        {/* Overlay for a11y & mobile controls */}
        <div
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            zIndex: 30,
            display: 'flex',
            gap: '0.5rem'
          }}
        >
          <button
            type="button"
            onClick={toggleMute}
            className="btn btn-xs"
            style={{
              background: 'rgba(0,0,0,0.6)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '999px',
              padding: '0.2rem 0.6rem',
              fontSize: '0.75rem',
              backdropFilter: 'blur(4px)'
            }}
          >
            {isMuted ? '🔇 Unmute' : '🔊 Muted'}
          </button>
          {!isPlaying && (
            <span
              style={{
                background: 'rgba(0,0,0,0.6)',
                color: '#fbbf24',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '999px',
                padding: '0.2rem 0.6rem',
                fontSize: '0.75rem'
              }}
            >
              ⏸ Paused
            </span>
          )}
        </div>
      </div>
    );
  }

  // 2. HLS Adaptive Stream
  if (source === 'hls') {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        <video
          ref={videoRef}
          src={url}
          poster={poster}
          autoPlay
          muted={isMuted}
          loop
          playsInline
          className="reel-iframe"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          onError={() => setLoadError(true)}
        />
      </div>
    );
  }

  // 3. YouTube Embed (Embeddable -> nocookie + playsinline)
  if (source === 'youtube' && embeddable) {
    const id = providerId || extractYouTubeId(url);
    const origin = typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : 'http%3A%2F%2Flocalhost%3A5000';
    return (
      <iframe
        title={title}
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&playsinline=1&modestbranding=1&rel=0&controls=1&enablejsapi=1&origin=${origin}`}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        className="reel-iframe"
        onError={() => setLoadError(true)}
      />
    );
  }

  // 4. Vimeo Embed
  if (source === 'vimeo' && embeddable) {
    const id = providerId || extractVimeoId(url);
    return (
      <iframe
        title={title}
        src={`https://player.vimeo.com/video/${id}?autoplay=1&muted=1`}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        className="reel-iframe"
        onError={() => setLoadError(true)}
      />
    );
  }

  // 5. Twitch Clips
  if (source === 'twitch') {
    const slug = providerId || extractTwitchSlug(url);
    const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    return (
      <iframe
        title={title}
        src={`https://clips.twitch.tv/embed?clip=${slug}&parent=${hostname}`}
        allowFullScreen
        className="reel-iframe"
        onError={() => setLoadError(true)}
      />
    );
  }

  // 6. Generic Image
  if (source === 'image') {
    return (
      <img
        src={url}
        alt={title}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        loading="lazy"
      />
    );
  }

  // 7. Fallback — working CTA + poster, NEVER raw URL
  return (
    <div
      className="reel-fallback-card"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0f172a',
        color: '#fff',
        padding: '2rem',
        textAlign: 'center'
      }}
    >
      <img
        src={poster || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600'}
        alt={title}
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.3 }}
      />
      <div style={{ position: 'relative', zIndex: 10 }}>
        <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.8rem' }}>{title}</h4>
        <a
          href={fallbackUrl || url}
          target="_blank"
          rel="noreferrer noopener"
          className="btn btn-primary btn-sm"
          style={{ borderRadius: '999px', pointerEvents: 'auto', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          ▶ Open on {prettySource(source)}
        </a>
      </div>
    </div>
  );
}
