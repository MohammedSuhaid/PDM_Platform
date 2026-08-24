import { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback(({ type = 'info', title = '', message = '', duration = 4000, action = null }) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 7);
    const newToast = { id, type, title, message, duration, action };

    setToasts((prev) => [...prev, newToast]);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const getIcon = (type) => {
    switch (type) {
      case 'success': return '🎉';
      case 'error': return '⚠️';
      case 'warning': return '⚡';
      default: return '💡';
    }
  };

  const getBorderColor = (type) => {
    switch (type) {
      case 'success': return 'var(--accent-green)';
      case 'error': return 'var(--accent-rose)';
      case 'warning': return 'var(--accent-gold)';
      default: return 'var(--primary)';
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Floating Toast Notification Container */}
      <div
        style={{
          position: 'fixed',
          bottom: '1.5rem',
          right: '1.5rem',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          maxWidth: '380px',
          width: 'calc(100% - 3rem)',
          pointerEvents: 'none'
        }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="toast-card"
            style={{
              background: 'rgba(15, 23, 42, 0.95)',
              backdropFilter: 'blur(16px)',
              border: `1px solid ${getBorderColor(t.type)}`,
              borderLeft: `4px solid ${getBorderColor(t.type)}`,
              borderRadius: '10px',
              padding: '0.85rem 1rem',
              boxShadow: '0 12px 30px rgba(0, 0, 0, 0.45)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.75rem',
              pointerEvents: 'auto',
              animation: 'toast-slide-in 0.25s ease-out forwards',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>{getIcon(t.type)}</span>
            <div style={{ flex: 1 }}>
              {t.title && <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.2rem', color: '#fff' }}>{t.title}</h4>}
              {t.message && <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>{t.message}</p>}
              {t.action && (
                <button
                  type="button"
                  className="btn btn-xs btn-primary"
                  style={{ marginTop: '0.4rem', fontSize: '0.75rem' }}
                  onClick={() => {
                    t.action.onClick?.();
                    removeToast(t.id);
                  }}
                >
                  {t.action.label}
                </button>
              )}
            </div>
            <button
              type="button"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '0.9rem',
                lineHeight: 1,
                padding: '0.2rem'
              }}
              onClick={() => removeToast(t.id)}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
