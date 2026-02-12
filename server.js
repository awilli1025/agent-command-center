const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3333;

// Auth token - change this!
const AUTH_TOKEN = process.env.AUTH_TOKEN || 'xavier-secret-2026';

// OpenClaw Gateway URL (local by default)
const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:4440';

app.use(cors());
app.use(express.json());

// Auth middleware
const checkAuth = (req, res, next) => {
  const token = req.query.token || req.headers['x-auth-token'];
  if (token !== AUTH_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

// Serve static files (but require auth)
app.use('/app', checkAuth, express.static(path.join(__dirname, 'public')));

// Redirect root to app with token prompt
app.get('/', (req, res) => {
  if (req.query.token === AUTH_TOKEN) {
    res.redirect(`/app?token=${AUTH_TOKEN}`);
  } else {
    res.send(`
      <html>
        <head><title>Agent Command Center</title></head>
        <body style="font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; background: #1a1a2e;">
          <div style="text-align: center; color: white;">
            <h1>🎮 Agent Command Center</h1>
            <form method="GET">
              <input type="password" name="token" placeholder="Enter access token" style="padding: 10px; font-size: 16px; border-radius: 5px; border: none;">
              <button type="submit" style="padding: 10px 20px; font-size: 16px; background: #e94560; color: white; border: none; border-radius: 5px; cursor: pointer; margin-left: 10px;">Enter</button>
            </form>
          </div>
        </body>
      </html>
    `);
  }
});

// API: Get sessions status
app.get('/api/sessions', checkAuth, async (req, res) => {
  try {
    const response = await fetch(`${GATEWAY_URL}/api/sessions?limit=20&messageLimit=1`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch sessions', details: error.message });
  }
});

// API: Get cron jobs
app.get('/api/crons', checkAuth, async (req, res) => {
  try {
    const response = await fetch(`${GATEWAY_URL}/api/cron`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch crons', details: error.message });
  }
});

// API: Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🎮 Agent Command Center running on http://localhost:${PORT}`);
  console.log(`🔑 Access with token: ${AUTH_TOKEN}`);
});
