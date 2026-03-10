// DOM Elements
const screens = {
  instructions: document.getElementById('instructions-screen'),
  game: document.getElementById('game-screen')
};

const btns = {
  start: document.getElementById('start-btn'),
  rules: document.getElementById('instructions-btn'),
  reset: document.getElementById('reset-btn'),
  overlayReset: document.getElementById('overlay-reset'),
  
  turnLeft: document.getElementById('btn-turn-left'),
  forward: document.getElementById('btn-forward'),
  turnRight: document.getElementById('btn-turn-right'),
  grab: document.getElementById('btn-grab'),
  shoot: document.getElementById('btn-shoot'),
  climb: document.getElementById('btn-climb'),
  reveal: document.getElementById('btn-reveal')
};

const ui = {
  grid: document.getElementById('grid'),
  agentPos: document.getElementById('agent-pos'),
  agentFacing: document.getElementById('agent-facing'),
  score: document.getElementById('game-score'),
  arrows: document.getElementById('arrow-count'),
  perceptPanel: document.getElementById('percept-panel'),
  logPanel: document.getElementById('log-panel'),
  overlay: document.getElementById('overlay'),
  overlayIcon: document.getElementById('overlay-icon'),
  overlayTitle: document.getElementById('overlay-title'),
  overlayMsg: document.getElementById('overlay-msg'),
  overlayScore: document.getElementById('overlay-score')
};

// Game State
const SIZE = 4;
const DIRS = ['up', 'right', 'down', 'left'];

let state = {
  agent: { x: 1, y: 1 },
  facingIndex: 1, // 1 = 'right'
  wumpus: { x: 0, y: 0 },
  gold: { x: 0, y: 0 },
  pits: [],
  visited: new Set(),
  
  score: 0,
  arrows: 1,
  hasGold: false,
  wumpusAlive: true,
  revealed: false,
  gameOver: false,
  
  // Transient percept triggers
  lastBump: false,
  screamHeard: false
};

// Initial Setup
function initApp() {
  btns.start.addEventListener('click', () => switchScreen('game', true));
  btns.rules.addEventListener('click', () => switchScreen('instructions'));
  btns.reset.addEventListener('click', () => startNewGame());
  btns.overlayReset.addEventListener('click', () => {
    ui.overlay.classList.add('hidden');
    startNewGame();
  });

  // Action listeners
  btns.turnLeft.addEventListener('click', () => actionTurn(-1));
  btns.turnRight.addEventListener('click', () => actionTurn(1));
  btns.forward.addEventListener('click', actionForward);
  btns.grab.addEventListener('click', actionGrab);
  btns.shoot.addEventListener('click', actionShoot);
  btns.climb.addEventListener('click', actionClimb);
  btns.reveal.addEventListener('click', actionReveal);

  // Show instructions initially
  switchScreen('instructions');
}

function switchScreen(screenName, initGame = false) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[screenName].classList.add('active');
  if (initGame) {
    startNewGame();
  }
}

// Coordinate Utils
function coordsEqual(c1, c2) {
  return c1.x === c2.x && c1.y === c2.y;
}

function getAvailableCells() {
  let cells = [];
  for (let y = 1; y <= SIZE; y++) {
    for (let x = 1; x <= SIZE; x++) {
      if (x === 1 && y === 1) continue; // (1,1) is empty
      cells.push({ x, y });
    }
  }
  return cells;
}

// Game Loop
function startNewGame() {
  ui.logPanel.innerHTML = ''; // clear logs
  
  state.agent = { x: 1, y: 1 };
  state.facingIndex = 1; // right
  state.visited = new Set(['1,1']);
  
  state.score = 0;
  state.arrows = 1;
  state.hasGold = false;
  state.wumpusAlive = true;
  state.revealed = false;
  state.gameOver = false;
  state.lastBump = false;
  state.screamHeard = false;
  state.pits = [];

  // Distribute entities randomly
  let available = getAvailableCells();
  available.sort(() => Math.random() - 0.5);

  state.wumpus = available.pop();
  state.gold = available.pop();
  state.pits.push(available.pop());
  state.pits.push(available.pop());

  addLog(`Game started. Agent at (1,1) facing RIGHT.`, 'info');
  updateUI();
}

// --- ACTIONS ---

function actionTurn(dir) {
  if (state.gameOver) return;
  state.score -= 1;
  
  state.facingIndex = (state.facingIndex + dir + 4) % 4;
  
  // reset transients
  state.lastBump = false;
  state.screamHeard = false;
  
  addLog(`Turned ${dir === 1 ? 'Right' : 'Left'}. Now facing ${DIRS[state.facingIndex].toUpperCase()}`, 'info');
  updateUI();
}

function actionForward() {
  if (state.gameOver) return;
  state.score -= 1;
  state.lastBump = false;
  state.screamHeard = false;

  let nx = state.agent.x;
  let ny = state.agent.y;
  let fDir = DIRS[state.facingIndex];

  if (fDir === 'up') ny++;
  if (fDir === 'down') ny--;
  if (fDir === 'left') nx--;
  if (fDir === 'right') nx++;

  // Check bounds
  if (nx < 1 || nx > SIZE || ny < 1 || ny > SIZE) {
    state.lastBump = true;
    addLog(`Walked into wall (Bump!).`, 'warn');
  } else {
    state.agent.x = nx;
    state.agent.y = ny;
    state.visited.add(`${nx},${ny}`);
    addLog(`Moved Forward to (${nx}, ${ny}).`, 'info');
  }

  updateUI();
  checkCellDeath();
}

function actionGrab() {
  if (state.gameOver) return;
  state.score -= 1;
  state.lastBump = false;
  state.screamHeard = false;

  if (coordsEqual(state.agent, state.gold) && !state.hasGold) {
    state.hasGold = true;
    // Removing gold visually logic is handled by moving state.gold out of bounds
    state.gold = { x: -1, y: -1 }; 
    addLog(`Grabbed the Gold!`, 'success');
  } else {
    addLog(`Grabbed nothing.`, 'info');
  }
  
  updateUI();
}

function actionShoot() {
  if (state.gameOver) return;
  state.lastBump = false;
  state.screamHeard = false;
  
  if (state.arrows <= 0) {
    addLog(`No arrows left to shoot!`, 'warn');
    updateUI();
    return;
  }
  
  state.score -= 10;
  state.arrows = 0;
  
  // Check Line of sight
  let hit = false;
  let ax = state.agent.x;
  let ay = state.agent.y;
  let wx = state.wumpus.x;
  let wy = state.wumpus.y;
  let fDir = DIRS[state.facingIndex];
  
  if (state.wumpusAlive) {
    if (fDir === 'up' && ax === wx && wy > ay) hit = true;
    if (fDir === 'down' && ax === wx && wy < ay) hit = true;
    if (fDir === 'right' && ay === wy && wx > ax) hit = true;
    if (fDir === 'left' && ay === wy && wx < ax) hit = true;
  }

  if (hit) {
    state.wumpusAlive = false;
    state.screamHeard = true;
    addLog(`Arrow hit! The Wumpus is dead.`, 'success');
  } else {
    addLog(`Arrow missed!`, 'info');
  }

  updateUI();
}

function actionClimb() {
  if (state.gameOver) return;
  state.score -= 1;
  state.lastBump = false;
  state.screamHeard = false;
  
  if (state.agent.x === 1 && state.agent.y === 1) {
    addLog(`Climbed out of the cave.`, 'info');
    if (state.hasGold) {
      state.score += 1000;
      endGame(true, '🏆 You Escaped with the Gold!', 'A legendary haul.');
    } else {
      endGame(true, '🚶 You Left Empty Handed', 'You escaped, but without the gold.');
    }
  } else {
    addLog(`Must be at (1,1) to climb out!`, 'warn');
  }
  updateUI();
}

function actionReveal() {
  if (state.gameOver) return;
  state.revealed = true;
  addLog(`World Revealed.`, 'warn');
  updateUI();
}

// Logic Checks
function isAdjacent(c1, c2) {
  const dx = Math.abs(c1.x - c2.x);
  const dy = Math.abs(c1.y - c2.y);
  return (dx === 1 && dy === 0) || (dx === 0 && dy === 1);
}

function checkCellDeath() {
  let p = state.agent;
  
  if (state.wumpusAlive && coordsEqual(p, state.wumpus)) {
    state.score -= 1000;
    endGame(false, '👹 Eaten by the Wumpus!', 'You walked into the monster\'s room.');
    return;
  }
  
  const inPit = state.pits.some(pit => coordsEqual(p, pit));
  if (inPit) {
    state.score -= 1000;
    endGame(false, '🕳 Fell into a Pit!', 'A bottomless abyss claims another agent.');
    return;
  }
}

function getExactPercepts() {
  let percepts = [];
  
  if (state.wumpusAlive && isAdjacent(state.agent, state.wumpus)) percepts.push('Stench detected!');
  
  let nearPit = false;
  state.pits.forEach(p => { if (isAdjacent(state.agent, p)) nearPit = true; });
  if (nearPit) percepts.push('Breeze detected!');

  if (coordsEqual(state.agent, state.gold)) percepts.push('Glitter detected!');

  if (state.lastBump) percepts.push('Bump detected!');
  if (state.screamHeard) percepts.push('Scream heard!');
  
  return percepts;
}

function endGame(win, title, msg) {
  state.gameOver = true;
  state.revealed = true; // Auto-reveal on end
  
  ui.overlayTitle.textContent = title;
  ui.overlayMsg.textContent = msg;
  ui.overlayIcon.textContent = win ? (state.hasGold ? '🏆' : '👍') : '💀';
  ui.overlayScore.textContent = state.score;
  ui.overlayScore.style.color = win ? 'var(--color-glitter)' : 'var(--color-death)';
  
  updateUI();
  setTimeout(() => {
    ui.overlay.classList.remove('hidden');
  }, 600);
}

// Rendering
function updateUI() {
  renderGrid();
  
  ui.agentPos.textContent = `(${state.agent.x}, ${state.agent.y})`;
  ui.agentFacing.textContent = DIRS[state.facingIndex];
  ui.score.textContent = state.score;
  ui.arrows.textContent = state.arrows;
  
  const percepts = getExactPercepts();
  renderPercepts(percepts);
}

function renderGrid() {
  ui.grid.innerHTML = '';
  // Grid goes from y=4 (top) down to y=1 (bottom)
  for (let y = SIZE; y >= 1; y--) {
    for (let x = 1; x <= SIZE; x++) {
      let cellDiv = document.createElement('div');
      cellDiv.classList.add('cell');
      
      let key = `${x},${y}`;
      let isVisited = state.visited.has(key);
      let isRevealed = isVisited || state.revealed;
      
      if (isRevealed) {
        cellDiv.classList.add('revealed-true');
      } else {
        cellDiv.classList.add('hidden-cell');
      }

      // Add agent
      if (coordsEqual({x,y}, state.agent)) {
        cellDiv.classList.add('active-agent');
        let fDir = DIRS[state.facingIndex];
        cellDiv.innerHTML += `<div class="entity agent-entity facing-${fDir}">➤</div>`;
      }
      
      // Add other entities
      if (state.wumpusAlive && coordsEqual({x,y}, state.wumpus)) {
        cellDiv.innerHTML += `<div class="entity" style="font-size: 1.5rem">👹</div>`;
      } else if (coordsEqual({x,y}, state.gold)) {
        cellDiv.innerHTML += `<div class="entity" style="font-size: 1.5rem">🪙</div>`;
      } else if (state.pits.some(p => coordsEqual(p, {x,y}))) {
        cellDiv.innerHTML += `<div class="entity" style="font-size: 1.5rem">🕳</div>`;
      }

      ui.grid.appendChild(cellDiv);
    }
  }
}

function renderPercepts(percepts) {
  ui.perceptPanel.innerHTML = '';
  if (percepts.length === 0) {
    ui.perceptPanel.innerHTML = `
      <div class="percept-row">
        <span class="badge safe">None</span>
      </div>`;
    return;
  }

  percepts.forEach(p => {
    let tagClass = "safe";
    if (p.includes('Stench')) tagClass = "stench";
    if (p.includes('Breeze')) tagClass = "breeze";
    if (p.includes('Glitter')) tagClass = "glitter";
    if (p.includes('Bump') || p.includes('Scream')) tagClass = "alert";
    
    ui.perceptPanel.innerHTML += `
      <div class="percept-row">
        <span class="badge ${tagClass}">${p}</span>
      </div>`;
  });
}

function addLog(msg, type='info') {
  const el = document.createElement('div');
  el.className = `log-entry log-${type}`;
  el.textContent = `> ${msg}`;
  ui.logPanel.prepend(el); // prepend so newest is on top
}

// Run
window.addEventListener('DOMContentLoaded', initApp);
