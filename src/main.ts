import './styles.css';
import {
  Direction,
  MultiplayerGame,
  SNAKE_PALETTE,
  SnakePlayer,
  createMultiplayerGame,
  setSnakeDirection,
  stepMultiplayer,
} from './engine';
import { getHighScore, setHighScore } from './storage';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const highScoreEl = document.getElementById('high-score')!;
const scoreboardEl = document.getElementById('scoreboard')!;
const lobbyLegendEl = document.getElementById('lobby-legend')!;
const finalStandingsEl = document.getElementById('final-standings')!;
const winnerTitleEl = document.getElementById('winner-title')!;
const winnerSubtitleEl = document.getElementById('winner-subtitle')!;

const overlayLobby = document.getElementById('overlay-lobby')!;
const overlayPause = document.getElementById('overlay-pause')!;
const overlayGameOver = document.getElementById('overlay-gameover')!;

const optHumans = document.getElementById('opt-humans') as HTMLSelectElement;
const optBots = document.getElementById('opt-bots') as HTMLSelectElement;
const optSpeed = document.getElementById('opt-speed') as HTMLSelectElement;
const optWalls = document.getElementById('opt-walls') as HTMLSelectElement;

const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
const btnLobby = document.getElementById('btn-lobby') as HTMLButtonElement;
const btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
const btnPauseLobby = document.getElementById('btn-pause-lobby') as HTMLButtonElement;
const btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;
const btnOverLobby = document.getElementById('btn-over-lobby') as HTMLButtonElement;

const PLAYER_KEY_BINDINGS: Record<string, { snakeId: string; dir: Direction }> = {
  // Player 1: WASD
  w: { snakeId: 'p1', dir: Direction.Up },
  s: { snakeId: 'p1', dir: Direction.Down },
  a: { snakeId: 'p1', dir: Direction.Left },
  d: { snakeId: 'p1', dir: Direction.Right },
  // Player 2: Arrow keys
  ArrowUp: { snakeId: 'p2', dir: Direction.Up },
  ArrowDown: { snakeId: 'p2', dir: Direction.Down },
  ArrowLeft: { snakeId: 'p2', dir: Direction.Left },
  ArrowRight: { snakeId: 'p2', dir: Direction.Right },
  // Player 3: IJKL
  i: { snakeId: 'p3', dir: Direction.Up },
  k: { snakeId: 'p3', dir: Direction.Down },
  j: { snakeId: 'p3', dir: Direction.Left },
  l: { snakeId: 'p3', dir: Direction.Right },
  // Player 4: TFGH
  t: { snakeId: 'p4', dir: Direction.Up },
  g: { snakeId: 'p4', dir: Direction.Down },
  f: { snakeId: 'p4', dir: Direction.Left },
  h: { snakeId: 'p4', dir: Direction.Right },
};

const PLAYER_LABELS = ['P1 (WASD)', 'P2 (Arrows)', 'P3 (IJKL)', 'P4 (TFGH)'];

let game: MultiplayerGame | null = null;
let tickTimerId: number | null = null;
let paused = false;

function stopLoop(): void {
  if (tickTimerId !== null) {
    window.clearTimeout(tickTimerId);
    tickTimerId = null;
  }
}

function updateHighScoreDisplay(): void {
  highScoreEl.textContent = String(getHighScore());
}

function renderLegend(): void {
  const humans = Number(optHumans.value);
  const maxBots = Math.max(0, SNAKE_PALETTE.length - humans);
  const bots = Math.min(Number(optBots.value), maxBots);
  const chips: string[] = [];

  for (let i = 0; i < humans; i++) {
    const color = SNAKE_PALETTE[i];
    chips.push(
      `<span class="legend-chip"><span class="swatch" style="background:${color.head}"></span>${PLAYER_LABELS[i]}</span>`,
    );
  }
  for (let b = 0; b < bots; b++) {
    const color = SNAKE_PALETTE[humans + b];
    chips.push(
      `<span class="legend-chip"><span class="swatch" style="background:${color.head}"></span>Bot ${b + 1} (${color.name})</span>`,
    );
  }
  lobbyLegendEl.innerHTML = chips.join('');
}

function renderScoreboard(current: MultiplayerGame): void {
  const sorted = [...current.snakes].sort((a, b) => {
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    return b.score - a.score;
  });

  scoreboardEl.innerHTML = sorted
    .map(
      (s) => `
      <li class="score-row ${s.alive ? '' : 'dead'}">
        <span class="score-name">
          <span class="swatch" style="background:${s.color.head}"></span>
          <span>${s.name}</span>
        </span>
        <span class="score-meta">
          <span class="status-tag ${s.alive ? '' : 'dead'}">${s.alive ? 'Alive' : 'Dead'}</span>
          <strong>${s.score}</strong>
        </span>
      </li>`,
    )
    .join('');
}

function drawGrid(gridSize: number): void {
  const cell = canvas.width / gridSize;
  ctx.fillStyle = '#090e1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < gridSize; i++) {
    const pos = i * cell;
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, canvas.height);
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos);
  }
  ctx.stroke();
}

function drawFoods(current: MultiplayerGame): void {
  const cell = canvas.width / current.gridSize;
  const radius = cell * 0.34;
  ctx.save();
  ctx.fillStyle = '#facc15';
  ctx.shadowColor = 'rgba(250, 204, 21, 0.75)';
  ctx.shadowBlur = 10;
  for (const food of current.foods) {
    const cx = food.x * cell + cell / 2;
    const cy = food.y * cell + cell / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSnakeEyes(snake: SnakePlayer, cell: number): void {
  const head = snake.body[0];
  const x = head.x * cell;
  const y = head.y * cell;
  const eyeRadius = Math.max(2, cell * 0.11);

  let e1 = { x: x + cell * 0.7, y: y + cell * 0.3 };
  let e2 = { x: x + cell * 0.7, y: y + cell * 0.7 };

  if (snake.direction === Direction.Left) {
    e1 = { x: x + cell * 0.3, y: y + cell * 0.3 };
    e2 = { x: x + cell * 0.3, y: y + cell * 0.7 };
  } else if (snake.direction === Direction.Up) {
    e1 = { x: x + cell * 0.3, y: y + cell * 0.3 };
    e2 = { x: x + cell * 0.7, y: y + cell * 0.3 };
  } else if (snake.direction === Direction.Down) {
    e1 = { x: x + cell * 0.3, y: y + cell * 0.7 };
    e2 = { x: x + cell * 0.7, y: y + cell * 0.7 };
  }

  ctx.fillStyle = '#090e1a';
  ctx.beginPath();
  ctx.arc(e1.x, e1.y, eyeRadius, 0, Math.PI * 2);
  ctx.arc(e2.x, e2.y, eyeRadius, 0, Math.PI * 2);
  ctx.fill();
}

function drawSnake(snake: SnakePlayer, gridSize: number): void {
  if (!snake.alive) return;
  const cell = canvas.width / gridSize;
  const pad = Math.max(1.5, cell * 0.08);

  for (let i = snake.body.length - 1; i >= 0; i--) {
    const seg = snake.body[i];
    const isHead = i === 0;
    ctx.save();
    ctx.fillStyle = isHead ? snake.color.head : snake.color.body;
    if (isHead) {
      ctx.shadowColor = snake.color.glow;
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.roundRect(
      seg.x * cell + pad,
      seg.y * cell + pad,
      cell - pad * 2,
      cell - pad * 2,
      isHead ? 6 : 4,
    );
    ctx.fill();
    ctx.restore();
  }

  drawSnakeEyes(snake, cell);
}

function render(current: MultiplayerGame): void {
  drawGrid(current.gridSize);
  drawFoods(current);
  for (const snake of current.snakes) {
    drawSnake(snake, current.gridSize);
  }
  renderScoreboard(current);
}

function showGameOver(current: MultiplayerGame): void {
  const bestInMatch = Math.max(...current.snakes.map((s) => s.score), 0);
  setHighScore(bestInMatch);
  updateHighScoreDisplay();

  const winner = current.snakes.find((s) => s.id === current.winnerId) ?? null;
  if (winner) {
    winnerTitleEl.textContent = `${winner.name} Wins!`;
    winnerSubtitleEl.textContent = `${winner.color.name} snake survived with ${winner.score} points.`;
  } else {
    winnerTitleEl.textContent = 'Double Knockout!';
    winnerSubtitleEl.textContent = 'All snakes were eliminated on the final tick.';
  }

  const ranked = [...current.snakes].sort((a, b) => {
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    return b.score - a.score;
  });

  finalStandingsEl.innerHTML = ranked
    .map(
      (s, idx) => `
      <div class="score-row ${s.alive ? '' : 'dead'}">
        <span class="score-name">
          <span>#${idx + 1}</span>
          <span class="swatch" style="background:${s.color.head}"></span>
          <span>${s.name}</span>
        </span>
        <strong>${s.score} pts</strong>
      </div>`,
    )
    .join('');

  overlayGameOver.classList.remove('hidden');
  btnPause.disabled = true;
}

function scheduleNextTick(): void {
  if (!game || paused || game.gameOver) return;
  tickTimerId = window.setTimeout(() => {
    if (!game || paused || game.gameOver) return;
    stepMultiplayer(game);
    render(game);
    if (game.gameOver) {
      stopLoop();
      showGameOver(game);
      return;
    }
    scheduleNextTick();
  }, game.tickDelay);
}

function startMatch(): void {
  stopLoop();
  paused = false;

  const humanCount = Number(optHumans.value);
  const maxBots = Math.max(0, SNAKE_PALETTE.length - humanCount);
  const botCount = Math.min(Number(optBots.value), maxBots);
  const tickDelay = Number(optSpeed.value);
  const wrapWalls = optWalls.value === 'wrap';

  game = createMultiplayerGame({
    gridSize: 30,
    humanCount,
    botCount,
    baseFoodCount: Math.max(3, humanCount + botCount),
    tickDelay,
    wrapWalls,
  });

  overlayLobby.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayGameOver.classList.add('hidden');
  btnPause.disabled = false;
  btnPause.textContent = 'Pause';
  btnRestart.disabled = false;

  render(game);
  scheduleNextTick();
}

function togglePause(): void {
  if (!game || game.gameOver) return;
  paused = !paused;
  if (paused) {
    stopLoop();
    btnPause.textContent = 'Resume';
    overlayPause.classList.remove('hidden');
  } else {
    btnPause.textContent = 'Pause';
    overlayPause.classList.add('hidden');
    scheduleNextTick();
  }
}

function openLobby(): void {
  stopLoop();
  paused = false;
  btnPause.disabled = true;
  btnRestart.disabled = true;
  overlayPause.classList.add('hidden');
  overlayGameOver.classList.add('hidden');
  overlayLobby.classList.remove('hidden');
  renderLegend();
}

optHumans.addEventListener('change', renderLegend);
optBots.addEventListener('change', renderLegend);
btnStart.addEventListener('click', startMatch);
btnPause.addEventListener('click', togglePause);
btnResume.addEventListener('click', togglePause);
btnRestart.addEventListener('click', startMatch);
btnPlayAgain.addEventListener('click', startMatch);
btnLobby.addEventListener('click', openLobby);
btnPauseLobby.addEventListener('click', openLobby);
btnOverLobby.addEventListener('click', openLobby);

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
    e.preventDefault();
  }

  if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
    togglePause();
    return;
  }

  if ((e.key === 'r' || e.key === 'R') && game) {
    startMatch();
    return;
  }

  if (e.key === 'Enter' && (!overlayLobby.classList.contains('hidden') || !overlayGameOver.classList.contains('hidden'))) {
    startMatch();
    return;
  }

  if (!game || paused || game.gameOver) return;

  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const binding = PLAYER_KEY_BINDINGS[key];
  if (binding) {
    setSnakeDirection(game, binding.snakeId, binding.dir);
  }
});

updateHighScoreDisplay();
renderLegend();
drawGrid(30);
