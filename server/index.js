import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { initDB } from './db.js';
import { initAI } from './ai.js';
import resumeRouter from './resume.js';
import jobsRouter from './jobs.js';
import emailRouter from './email.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use(express.static(join(__dirname, '..', 'public')));

// API Routes
app.use('/api/resume', resumeRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/email', emailRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// Start server
async function start() {
  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║          🚀 JobPilot AI Agent                ║');
  console.log('║   Resume Builder • Auto-Apply • Cold Email   ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log('');

  await initDB();
  console.log('✅ Database initialized');

  initAI();

  app.listen(PORT, () => {
    console.log('');
    console.log(`🌐 Dashboard: http://localhost:${PORT}`);
    console.log(`📡 API:       http://localhost:${PORT}/api`);
    console.log('');
  });
}

start().catch(console.error);
