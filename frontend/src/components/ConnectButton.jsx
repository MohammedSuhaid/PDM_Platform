import { useEffect, useState } from 'react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export function ConnectButton({ targetUserId, targetUser, initialStatus = 'none', onChange, size }) {
  const resolvedId = (targetUserId?._id || targetUserId || targetUser?._id)?.toString();
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const { showToast } = useToast?.() || {};

  useEffect(() => {
    let isMounted = true;
    if (!resolvedId) return;

    if (initialStatus && initialStatus !== 'none') {
      setStatus(initialStatus);
      return;
    }

    // Automatically resolve live connection status
    api.get(`/connections/status/${resolvedId}`)
      .then((res) => {
        if (isMounted && res.data?.status) {
          setStatus(res.data.status);
        }
      })
      .catch((e) => {
        console.warn('Connection status check fallback:', e);
      });

    return () => {
      isMounted = false;
    };
  }, [resolvedId, initialStatus]);

  if (!resolvedId) return null;

  const handleAction = async () => {
    if (busy || status === 'connected' || status === 'pending_out' || status === 'blocked') return;
    setBusy(true);
    setErr(null);

    try {
      if (status === 'none') {
        const res = await api.post('/connections', {
          recipientId: resolvedId,
          message: "Hi! Let's connect on NexusEdu."
        });
        setStatus('pending_out');
        showToast?.({
          type: 'success',
          title: 'Request Sent',
          message: 'Connection request dispatched successfully!'
        });
        onChange?.(res.data);
      } else if (status === 'pending_in') {
        const res = await api.post(`/connections/${resolvedId}/accept`);
        setStatus('connected');
        showToast?.({
          type: 'success',
          title: 'Connected',
          message: 'You are now connected!'
        });
        onChange?.(res.data);
      }
    } catch (e) {
      console.error('Connection action error:', e);
      const msg = e.response?.data?.message || e.response?.data?.error || e.message;
      setErr(msg);
      showToast?.({
        type: 'error',
        title: 'Connection Error',
        message: msg
      });
    } finally {
      setBusy(false);
    }
  };

  const label = {
    connected: '✓ Connected',
    pending_out: '⏳ Request Sent',
    pending_in: '✓ Accept Request',
    blocked: '🚫 Blocked',
    none: '+ Connect'
  }[status] || '+ Connect';

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.2rem' }}>
      <button
        type="button"
        className={`btn ${size ? 'btn-' + size : 'btn-sm'} connect-btn connect-${status} ${status === 'connected' ? 'btn-outline' : status === 'pending_in' ? 'btn-primary' : 'btn-primary'}`}
        disabled={busy || status === 'connected' || status === 'pending_out' || status === 'blocked'}
        aria-label={`${label} (user ${resolvedId})`}
        onClick={handleAction}
        style={{
          borderRadius: '999px',
          fontWeight: 700,
          letterSpacing: '0.02em',
          cursor: (status === 'connected' || status === 'pending_out' || status === 'blocked') ? 'default' : 'pointer',
          opacity: (status === 'connected' || status === 'pending_out') ? 0.9 : 1,
          borderColor: status === 'connected' ? '#10b981' : undefined,
          color: status === 'connected' ? '#10b981' : undefined
        }}
      >
        {busy ? '⏳ Updating...' : label}
      </button>
      {err && <span role="alert" className="connect-error" style={{ color: 'var(--accent-rose, #f43f5e)', fontSize: '0.75rem' }}>{err}</span>}
    </div>
  );
}

export default ConnectButton;
