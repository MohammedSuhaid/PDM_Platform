import { useEffect, useState } from 'react';

export function ConnectButton({ targetUserId, initialStatus = 'none', onChange, token }) {
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const effectiveToken = token || (typeof localStorage !== 'undefined' && localStorage.getItem('token')) || '';

  useEffect(() => {
    setStatus(initialStatus);
  }, [initialStatus]);

  async function call(method, url, body) {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${effectiveToken}`
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json().catch(() => ({}));
      const newStatus = translateStatus(data.status, method, url);
      setStatus(newStatus);
      onChange?.(data);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  function translateStatus(apiStatus, method, url) {
    if (url.endsWith('/accept')) return 'connected';
    if (apiStatus === 'accepted') return 'connected';
    if (apiStatus === 'pending') return 'pending_out';
    return 'none';
  }

  const label = {
    connected: '✓ Connected',
    pending_out: '⏳ Request Sent',
    pending_in: '✓ Accept',
    blocked: '🚫 Blocked',
    none: '+ Connect',
  }[status] || '+ Connect';

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.2rem' }}>
      <button
        type="button"
        className={`btn btn-xs connect-btn connect-${status} ${status === 'connected' ? 'btn-primary' : 'btn-outline'}`}
        disabled={busy || status === 'connected' || status === 'pending_out' || status === 'blocked'}
        aria-label={`${label} (user ${targetUserId})`}
        onClick={() => {
          if (status === 'none') call('POST', '/api/connections', { recipientId: targetUserId, message: "Hi! Let's connect." });
          else if (status === 'pending_in') call('POST', `/api/connections/${targetUserId}/accept`);
        }}
        style={{
          borderRadius: '999px',
          fontWeight: 600,
          letterSpacing: '0.02em',
          cursor: (status === 'connected' || status === 'pending_out' || status === 'blocked') ? 'default' : 'pointer',
          opacity: (status === 'connected' || status === 'pending_out') ? 0.9 : 1
        }}
      >
        {label}
      </button>
      {err && <span role="alert" className="connect-error" style={{ color: 'var(--accent-rose, #f43f5e)', fontSize: '0.75rem' }}>{err}</span>}
    </div>
  );
}

export default ConnectButton;
