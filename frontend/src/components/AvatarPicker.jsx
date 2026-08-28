import { useRef, useState } from 'react';

export default function AvatarPicker({ value, onChange, token, displayName }) {
  const fileRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState(null);

  const effectiveToken = token || localStorage.getItem('token') || '';

  function upload(file) {
    setErr(null);
    const fd = new FormData();
    fd.append('avatar', file);
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.upload.onprogress = (e) =>
        e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => (xhr.status < 400 ? resolve(xhr) : reject(new Error(`HTTP ${xhr.status}`)));
      xhr.onerror = () => reject(new Error('Network error uploading avatar'));
      xhr.open('POST', '/api/users/me/avatar');
      xhr.setRequestHeader('Authorization', `Bearer ${effectiveToken}`);
      xhr.send(fd);
    })
      .then((xhr) => {
        const { url } = JSON.parse(xhr.responseText);
        onChange(url);
        setProgress(0);
      })
      .catch((e) => {
        setErr(e.message);
        setProgress(0);
      });
  }

  async function remove() {
    setErr(null);
    try {
      const r = await fetch('/api/users/me/avatar', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${effectiveToken}` },
      });
      if (r.ok) {
        onChange(null);
      } else {
        setErr(`Failed to remove avatar (${r.status})`);
      }
    } catch (e) {
      setErr(e.message);
    }
  }

  function getInitials() {
    const rawName = displayName || document.querySelector('input[name=displayName]')?.value || document.querySelector('input[name=name]')?.value || '?';
    return rawName
      .split(' ')
      .filter(Boolean)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';
  }

  const generateAiAvatar = () => {
    const seed = displayName || Math.random().toString(36).substring(7);
    const aiUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(seed + Date.now())}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
    onChange(aiUrl);
  };

  return (
    <div className="avatar-picker" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label="Change profile photo"
          style={{
            width: '96px',
            height: '96px',
            borderRadius: '50%',
            overflow: 'hidden',
            border: '2px dashed var(--accent-primary, #6366f1)',
            background: 'var(--bg-card, #1e293b)',
            cursor: 'pointer',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative'
          }}
        >
          {value ? (
            <img
              src={value}
              alt="Avatar preview"
              width={96}
              height={96}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <span
              aria-hidden
              className="avatar-fallback"
              style={{
                fontSize: '1.75rem',
                fontWeight: 700,
                color: '#f8fafc',
                letterSpacing: '1px'
              }}
            >
              {getInitials()}
            </span>
          )}
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <button
            type="button"
            className="btn btn-outline btn-xs"
            onClick={() => fileRef.current?.click()}
          >
            📷 Upload New Photo
          </button>
          <button
            type="button"
            className="btn btn-outline btn-xs"
            onClick={generateAiAvatar}
            title="Generate custom AI vector avatar"
          >
            ✨ Generate AI Avatar
          </button>
          {value && (
            <button
              type="button"
              className="btn btn-outline btn-xs"
              style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.4)' }}
              onClick={remove}
            >
              🗑️ Remove photo
            </button>
          )}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml"
        hidden
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />

      <progress
        value={progress}
        max="100"
        aria-label={`Upload ${progress} percent`}
        hidden={!progress}
        style={{ width: '100%', height: '6px', borderRadius: '3px' }}
      />

      {err && (
        <span role="alert" className="avatar-error" style={{ color: '#ef4444', fontSize: '0.8rem' }}>
          {err}
        </span>
      )}

      <input type="hidden" name="avatar" value={value || ''} />
    </div>
  );
}
