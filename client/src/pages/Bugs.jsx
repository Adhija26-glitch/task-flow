import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTIONS = ['open', 'in-progress', 'resolved', 'closed'];
const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'];

export default function Bugs() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [bugs, setBugs] = useState([]);
  const [selectedBug, setSelectedBug] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [priority, setPriority] = useState('medium');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadInitial() {
    setLoading(true);
    setError('');
    try {
      const [projData, bugData] = await Promise.all([
        api.get('/projects'),
        api.get('/bugs'),
      ]);
      const projList = Array.isArray(projData) ? projData : projData?.projects || [];
      const bugList = Array.isArray(bugData) ? bugData : bugData?.bugs || [];
      setProjects(projList);
      setBugs(bugList);
      if (projList[0]) setProjectId(projList[0]._id || projList[0].id);
    } catch (err) {
      setError(err.message || 'Failed to load bugs.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAssignmentChange(bugId, assignee) {
    setError('');
    try {
      await api.put(`/bugs/${bugId}`, { assignee: assignee || null });
      await loadFilteredBugs();
    } catch (err) {
      setError(err.message || 'Could not assign bug.');
    }
  }

  async function loadFilteredBugs() {
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (priorityFilter) params.set('priority', priorityFilter);
      if (search.trim()) params.set('search', search.trim());
      const query = params.toString() ? `?${params.toString()}` : '';
      const bugData = await api.get(`/bugs${query}`);
      setBugs(Array.isArray(bugData) ? bugData : bugData?.bugs || []);
    } catch (err) {
      setError(err.message || 'Failed to filter bugs.');
    }
  }

  useEffect(() => {
    loadInitial();
  }, []);

  async function openBugDetail(bug) {
    const id = bug._id || bug.id;
    setSelectedBug(bug);
    setCommentText('');
    try {
      const data = await api.get(`/bugs/${id}/comments`);
      setComments(Array.isArray(data) ? data : data?.comments || []);
    } catch {
      setComments([]);
    }
  }

  async function handleCreateBug(e) {
    e.preventDefault();
    if (!title.trim() || !projectId) return;
    setError('');
    try {
      await api.post('/bugs', {
        title: title.trim(),
        description: description.trim() || 'Reported from TaskFlow UI.',
        project: projectId,
        priority,
      });
      setTitle('');
      setDescription('');
      await loadFilteredBugs();
    } catch (err) {
      setError(err.message || 'Could not report bug.');
    }
  }

  async function handleStatusChange(bugId, nextStatus) {
    setError('');
    try {
      await api.put(`/bugs/${bugId}`, { status: nextStatus });
      await loadFilteredBugs();
      if (selectedBug && (selectedBug._id || selectedBug.id) === bugId) {
        setSelectedBug((prev) => ({ ...prev, status: nextStatus }));
      }
    } catch (err) {
      setError(err.message || 'Could not update status.');
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!selectedBug || !commentText.trim()) return;
    const id = selectedBug._id || selectedBug.id;
    try {
      await api.post(`/bugs/${id}/comments`, { content: commentText.trim() });
      setCommentText('');
      const data = await api.get(`/bugs/${id}/comments`);
      setComments(Array.isArray(data) ? data : data?.comments || []);
    } catch (err) {
      setError(err.message || 'Could not add comment.');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: '0 0 4px', fontSize: 24 }}>Bugs</h1>
        <p style={{ margin: 0, color: 'var(--muted)' }}>
          Filter issues, report new bugs, change status, and post comments.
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

      <form onSubmit={handleCreateBug} className="card" style={{ padding: 18 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 10,
            alignItems: 'end',
          }}
        >
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="bug-title">Title</label>
            <input
              id="bug-title"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Login button unresponsive"
              required
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="bug-project">Project</label>
            <select
              id="bug-project"
              className="select"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              {projects.map((p) => {
                const id = p._id || p.id;
                return (
                  <option key={id} value={id}>
                    {p.name}
                  </option>
                );
              })}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="bug-priority">Priority</label>
            <select
              id="bug-priority"
              className="select"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="bug-desc">Description</label>
            <input
              id="bug-desc"
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Steps to reproduce"
            />
          </div>
          <button className="btn-primary" type="submit">
            Report bug
          </button>
        </div>
      </form>

      <div
        className="card"
        style={{
          padding: 14,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          alignItems: 'center',
        }}
      >
        <input
          className="input"
          style={{ maxWidth: 260 }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title or description..."
        />
        <select
          className="select"
          style={{ maxWidth: 170 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          className="select"
          style={{ maxWidth: 170 }}
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="">All priorities</option>
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn-primary"
          style={{ width: 'auto', padding: '0 16px' }}
          onClick={loadFilteredBugs}
        >
          Apply filters
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 20, color: 'var(--muted)' }}>Loading bugs...</div>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {bugs.map((bug) => {
            const id = bug._id || bug.id;
            return (
              <div
                key={id}
                className="card"
                style={{
                  padding: 16,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ cursor: 'pointer' }} onClick={() => openBugDetail(bug)}>
                  <div style={{ fontWeight: 600 }}>{bug.title}</div>
                  <div className="mono" style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                    {bug.project?.name || 'Project'} · {bug.priority} · {bug.status}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {user?.role === 'admin' && (
                    <select
                      className="select"
                      style={{ width: 170, height: 34 }}
                      value={bug.assignee?._id || ''}
                      aria-label={`Assign ${bug.title}`}
                      onChange={(e) => handleAssignmentChange(id, e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {(bug.project?.members || [])
                        .filter((member) => member.role === 'developer')
                        .map((member) => (
                          <option key={member._id} value={member._id}>
                            {member.name}
                          </option>
                        ))}
                    </select>
                  )}
                  {(user?.role === 'admin' ||
                    (user?.role === 'developer' && bug.assignee?._id === user.id)) && (
                    <select
                      className="select"
                      style={{ width: 145, height: 34 }}
                      value={bug.status}
                      onChange={(e) => handleStatusChange(id, e.target.value)}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => openBugDetail(bug)}
                    style={{
                      height: 34,
                      padding: '0 12px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-strong)',
                      background: 'var(--surface)',
                      cursor: 'pointer',
                    }}
                  >
                    Comments
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedBug && (
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>{selectedBug.title}</h2>
            <button
              type="button"
              onClick={() => setSelectedBug(null)}
              style={{
                border: '1px solid var(--border-strong)',
                background: 'var(--surface)',
                borderRadius: 'var(--radius-sm)',
                padding: '4px 10px',
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
          <p style={{ color: 'var(--muted)', marginTop: 8 }}>{selectedBug.description}</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '14px 0' }}>
            {comments.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>No comments yet.</div>
            ) : (
              comments.map((c) => (
                <div
                  key={c._id || c.id}
                  style={{
                    padding: 10,
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ fontSize: 13 }}>{c.content}</div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                    {c.author?.name || 'User'}
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddComment} style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
            />
            <button className="btn-primary" type="submit" style={{ width: 'auto', padding: '0 16px' }}>
              Post
            </button>
          </form>
        </div>
      )}
    </div>
  );
}