export type Point = { x: number; y: number };

export enum Direction {
  Up = 'Up',
  Down = 'Down',
  Left = 'Left',
  Right = 'Right',
}

export interface Game {
  gridSize: number;
  snake: Point[]; // head is first element
  direction: Direction;
  pendingDirection: Direction | null; // buffered direction
  food: Point;
  score: number;
  tickDelay: number; // ms between moves
  gameOver: boolean;
}

function randomFreeCell(gridSize: number, occupied: Set<string>): Point {
  const free: Point[] = [];
  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const key = `${x},${y}`;
      if (!occupied.has(key)) free.push({ x, y });
    }
  }
  if (free.length === 0) throw new Error('No free cell');
  return free[Math.floor(Math.random() * free.length)];
}

/** Create a new game with a square grid */
export function createGame(gridSize: number = 20): Game {
  const startX = Math.floor(gridSize / 2);
  const startY = Math.floor(gridSize / 2);
  const snake: Point[] = [
    { x: startX, y: startY },
    { x: startX - 1, y: startY },
    { x: startX - 2, y: startY },
  ];
  const occupied = new Set(snake.map(p => `${p.x},${p.y}`));
  const food = randomFreeCell(gridSize, occupied);
  return {
    gridSize,
    snake,
    direction: Direction.Right,
    pendingDirection: null,
    food,
    score: 0,
    tickDelay: 150,
    gameOver: false,
  };
}

/** Set a new direction; ignores opposite direction and buffers one turn */
export function setDirection(game: Game, newDir: Direction): void {
  const opposite: Record<Direction, Direction> = {
    [Direction.Up]: Direction.Down,
    [Direction.Down]: Direction.Up,
    [Direction.Left]: Direction.Right,
    [Direction.Right]: Direction.Left,
  };
  if (newDir === opposite[game.direction]) return; // 180° turn not allowed
  // If a pending direction already exists, replace it (only keep latest)
  game.pendingDirection = newDir;
}

/** Advance the game one tick */
export function step(game: Game): void {
  if (game.gameOver) return;
  // Apply pending direction if any
  if (game.pendingDirection) {
    // additional guard: ensure not opposite to current after previous tick
    const opposite: Record<Direction, Direction> = {
      [Direction.Up]: Direction.Down,
      [Direction.Down]: Direction.Up,
      [Direction.Left]: Direction.Right,
      [Direction.Right]: Direction.Left,
    };
    if (game.pendingDirection !== opposite[game.direction]) {
      game.direction = game.pendingDirection;
    }
    game.pendingDirection = null;
  }
  const head = game.snake[0];
  const delta: Record<Direction, Point> = {
    [Direction.Up]: { x: 0, y: -1 },
    [Direction.Down]: { x: 0, y: 1 },
    [Direction.Left]: { x: -1, y: 0 },
    [Direction.Right]: { x: 1, y: 0 },
  };
  const move = delta[game.direction];
  const newHead: Point = { x: head.x + move.x, y: head.y + move.y };
  // Wall collision (no wrap)
  if (
    newHead.x < 0 ||
    newHead.y < 0 ||
    newHead.x >= game.gridSize ||
    newHead.y >= game.gridSize
  ) {
    game.gameOver = true;
    return;
  }
  // Self collision (ignore tail because it will move unless eating)
  const bodyWithoutTail = game.snake.slice(0, -1);
  if (bodyWithoutTail.some(p => p.x === newHead.x && p.y === newHead.y)) {
    game.gameOver = true;
    return;
  }
  // Move snake
  game.snake.unshift(newHead);
  // Eating food?
  if (newHead.x === game.food.x && newHead.y === game.food.y) {
    game.score += 1;
    // do not pop tail -> growth
    const occupied = new Set(game.snake.map(p => `${p.x},${p.y}`));
    try {
      game.food = randomFreeCell(game.gridSize, occupied);
    } catch {
      // board full – win condition, treat as game over
      game.gameOver = true;
    }
  } else {
    // normal move – remove tail
    game.snake.pop();
  }
}

export function getScore(game: Game): number {
  return game.score;
}

export function isGameOver(game: Game): boolean {
  return game.gameOver;
}

export function getFood(game: Game): Point {
  return game.food;
}

export function getSnake(game: Game): Point[] {
  return game.snake;
}
