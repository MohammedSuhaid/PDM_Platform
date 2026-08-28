/**
 * RubricSlider.jsx
 *
 * F7 / F8 — 10-point Rubric Dimension Slider Component (Member 2).
 * Used for evaluation of Clarity, Depth, and Engagement criteria.
 */

export default function RubricSlider({ label, value, setValue, min = 1, max = 5 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginBottom: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-color, #f8fafc)' }}>
          {label}
        </label>
        <span style={{
          fontSize: '0.8rem',
          fontWeight: 700,
          color: 'var(--accent-primary, #6366f1)',
          background: 'rgba(99, 102, 241, 0.12)',
          padding: '0.15rem 0.5rem',
          borderRadius: '6px'
        }}>
          {value} / {max}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        style={{
          width: '100%',
          accentColor: 'var(--accent-primary, #6366f1)',
          cursor: 'pointer',
          height: '6px',
          borderRadius: '3px'
        }}
      />
    </div>
  );
}
