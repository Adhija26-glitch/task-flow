require('dotenv').config();
const mongoose = require('mongoose');

const User = require('./models/User');
const Project = require('./models/Project');
const Bug = require('./models/Bug');
const Comment = require('./models/Comment');

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required to seed the database');
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected for seeding...');

    await Comment.deleteMany({});
    await Bug.deleteMany({});
    await Project.deleteMany({});
    await User.deleteMany({});

    const [admin, reporter, developer] = await User.create([
      {
        name: 'Admin User',
        email: 'admin@taskflow.local',
        password: 'Password123!',
        role: 'admin',
      },
      {
        name: 'Reporter User',
        email: 'reporter@taskflow.local',
        password: 'Password123!',
        role: 'reporter',
      },
      {
        name: 'Developer User',
        email: 'developer@taskflow.local',
        password: 'Password123!',
        role: 'developer',
      },
    ]);

    const members = [admin._id, reporter._id, developer._id];
    const projects = await Project.create([
      {
        name: 'TaskFlow Web App',
        description: 'Frontend React + Vite bug tracking interface',
        status: 'active',
        owner: admin._id,
        members,
      },
      {
        name: 'TaskFlow API',
        description: 'Express 5 + MongoDB REST backend',
        status: 'active',
        owner: admin._id,
        members,
      },
    ]);

    await Bug.create([
      {
        title: 'Login redirect flashes briefly on refresh',
        description: 'Auth state should finish loading before ProtectedRoute redirects.',
        status: 'open',
        priority: 'medium',
        project: projects[0]._id,
        reporter: reporter._id,
        assignee: developer._id,
      },
      {
        title: 'Health endpoint returns 200 OK',
        description: 'Verify /api/health payload format matches monitoring checks.',
        status: 'resolved',
        priority: 'low',
        project: projects[1]._id,
        reporter: reporter._id,
        assignee: developer._id,
      },
    ]);

    const counts = {
      users: await User.countDocuments(),
      projects: await Project.countDocuments(),
      bugs: await Bug.countDocuments(),
      comments: await Comment.countDocuments(),
    };
    console.log('Seed completed successfully.');
    console.log(`Counts: ${JSON.stringify(counts)}`);
    console.log('Admin login:     admin@taskflow.local / Password123!');
    console.log('Reporter login:  reporter@taskflow.local / Password123!');
    console.log('Developer login: developer@taskflow.local / Password123!');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
