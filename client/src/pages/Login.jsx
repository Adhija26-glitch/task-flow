import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TaskFlowLogo from '../components/TaskFlowLogo';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-brand-panel">
        <TaskFlowLogo />
        <div style={{ maxWidth: 420 }}>
          <h1 style={{ fontSize: 28, lineHeight: 1.2, margin: '0 0 12px' }}>
            Track bugs, projects, and releases without the clutter.
          </h1>
          <p style={{ color: 'var(--muted)', margin: 0 }}>
            A clean, role-aware bug tracker built for developers, reporters, and admins.
          </p>
        </div>
        <div className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
          task-flow / workspace
        </div>
      </div>

      <div className="auth-form-pane">
        <div className="card" style={{ width: '100%', maxWidth: 400, padding: 28 }}>
          <div style={{ marginBottom: 20 }}>
            <TaskFlowLogo />
            <h2 style={{ fontSize: 20, margin: '16px 0 4px' }}>Sign in</h2>
            <p style={{ color: 'var(--muted)', margin: 0, fontSize: 13 }}>
              Enter your credentials to open your workspace.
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
                padding: '10px 12px',
                fontSize: 13,
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                className="input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  style={{ paddingRight: 64 }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--muted)',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                    padding: '4px 6px',
                  }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button className="btn-primary" type="submit" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p style={{ margin: '18px 0 0', fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>
            No account yet?{' '}
            <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}