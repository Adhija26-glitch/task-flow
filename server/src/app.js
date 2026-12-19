const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes'); // 1. Add this require near the top
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Routes section:
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes); // 2. Add this right after authRoutes, BEFORE 404

// 404 handler (must come AFTER all valid routes)
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});


app.use(errorHandler);

module.exports = app;