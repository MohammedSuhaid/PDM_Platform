import { useState } from 'react';

export default function CodeBlock({ code, language = 'javascript' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ position: 'relative', margin: '0.85rem 0', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)', background: '#0b1120' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.4rem 0.85rem', background: '#1e293b', borderBottom: '1px solid var(--border)' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
          {language}
        </span>
        <button
          type="button"
          className="btn btn-xs btn-outline"
          style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem' }}
          onClick={handleCopy}
        >
          {copied ? '✅ Copied!' : '📋 Copy Code'}
        </button>
      </div>
      <pre style={{ margin: 0, padding: '1rem', overflowX: 'auto', fontSize: '0.88rem', color: '#e2e8f0', fontFamily: 'Consolas, Monaco, monospace' }}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
