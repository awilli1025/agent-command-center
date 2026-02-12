// Agent Command Center - Frontend Logic

const POLL_INTERVAL = 3000; // 3 seconds
const agents = new Map();
let selectedAgent = null;

// Get auth token from URL
const urlParams = new URLSearchParams(window.location.search);
const token = urlParams.get('token');

// Agent type icons
const AGENT_ICONS = {
  main: '🧠',
  subagent: '🤖',
  cron: '⏰',
  unknown: '👾'
};

// Agent colors by type
const AGENT_COLORS = {
  main: ['#667eea', '#764ba2'],
  subagent: ['#f093fb', '#f5576c'],
  cron: ['#4facfe', '#00f2fe'],
  unknown: ['#a8a8a8', '#6b6b6b']
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  console.log('🎮 Agent Command Center initialized');
  fetchSessions();
  setInterval(fetchSessions, POLL_INTERVAL);
});

// Fetch sessions from API
async function fetchSessions() {
  try {
    const response = await fetch(`/api/sessions?token=${token}`);
    if (!response.ok) throw new Error('Failed to fetch');
    
    const data = await response.json();
    updateConnectionStatus(true);
    updateAgents(data.sessions || []);
    updateStats(data);
  } catch (error) {
    console.error('Error fetching sessions:', error);
    updateConnectionStatus(false);
  }
}

// Update connection status indicator
function updateConnectionStatus(connected) {
  const dot = document.getElementById('connection-status');
  const text = document.getElementById('last-update');
  
  dot.className = 'status-dot ' + (connected ? 'connected' : 'error');
  text.textContent = connected 
    ? `Last update: ${new Date().toLocaleTimeString()}`
    : 'Connection lost...';
}

// Update agents in the arena
function updateAgents(sessions) {
  const arena = document.getElementById('arena');
  const existingKeys = new Set(agents.keys());
  
  sessions.forEach((session, index) => {
    const key = session.key || session.sessionId;
    existingKeys.delete(key);
    
    if (!agents.has(key)) {
      // Create new agent
      const agent = createAgent(session, index, sessions.length);
      agents.set(key, agent);
      arena.appendChild(agent.element);
    } else {
      // Update existing agent
      updateAgent(agents.get(key), session);
    }
  });
  
  // Remove agents that no longer exist
  existingKeys.forEach(key => {
    const agent = agents.get(key);
    if (agent) {
      agent.element.remove();
      agents.delete(key);
    }
  });
}

// Create a new agent element
function createAgent(session, index, total) {
  const type = getAgentType(session.key);
  const colors = AGENT_COLORS[type] || AGENT_COLORS.unknown;
  
  const element = document.createElement('div');
  element.className = 'agent idle';
  element.innerHTML = `
    <div class="speech-bubble" style="display: none;"></div>
    <div class="agent-body" style="background: linear-gradient(135deg, ${colors[0]} 0%, ${colors[1]} 100%);">
      <div class="agent-type">${AGENT_ICONS[type]}</div>
      <div class="agent-eyes">
        <div class="eye"></div>
        <div class="eye"></div>
      </div>
    </div>
    <div class="agent-name">${getAgentName(session)}</div>
    <div class="agent-status">idle</div>
  `;
  
  // Position agent
  const arenaWidth = document.getElementById('arena').offsetWidth;
  const spacing = arenaWidth / (total + 1);
  element.style.left = `${spacing * (index + 1) - 40}px`;
  
  // Add random movement
  startRandomMovement(element);
  
  // Click handler
  element.addEventListener('click', () => selectAgent(session.key, session));
  
  return {
    element,
    session,
    type
  };
}

// Update existing agent
function updateAgent(agent, session) {
  const status = getAgentStatus(session);
  const statusEl = agent.element.querySelector('.agent-status');
  const bubbleEl = agent.element.querySelector('.speech-bubble');
  
  // Update status
  statusEl.textContent = status.text;
  agent.element.className = `agent ${status.state}`;
  
  // Show speech bubble for active work
  if (status.task) {
    bubbleEl.textContent = truncate(status.task, 50);
    bubbleEl.style.display = 'block';
  } else {
    bubbleEl.style.display = 'none';
  }
  
  agent.session = session;
}

// Get agent type from session key
function getAgentType(key) {
  if (!key) return 'unknown';
  if (key.includes(':main:main')) return 'main';
  if (key.includes(':subagent:')) return 'subagent';
  if (key.includes(':cron:')) return 'cron';
  return 'unknown';
}

// Get display name for agent
function getAgentName(session) {
  const key = session.key || '';
  if (key.includes(':main:main')) return 'Xavier';
  if (key.includes(':subagent:')) return 'Worker ' + key.slice(-4);
  if (key.includes(':cron:')) {
    // Try to get cron name
    return session.name || 'Cron ' + key.slice(-4);
  }
  return 'Agent';
}

// Get agent status
function getAgentStatus(session) {
  const lastMessage = session.messages?.[0];
  const updatedAt = session.updatedAt;
  const now = Date.now();
  const idleThreshold = 60000; // 1 minute
  
  // Check if recently active
  const isRecent = updatedAt && (now - updatedAt) < idleThreshold;
  
  if (!isRecent) {
    return { state: 'sleeping', text: 'zzz...', task: null };
  }
  
  // Check last message for activity
  if (lastMessage?.content) {
    const content = typeof lastMessage.content === 'string' 
      ? lastMessage.content 
      : lastMessage.content[0]?.text || '';
    
    if (content.includes('HEARTBEAT_OK') || content.includes('NO_REPLY')) {
      return { state: 'idle', text: 'idle', task: null };
    }
    
    return { 
      state: 'working', 
      text: 'working...', 
      task: truncate(content, 100)
    };
  }
  
  return { state: 'idle', text: 'ready', task: null };
}

// Start random movement for an agent
function startRandomMovement(element) {
  const move = () => {
    const arena = document.getElementById('arena');
    const maxX = arena.offsetWidth - 100;
    const currentLeft = parseInt(element.style.left) || 0;
    
    // Random new position (not too far from current)
    const delta = (Math.random() - 0.5) * 100;
    const newLeft = Math.max(20, Math.min(maxX, currentLeft + delta));
    
    element.classList.add('moving');
    element.style.left = `${newLeft}px`;
    
    setTimeout(() => {
      element.classList.remove('moving');
    }, 1000);
  };
  
  // Move occasionally
  setInterval(() => {
    if (Math.random() > 0.7) move();
  }, 5000);
}

// Select an agent
function selectAgent(key, session) {
  // Deselect previous
  document.querySelectorAll('.agent.selected').forEach(el => {
    el.classList.remove('selected');
  });
  
  // Select new
  const agent = agents.get(key);
  if (agent) {
    agent.element.classList.add('selected');
    selectedAgent = key;
    showAgentDetails(session);
  }
}

// Show agent details panel
function showAgentDetails(session) {
  const content = document.getElementById('details-content');
  const type = getAgentType(session.key);
  
  content.innerHTML = `
    <div class="stat-row">
      <span class="stat-label">Name</span>
      <span class="stat-value">${getAgentName(session)}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Type</span>
      <span class="stat-value">${type} ${AGENT_ICONS[type]}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Model</span>
      <span class="stat-value">${session.model || 'unknown'}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Tokens</span>
      <span class="stat-value">${formatNumber(session.totalTokens || 0)}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Context</span>
      <span class="stat-value">${Math.round((session.totalTokens || 0) / (session.contextTokens || 200000) * 100)}%</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Last Active</span>
      <span class="stat-value">${formatTime(session.updatedAt)}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Channel</span>
      <span class="stat-value">${session.channel || 'N/A'}</span>
    </div>
  `;
}

// Update stats panel
function updateStats(data) {
  const content = document.getElementById('stats-content');
  const sessions = data.sessions || [];
  
  const mainSessions = sessions.filter(s => getAgentType(s.key) === 'main').length;
  const subagents = sessions.filter(s => getAgentType(s.key) === 'subagent').length;
  const crons = sessions.filter(s => getAgentType(s.key) === 'cron').length;
  const totalTokens = sessions.reduce((sum, s) => sum + (s.totalTokens || 0), 0);
  
  content.innerHTML = `
    <div class="stat-row">
      <span class="stat-label">Total Agents</span>
      <span class="stat-value">${sessions.length}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">🧠 Main</span>
      <span class="stat-value">${mainSessions}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">🤖 Subagents</span>
      <span class="stat-value">${subagents}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">⏰ Crons</span>
      <span class="stat-value">${crons}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Total Tokens</span>
      <span class="stat-value">${formatNumber(totalTokens)}</span>
    </div>
  `;
}

// Utility: Truncate string
function truncate(str, len) {
  if (!str) return '';
  return str.length > len ? str.slice(0, len) + '...' : str;
}

// Utility: Format number
function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

// Utility: Format time
function formatTime(timestamp) {
  if (!timestamp) return 'N/A';
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
  if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
  return date.toLocaleDateString();
}
