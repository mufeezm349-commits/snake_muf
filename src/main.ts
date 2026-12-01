import { Game, Direction, createGame, step, setDirection, getScore, isGameOver } from './engine.js';
import { getHighScore, setHighScore } from './storage';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const scoreEl = document.getElementById('score')!;
const highEl = document.getElementById('high')!;

let game: Game;
let tickId: number | null = null;

function drawCell(x: number, y: number, color: string) {
  const size = canvas.width / game.gridSize;
  ctx.fillStyle = color;
  ctx.fillRect(x * size, y * size, size, size);
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // draw food
  drawCell(game.food.x, game.food.y, '#ff0');
  // draw snake
  game.snake.forEach((seg, i) => {
    drawCell(seg.x, seg.y, i === 0 ? '#0f0' : '#0a0');
  });
  scoreEl.textContent = game.score.toString();
  const highScore = getHighScore();
  highEl.textContent = highScore.toString();
}

function loop() {
  step(game);
  render();
  if (isGameOver(game)) {
    // Update high score before ending
    const currentScore = getScore(game);
    const best = getHighScore();
    if (currentScore > best) {
      setHighScore(currentScore);
      highEl.textContent = currentScore.toString();
    }
    cancelAnimationFrame(tickId!);
    alert('Game Over! Your score: ' + currentScore);
    return;
  }
  tickId = requestAnimationFrame(() => setTimeout(loop, game.tickDelay));
}

function start() {
  game = createGame(20);
  render();
  loop();
}

window.addEventListener('keydown', (e) => {
  const dir = e.key;
  if (dir === 'ArrowUp' || dir === 'w') setDirection(game, Direction.Up);
  else if (dir === 'ArrowDown' || dir === 's') setDirection(game, Direction.Down);
  else if (dir === 'ArrowLeft' || dir === 'a') setDirection(game, Direction.Left);
  else if (dir === 'ArrowRight' || dir === 'd') setDirection(game, Direction.Right);
  else if (dir === ' ') { // pause/resume
    if (tickId) {
      cancelAnimationFrame(tickId);
      tickId = null;
    } else {
      loop();
    }
  }
});

start();
