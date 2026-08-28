import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import socket from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function NotificationBell() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [loading, setLoading] = useState(false);

  const dropdownRef = useRef(null);

  // Fetch unread count & initial notifications
  useEffect(() => {
    if (!user?._id) return;

    fetchUnreadCount();
    fetchNotifications();

    // Ensure user is joined to their private socket room
    socket.emit('user:join', user._id);

    const handleIncomingNotification = (notif) => {
      // Increment unread count
      setUnreadCount((prev) => prev + 1);

      // Prepend notification
      setNotifications((prev) => [
        {
          ...notif,
          read: false,
          createdAt: notif.createdAt || new Date().toISOString()
        },
        ...prev.filter((item) => item._id !== notif._id)
      ]);

      // Pop toast alert if dropdown is closed
      if (!isOpen) {
        showToast?.({
          type: 'info',
          title: notif.title || 'New Notification',
          message: notif.message || 'You have received a new update.'
        });
      }
    };

    socket.on('notification', handleIncomingNotification);

    return () => {
      socket.off('notification', handleIncomingNotification);
    };
  }, [user?._id, isOpen]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const fetchUnreadCount = async () => {
    try {
      const res = await api.get('/notifications/unread-count');
      setUnreadCount(res.data?.unreadCount || 0);
    } catch (err) {
      console.error('Error fetching unread count:', err);
    }
  };

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/notifications?limit=25');
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = () => {
    if (!isOpen) {
      fetchNotifications();
    }
    setIsOpen((prev) => !prev);
  };

  const handleMarkAsRead = async (notif) => {
    if (!notif.read) {
      try {
        await api.put(`/notifications/${notif._id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, read: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error('Error marking notification read:', err);
      }
    }

    setIsOpen(false);
    if (notif.url) {
      navigate(notif.url);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
      showToast?.({
        type: 'success',
        title: 'All Caught Up',
        message: 'All notifications have been marked as read.'
      });
    } catch (err) {
      console.error('Error marking all read:', err);
    }
  };

  const formatRelativeTime = (dateStr) => {
    if (!dateStr) return '';
    const now = new Date();
    const date = new Date(dateStr);
    const diffSec = Math.floor((now - date) / 1000);

    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 172800) return 'Yesterday';
    return `${Math.floor(diffSec / 86400)}d ago`;
  };

  const getCategoryIcon = (type) => {
    switch (type) {
      case 'system_update':
        return { icon: '💡', color: 'var(--accent-gold, #f59e0b)', bg: 'rgba(245, 158, 11, 0.15)' };
      case 'post_like':
        return { icon: '❤️', color: 'var(--accent-rose, #f43f5e)', bg: 'rgba(244, 63, 94, 0.15)' };
      case 'post_comment':
        return { icon: '💬', color: 'var(--primary, #6366f1)', bg: 'rgba(99, 102, 241, 0.15)' };
      case 'post_share':
        return { icon: '🚀', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.15)' };
      case 'connection_accepted':
      case 'connection_request':
        return { icon: '🤝', color: 'var(--accent-green, #10b981)', bg: 'rgba(16, 185, 129, 0.15)' };
      case 'session_booked':
      case 'session_scheduled':
      case 'session_completed':
      case 'session_cancelled':
        return { icon: '📅', color: '#0284c7', bg: 'rgba(2, 132, 199, 0.15)' };
      default:
        return { icon: '🔔', color: 'var(--primary)', bg: 'rgba(99, 102, 241, 0.15)' };
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    return true;
  });

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`}
        aria-expanded={isOpen}
        aria-haspopup="true"
        title="Notifications"
        style={{
          position: 'relative',
          background: isOpen ? 'var(--primary-light, rgba(99, 102, 241, 0.15))' : 'transparent',
          border: '1px solid var(--border)',
          borderRadius: '50%',
          width: '38px',
          height: '38px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: isOpen ? 'var(--primary)' : 'var(--text-main)',
          fontSize: '1.15rem',
          transition: 'all 0.2s ease',
          outline: 'none'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = 'var(--primary)';
          e.currentTarget.style.transform = 'scale(1.05)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'var(--border)';
          e.currentTarget.style.transform = 'scale(1)';
        }}
      >
        <span style={{ lineHeight: 1 }}>🔔</span>

        {/* Facebook-style Unread Badge Counter */}
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              background: 'var(--accent-rose, #ef4444)',
              color: '#ffffff',
              fontSize: '0.7rem',
              fontWeight: 800,
              minWidth: '18px',
              height: '18px',
              padding: '0 4px',
              borderRadius: '999px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--bg-card)',
              boxShadow: '0 2px 5px rgba(0,0,0,0.25)',
              animation: 'pulse 1.8s infinite'
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Facebook-style Dropdown Popover */}
      {isOpen && (
        <div
          className="card"
          style={{
            position: 'absolute',
            top: '48px',
            right: 0,
            width: '360px',
            maxWidth: '90vw',
            maxHeight: '520px',
            padding: 0,
            zIndex: 1000,
            borderRadius: '16px',
            border: '1px solid var(--border)',
            boxShadow: '0 16px 40px rgba(0,0,0,0.35)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            background: 'var(--bg-card)'
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '1rem 1.25rem 0.75rem 1.25rem',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Notifications
              </h3>
              {unreadCount > 0 && (
                <span style={{ fontSize: '0.78rem', color: 'var(--accent-rose, #ef4444)', fontWeight: 600 }}>
                  {unreadCount} unread
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={handleMarkAllRead}
                style={{ fontSize: '0.78rem', padding: '0.2rem 0.5rem' }}
              >
                ✓ Mark all as read
              </button>
            )}
          </div>

          {/* Filter Tabs */}
          <div
            style={{
              display: 'flex',
              gap: '0.5rem',
              padding: '0.5rem 1.25rem',
              background: 'rgba(0,0,0,0.08)',
              borderBottom: '1px solid var(--border)'
            }}
          >
            <button
              type="button"
              className={`btn btn-xs ${filter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('all')}
              style={{ borderRadius: '999px', fontSize: '0.75rem' }}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              className={`btn btn-xs ${filter === 'unread' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('unread')}
              style={{ borderRadius: '999px', fontSize: '0.75rem' }}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {/* Notifications Scroll List */}
          <div
            style={{
              overflowY: 'auto',
              flex: 1,
              maxHeight: '380px',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {loading ? (
              <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Loading updates...
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🎉</div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                  You're all caught up!
                </div>
                <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                  No {filter === 'unread' ? 'unread' : ''} notifications right now.
                </div>
              </div>
            ) : (
              filteredNotifications.map((notif) => {
                const category = getCategoryIcon(notif.type);
                return (
                  <div
                    key={notif._id}
                    onClick={() => handleMarkAsRead(notif)}
                    role="button"
                    tabIndex={0}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.75rem',
                      padding: '0.85rem 1.25rem',
                      borderBottom: '1px solid var(--border)',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                      background: notif.read ? 'transparent' : 'rgba(99, 102, 241, 0.08)',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = notif.read
                        ? 'var(--bg-card-hover, rgba(255,255,255,0.04))'
                        : 'rgba(99, 102, 241, 0.14)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = notif.read
                        ? 'transparent'
                        : 'rgba(99, 102, 241, 0.08)';
                    }}
                  >
                    {/* Icon / Avatar with Type Badge */}
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      {notif.sender?.avatar ? (
                        <img
                          src={notif.sender.avatar}
                          alt={notif.sender.name || 'User'}
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            background: category.bg,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.2rem',
                            color: category.color
                          }}
                        >
                          {category.icon}
                        </div>
                      )}

                      {/* Corner Icon Overlay if Avatar exists */}
                      {notif.sender?.avatar && (
                        <span
                          style={{
                            position: 'absolute',
                            bottom: '-2px',
                            right: '-2px',
                            background: category.bg,
                            borderRadius: '50%',
                            width: '18px',
                            height: '18px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.65rem',
                            border: '1px solid var(--bg-card)'
                          }}
                        >
                          {category.icon}
                        </span>
                      )}
                    </div>

                    {/* Message Body */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-main)', lineHeight: 1.4, wordBreak: 'break-word' }}>
                        <strong>{notif.title}</strong>: {notif.message}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                        {formatRelativeTime(notif.createdAt)}
                      </div>
                    </div>

                    {/* Unread Glowing Dot */}
                    {!notif.read && (
                      <span
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          background: 'var(--primary, #6366f1)',
                          boxShadow: '0 0 6px var(--primary, #6366f1)',
                          flexShrink: 0,
                          marginTop: '6px'
                        }}
                        title="Unread"
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
