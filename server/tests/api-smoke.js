const API_URL = 'http://localhost:5001/api';
const DEMO_EMAIL = 'reporter@taskflow.local';
const DEMO_PASSWORD = 'Password123!';

async function api(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`${method} ${path} failed with ${response.status}: ${payload.message || 'API error'}`);
  }
  return payload;
}

async function runSmokeCheck() {
  try {
    const health = await fetch(`${API_URL}/health`);
    if (!health.ok) {
      throw new Error(`Health check failed with HTTP ${health.status}`);
    }
  } catch (error) {
    if (error.cause?.code === 'ECONNREFUSED' || error.cause?.code === 'ENOTFOUND') {
      console.log('SKIP: TaskFlow API is not reachable at http://localhost:5001/api');
      return;
    }
    throw error;
  }

  const session = await api('/auth/login', {
    method: 'POST',
    body: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  const token = session.token;
  if (!token || session.user?.email !== DEMO_EMAIL) {
    throw new Error('Seeded reporter login returned an invalid session');
  }
  console.log('PASS: seeded reporter login');

  const dashboard = await api('/dashboard/summary', { token });
  if (!dashboard.bugs || !Number.isInteger(dashboard.bugs.total)) {
    throw new Error('Dashboard response is missing bug counts');
  }
  console.log('PASS: dashboard counts');

  const projects = await api('/projects', { token });
  if (!Array.isArray(projects)) throw new Error('Projects endpoint did not return a list');
  console.log(`PASS: projects (${projects.length})`);

  const bugs = await api('/bugs', { token });
  if (!Array.isArray(bugs)) throw new Error('Bugs endpoint did not return a list');
  console.log(`PASS: bugs (${bugs.length})`);

  const status = bugs[0]?.status || 'open';
  const filtered = await api(`/bugs?status=${encodeURIComponent(status)}`, { token });
  if (!filtered.every((bug) => bug.status === status)) {
    throw new Error('Status filter returned a bug with a different status');
  }
  console.log(`PASS: status filter (${status}, ${filtered.length} result(s))`);

  const targetBug = bugs[0];
  if (!targetBug) {
    console.log('SKIP: comment check needs at least one seeded bug');
    return;
  }
  let createdComment;
  try {
    createdComment = await api(`/bugs/${targetBug._id}/comments`, {
      token,
      method: 'POST',
      body: { content: `API smoke check ${Date.now()}` },
    });
    const comments = await api(`/bugs/${targetBug._id}/comments`, { token });
    if (!Array.isArray(comments) || !comments.some((comment) => comment._id === createdComment._id)) {
      throw new Error('Comment was not returned by the comments endpoint');
    }
    console.log('PASS: comments GET/POST');
  } finally {
    if (createdComment?._id) {
      await api(`/comments/${createdComment._id}`, { token, method: 'DELETE' });
    }
  }
}

runSmokeCheck().catch((error) => {
  console.error(`FAIL: ${error.message}`);
  process.exitCode = 1;
});
