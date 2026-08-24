import { useState } from 'react';

export function PasswordInput({ name = 'password', value = '', onChange, required, autoComplete, placeholder, id }) {
  const [shown, setShown] = useState(false);
  const inputId = id || name;

  return (
    <div className="password-wrap" style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
      <input
        id={inputId}
        type={shown ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-describedby={`${name}-toggle`}
        className="input"
        style={{ paddingRight: '2.5rem', width: '100%' }}
      />
      <button
        id={`${name}-toggle`}
        type="button"
        className="password-eye"
        aria-label={shown ? 'Hide password' : 'Show password'}
        aria-pressed={shown}
        tabIndex={value ? 0 : -1}
        onClick={() => setShown((s) => !s)}
        style={{
          position: 'absolute',
          right: '0.6rem',
          background: 'none',
          border: 'none',
          cursor: value ? 'pointer' : 'default',
          fontSize: '1.1rem',
          padding: '0.2rem 0.4rem',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          outline: 'none',
          userSelect: 'none'
        }}
      >
        {shown ? '🙈' : '👁'}
      </button>
    </div>
  );
}

export default PasswordInput;
