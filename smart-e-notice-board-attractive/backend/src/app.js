const express = require('express');
const cors = require('cors');
const path = require('path');

// Route imports
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const noticeRoutes = require('./routes/noticeRoutes');
const aiRoutes = require('./routes/aiRoutes');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static uploads
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/ai', aiRoutes);

// Base route test
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the AI-Powered Smart E-Notice Board API!' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ 
    message: err.message || 'An unexpected error occurred on the server' 
  });
});

module.exports = app;
