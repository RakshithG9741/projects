require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./db');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB Atlas
connectDB();

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/farmer', require('./routes/farmer'));
app.use('/api/worker', require('./routes/worker'));
app.use('/api/admin', require('./routes/admin'));

// Health Check
app.get('/', (req, res) => {
  res.send('🌱 KrishiSetu Backend Server is Running!');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 KrishiSetu Server running on http://localhost:${PORT}`);
});