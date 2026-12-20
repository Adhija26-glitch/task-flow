import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Projects() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [projects, setProjects] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function loadProjects() {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/projects');
      setProjects(Array.isArray(data) ? data : data?.projects || []);
    } catch (err) {
      setError(err.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await api.post('/projects', {
        name: name.trim(),
        description: description.trim(),
      });
      setName('');
      setDescription('');
      await loadProjects();
    } catch (err) {
      setError(err.message || 'Could not create project.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    setError('');
    try {
      await api.delete(`/projects/${id}`);
      setProjects((prev) => prev.filter((p) => (p._id || p.id) !== id));
    } catch (err) {
      setError(err.message || 'Could not delete project.');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: '0 0 4px', fontSize: 24 }}>Projects</h1>
        <p style={{ margin: 0, color: 'var(--muted)' }}>
          {isAdmin
            ? 'Create or delete projects. Deleting a project cascades to its bugs and comments.'
            : 'Browse active projects.'}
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

      {isAdmin && (
        <form onSubmit={handleCreate} className="card" style={{ padding: 18 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 12,
              alignItems: 'end',
            }}
          >
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="proj-name">Project name</label>
              <input
                id="proj-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Customer Portal"
                required
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="proj-desc">Description</label>
              <input
                id="proj-desc"
                className="input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short scope summary"
              />
            </div>
            <button className="btn-primary" type="submit" disabled={submitting} style={{ width: 'auto', padding: '0 18px' }}>
              {submitting ? 'Creating...' : 'Create project'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="card" style={{ padding: 20, color: 'var(--muted)' }}>Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="card" style={{ padding: 20, color: 'var(--muted)' }}>No projects yet.</div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {projects.map((project) => {
            const id = project._id || project.id;
            return (
              <div
                key={id}
                className="card"
                style={{
                  padding: 18,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 16 }}>{project.name}</div>
                  {project.description && (
                    <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
                      {project.description}
                    </div>
                  )}
                  <div className="mono" style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>
                    Owner: {project.owner?.name || 'Admin'}
                  </div>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleDelete(id)}
                    style={{
                      height: 34,
                      padding: '0 12px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid #FECACA',
                      background: 'var(--danger-soft)',
                      color: 'var(--danger)',
                      fontSize: 13,
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}