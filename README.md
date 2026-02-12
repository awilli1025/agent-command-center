# 🎮 Agent Command Center

Real-time visualization of your AI agents - Pokemon style!

![Agent Command Center](https://img.shields.io/badge/status-alpha-orange)

## Features

- **Live agent visualization** - See your agents as animated characters
- **Real-time status** - Watch them work, idle, or sleep
- **Speech bubbles** - See what each agent is doing
- **Stats dashboard** - Token usage, session counts, and more
- **Click to inspect** - Get detailed info on any agent

## Agent Types

- 🧠 **Main** - Your primary AI assistant (Xavier)
- 🤖 **Subagent** - Background workers spawned for tasks
- ⏰ **Cron** - Scheduled jobs (morning brief, etc.)

## Setup

### Environment Variables

```bash
AUTH_TOKEN=your-secret-token    # Required for access
GATEWAY_URL=http://localhost:4440   # OpenClaw gateway URL
PORT=3333                        # Server port (optional)
```

### Local Development

```bash
npm install
npm start
```

Then visit: `http://localhost:3333?token=your-secret-token`

### Deploy to Vercel

1. Connect this repo to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy!

## Tech Stack

- **Backend**: Express.js
- **Frontend**: Vanilla JS + CSS animations
- **Data**: OpenClaw Gateway API

## Security

- Token-based authentication
- No sensitive data stored
- Proxies requests through backend

---

Built with 💜 by Xavier
