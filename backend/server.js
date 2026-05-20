require('dotenv').config();
const express = require('express');
const cors = require('cors');

const flowRoutes       = require('./routes/flowRoutes');
const agentRoutes      = require('./routes/agentRoutes');
const scheduleRoutes   = require('./routes/scheduleRoutes');
const estimationRoutes = require('./routes/estimationRoutes');

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/flows',      flowRoutes);
app.use('/api/agent',      agentRoutes);
app.use('/api/schedule',   scheduleRoutes);
app.use('/api/estimation', estimationRoutes);

// ── Health ────────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    status : 'ok',
    version: '2.0.0',
    model  : process.env.OPENROUTER_MODEL || 'mistralai/mistral-7b-instruct:free',
    ts     : new Date().toISOString(),
  });
});

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err.message);
  res.status(500).json({ error: err.message });
});

app.listen(PORT, () =>
  console.log(`\n⚡ FlowMind AI backend running → http://localhost:${PORT}\n`)
);

module.exports = app;
