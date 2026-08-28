/**
 * StarRating.jsx
 *
 * F7 / F8 — 5-Star Peer Rating Component (Member 2).
 */

export default function StarRating({ value, setValue, max = 5, size = '28px' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', margin: '0.5rem 0' }}>
      {[...Array(max)].map((_, i) => {
        const star = i + 1;
        const isFilled = star <= value;
        return (
          <button
            key={star}
            type="button"
            onClick={() => setValue(star)}
            aria-label={`${star} star`}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: size,
              padding: '0.1rem',
              color: isFilled ? '#fbbf24' : 'rgba(255, 255, 255, 0.2)',
              transition: 'transform 0.15s ease, color 0.15s ease'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.2)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            {isFilled ? '★' : '☆'}
          </button>
        );
      })}
    </div>
  );
}
