require('dotenv').config();

const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Project = require('../src/models/Project');
const Bug = require('../src/models/Bug');
const Comment = require('../src/models/Comment');

const testUri = process.env.MONGO_URI_TEST;
if (!testUri) {
  throw new Error('MONGO_URI_TEST must be configured to run API tests');
}
if (testUri === process.env.MONGO_URI) {
  throw new Error('MONGO_URI_TEST must not be the same database URI as MONGO_URI');
}

const password = 'TestPassword123!';
let admin;
let reporter;
let developer;
let otherDeveloper;
let project;
let adminToken;
let reporterToken;
let developerToken;
let otherDeveloperToken;

async function login(email) {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email, password });
  return response.body.token;
}

beforeAll(async () => {
  await mongoose.connect(testUri);
  await Promise.all([
    Comment.deleteMany({}),
    Bug.deleteMany({}),
    Project.deleteMany({}),
    User.deleteMany({}),
  ]);

  [admin, reporter, developer, otherDeveloper] = await User.create([
    { name: 'Test Admin', email: 'admin@test.local', password, role: 'admin' },
    { name: 'Test Reporter', email: 'reporter@test.local', password, role: 'reporter' },
    { name: 'Test Developer', email: 'developer@test.local', password, role: 'developer' },
    { name: 'Other Developer', email: 'other-developer@test.local', password, role: 'developer' },
  ]);
  project = await Project.create({
    name: 'Test Project',
    owner: admin._id,
    members: [admin._id, reporter._id, developer._id, otherDeveloper._id],
  });

  [adminToken, reporterToken, developerToken, otherDeveloperToken] = await Promise.all([
    login(admin.email),
    login(reporter.email),
    login(developer.email),
    login(otherDeveloper.email),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('TaskFlow API', () => {
  test('logs in with valid credentials and rejects a wrong password', async () => {
    const validLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: reporter.email, password });
    expect(validLogin.status).toBe(200);
    expect(validLogin.body.token).toBeTruthy();
    expect(validLogin.body.user).not.toHaveProperty('password');

    const invalidLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: reporter.email, password: 'wrong-password' });
    expect(invalidLogin.status).toBe(401);
  });

  test('rejects project creation by a reporter and allows an admin', async () => {
    const denied = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${reporterToken}`)
      .send({ name: 'Reporter Project' });
    expect(denied.status).toBe(403);

    const created = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Admin Project' });
    expect(created.status).toBe(201);
    expect(created.body.owner).toBe(String(admin._id));
  });

  test('allows a reporter to report a bug with its selected priority', async () => {
    const created = await request(app)
      .post('/api/bugs')
      .set('Authorization', `Bearer ${reporterToken}`)
      .send({
        title: 'Reporter-created bug',
        description: 'Created for integration coverage.',
        project: String(project._id),
        priority: 'high',
      });

    expect(created.status).toBe(201);
    expect(created.body.priority).toBe('high');
    expect(created.body.status).toBe('open');
    expect(String(created.body.reporter._id)).toBe(String(reporter._id));
  });

  test('allows only the assigned developer or admin to change bug status', async () => {
    const bug = await Bug.create({
      title: 'Assigned status bug',
      description: 'Status permission coverage.',
      project: project._id,
      reporter: reporter._id,
      assignee: developer._id,
    });

    const allowed = await request(app)
      .put(`/api/bugs/${bug._id}`)
      .set('Authorization', `Bearer ${developerToken}`)
      .send({ status: 'in-progress' });
    expect(allowed.status).toBe(200);
    expect(allowed.body.status).toBe('in-progress');

    const denied = await request(app)
      .put(`/api/bugs/${bug._id}`)
      .set('Authorization', `Bearer ${otherDeveloperToken}`)
      .send({ status: 'resolved' });
    expect(denied.status).toBe(403);
  });

  test('filters bugs by exact status', async () => {
    await Bug.create([
      {
        title: 'Open filter result',
        description: 'Should be returned.',
        project: project._id,
        reporter: reporter._id,
        status: 'open',
      },
      {
        title: 'Resolved filter exclusion',
        description: 'Should not be returned.',
        project: project._id,
        reporter: reporter._id,
        status: 'resolved',
      },
    ]);

    const response = await request(app)
      .get('/api/bugs?status=open')
      .set('Authorization', `Bearer ${reporterToken}`);

    expect(response.status).toBe(200);
    expect(response.body.length).toBeGreaterThan(0);
    expect(response.body.every((bug) => bug.status === 'open')).toBe(true);
  });

  test('creates and retrieves comments for project members', async () => {
    const bug = await Bug.create({
      title: 'Commentable bug',
      description: 'Comment route coverage.',
      project: project._id,
      reporter: reporter._id,
    });

    const created = await request(app)
      .post(`/api/bugs/${bug._id}/comments`)
      .set('Authorization', `Bearer ${reporterToken}`)
      .send({ content: 'A project member comment.' });
    expect(created.status).toBe(201);
    expect(created.body.content).toBe('A project member comment.');

    const listed = await request(app)
      .get(`/api/bugs/${bug._id}/comments`)
      .set('Authorization', `Bearer ${developerToken}`);
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(1);
    expect(listed.body[0].content).toBe('A project member comment.');
  });

  test('does not crash when the associated project has no owner', async () => {
    const orphanProject = await Project.collection.insertOne({
      name: 'Ownerless legacy project',
      members: [reporter._id],
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const bug = await Bug.create({
      title: 'Ownerless project comment bug',
      description: 'Legacy data regression coverage.',
      project: orphanProject.insertedId,
      reporter: reporter._id,
    });

    const response = await request(app)
      .get(`/api/bugs/${bug._id}/comments`)
      .set('Authorization', `Bearer ${reporterToken}`);
    expect(response.status).toBe(200);
  });
});
