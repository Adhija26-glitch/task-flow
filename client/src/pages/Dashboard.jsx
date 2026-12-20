import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await api.get('/dashboard/summary');
        if (active) setSummary(data);
      } catch (err) {
        if (active) setError(err.message || 'Could not load dashboard summary.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const stats = [
    { label: 'Total Bugs', value: summary?.bugs?.total ?? 0 },
    { label: 'Open', value: summary?.bugs?.open ?? 0 },
    { label: 'In Progress', value: summary?.bugs?.inProgress ?? 0 },
    { label: 'Resolved', value: summary?.bugs?.resolved ?? 0 },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: '0 0 4px', fontSize: 24 }}>Dashboard</h1>
        <p style={{ margin: 0, color: 'var(--muted)' }}>
          Live snapshot of projects and issue status.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            background: 'var(--danger-soft)',
            color: 'var(--danger)',
            border: '1px solid #FECACA',
            borderRadius: 'var(--radius-sm)',
            padding: '10px 14px',
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: 24, color: 'var(--muted)' }}>
          Loading summary...
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
          }}
        >
          {stats.map((item) => (
            <div key={item.label} className="card" style={{ padding: 18 }}>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>
                {item.label}
              </div>
              <div className="mono" style={{ fontSize: 26, fontWeight: 600 }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}