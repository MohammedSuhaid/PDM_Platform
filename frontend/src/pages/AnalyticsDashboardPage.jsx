import { useState, useEffect } from 'react';
import api from '../services/api';

export default function AnalyticsDashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await api.get('/analytics/metrics');
      setMetrics(res.data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const [exporting, setExporting] = useState(false);

  const handleExportGDPR = async () => {
    try {
      setExporting(true);
      const res = await api.get('/analytics/export-gdpr', { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `nexusedu-gdpr-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('GDPR export failed:', err);
      alert('Failed to export GDPR data: ' + (err.response?.data?.message || err.message));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>📊 Analytics & GDPR Dashboard</h2>
          <p style={{ color: 'var(--text-muted)' }}>Track learning velocity, tutoring throughput, and export compliance packages</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={handleExportGDPR} disabled={exporting}>
          {exporting ? '⏳ Generating...' : '📥 Export GDPR Data (.json)'}
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading metrics...</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
          <div className="card">
            <h4 style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>Elo Reputation</h4>
            <p style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>⚡ {metrics?.reputation?.elo || 1200}</p>
          </div>

          <div className="card">
            <h4 style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>Sessions Completed</h4>
            <p style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-green)' }}>🎓 {metrics?.completedSessions || 0}</p>
          </div>

          <div className="card">
            <h4 style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>Explanations Authored</h4>
            <p style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-gold)' }}>📝 {metrics?.authoredExplanationsCount || 0}</p>
          </div>

          <div className="card">
            <h4 style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>Token Balance</h4>
            <p style={{ fontSize: '2rem', fontWeight: 800, color: '#f43f5e' }}>🪙 {metrics?.tokenBalance || 0}</p>
          </div>
        </div>
      )}
    </div>
  );
}
