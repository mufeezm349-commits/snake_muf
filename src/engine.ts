export type Point = { x: number; y: number };

export enum Direction {
  Up = 'Up',
  Down = 'Down',
  Left = 'Left',
  Right = 'Right',
}

export interface SnakeColor {
  name: string;
  head: string;
  body: string;
  glow: string;
}

export const SNAKE_PALETTE: readonly SnakeColor[] = [
  { name: 'Emerald', head: '#4ade80', body: '#16a34a', glow: 'rgba(74, 222, 128, 0.35)' },
  { name: 'Cyan', head: '#22d3ee', body: '#0891b2', glow: 'rgba(34, 211, 238, 0.35)' },
  { name: 'Orange', head: '#fb923c', body: '#ea580c', glow: 'rgba(251, 146, 60, 0.35)' },
  { name: 'Magenta', head: '#f472b6', body: '#db2777', glow: 'rgba(244, 114, 182, 0.35)' },
  { name: 'Violet', head: '#c084fc', body: '#9333ea', glow: 'rgba(192, 132, 252, 0.35)' },
  { name: 'Gold', head: '#facc15', body: '#ca8a04', glow: 'rgba(250, 204, 21, 0.35)' },
];

export interface SnakePlayer {
  id: string;
  name: string;
  color: SnakeColor;
  body: Point[];
  direction: Direction;
  pendingDirections: Direction[];
  score: number;
  alive: boolean;
  isBot: boolean;
}

export interface MultiplayerOptions {
  gridSize?: number;
  humanCount?: number;
  botCount?: number;
  baseFoodCount?: number;
  tickDelay?: number;
  wrapWalls?: boolean;
}

export interface MultiplayerGame {
  gridSize: number;
  snakes: SnakePlayer[];
  foods: Point[];
  baseFoodCount: number;
  tickDelay: number;
  wrapWalls: boolean;
  winnerId: string | null;
  gameOver: boolean;
  tick: number;
}

const OPPOSITE_DIRECTION: Record<Direction, Direction> = {
  [Direction.Up]: Direction.Down,
  [Direction.Down]: Direction.Up,
  [Direction.Left]: Direction.Right,
  [Direction.Right]: Direction.Left,
};

const DIRECTION_DELTA: Record<Direction, Point> = {
  [Direction.Up]: { x: 0, y: -1 },
  [Direction.Down]: { x: 0, y: 1 },
  [Direction.Left]: { x: -1, y: 0 },
  [Direction.Right]: { x: 1, y: 0 },
};

const ALL_DIRECTIONS: readonly Direction[] = [
  Direction.Up,
  Direction.Right,
  Direction.Down,
  Direction.Left,
];

function pointKey(p: Point): string {
  return `${p.x},${p.y}`;
}

function buildSpawnSlots(gridSize: number): Array<{ head: Point; dir: Direction }> {
  const m = Math.max(4, Math.floor(gridSize * 0.2));
  const max = gridSize - 1 - m;
  const mid = Math.floor(gridSize / 2);
  return [
    { head: { x: m, y: m }, dir: Direction.Right },
    { head: { x: max, y: max }, dir: Direction.Left },
    { head: { x: max, y: m }, dir: Direction.Down },
    { head: { x: m, y: max }, dir: Direction.Up },
    { head: { x: mid, y: m }, dir: Direction.Down },
    { head: { x: mid, y: max }, dir: Direction.Up },
  ];
}

function buildInitialBody(head: Point, dir: Direction, length = 3): Point[] {
  const d = DIRECTION_DELTA[dir];
  const body: Point[] = [];
  for (let i = 0; i < length; i++) {
    body.push({ x: head.x - d.x * i, y: head.y - d.y * i });
  }
  return body;
}

function collectOccupiedKeys(game: Pick<MultiplayerGame, 'snakes' | 'foods'>, includeDead = false): Set<string> {
  const occupied = new Set<string>();
  for (const snake of game.snakes) {
    if (!includeDead && !snake.alive) continue;
    for (const seg of snake.body) {
      occupied.add(pointKey(seg));
    }
  }
  for (const food of game.foods) {
    occupied.add(pointKey(food));
  }
  return occupied;
}

function spawnFoodPellets(game: MultiplayerGame, targetCount: number): void {
  const occupied = collectOccupiedKeys(game);
  const free: Point[] = [];
  for (let x = 0; x < game.gridSize; x++) {
    for (let y = 0; y < game.gridSize; y++) {
      const p = { x, y };
      if (!occupied.has(pointKey(p))) {
        free.push(p);
      }
    }
  }
  while (game.foods.length < targetCount && free.length > 0) {
    const idx = Math.floor(Math.random() * free.length);
    const [picked] = free.splice(idx, 1);
    game.foods.push(picked);
  }
}

/** Return all currently alive snakes in the arena. */
export function getAliveSnakes(game: MultiplayerGame): SnakePlayer[] {
  return game.snakes.filter((s) => s.alive);
}

/** Create a new multiplayer arena game with distinct colors and separated spawns. */
export function createMultiplayerGame(options: MultiplayerOptions = {}): MultiplayerGame {
  const gridSize = Math.max(12, options.gridSize ?? 30);
  const maxSnakes = SNAKE_PALETTE.length;
  const humanCount = Math.max(0, Math.min(maxSnakes, options.humanCount ?? 2));
  const botCount = Math.max(0, Math.min(maxSnakes - humanCount, options.botCount ?? 1));
  const totalSnakes = Math.max(1, humanCount + botCount);
  const baseFoodCount = Math.max(1, options.baseFoodCount ?? 3);
  const tickDelay = Math.max(50, options.tickDelay ?? 125);
  const wrapWalls = options.wrapWalls ?? false;

  const slots = buildSpawnSlots(gridSize);
  const snakes: SnakePlayer[] = [];

  for (let i = 0; i < totalSnakes; i++) {
    const isBot = i >= humanCount;
    const slot = slots[i % slots.length];
    const label = isBot ? `Bot ${i - humanCount + 1}` : `Player ${i + 1}`;
    snakes.push({
      id: isBot ? `bot-${i - humanCount + 1}` : `p${i + 1}`,
      name: label,
      color: SNAKE_PALETTE[i],
      body: buildInitialBody(slot.head, slot.dir, 3),
      direction: slot.dir,
      pendingDirections: [],
      score: 0,
      alive: true,
      isBot,
    });
  }

  const game: MultiplayerGame = {
    gridSize,
    snakes,
    foods: [],
    baseFoodCount,
    tickDelay,
    wrapWalls,
    winnerId: null,
    gameOver: false,
    tick: 0,
  };

  spawnFoodPellets(game, baseFoodCount);
  return game;
}

/** Buffer a turn for a specific snake, ignoring 180-degree reversals and dead snakes. */
export function setSnakeDirection(
  game: MultiplayerGame,
  snakeId: string,
  newDir: Direction,
): boolean {
  const snake = game.snakes.find((s) => s.id === snakeId);
  if (!snake || !snake.alive || snake.pendingDirections.length >= 2) {
    return false;
  }

  const reference =
    snake.pendingDirections.length > 0
      ? snake.pendingDirections[snake.pendingDirections.length - 1]
      : snake.direction;

  if (newDir === reference || newDir === OPPOSITE_DIRECTION[reference]) {
    return false;
  }

  snake.pendingDirections.push(newDir);
  return true;
}

/** Mark a snake dead and drop food pellets along every valid cell of its body. */
export function killSnakeAndDropFood(game: MultiplayerGame, snake: SnakePlayer): Point[] {
  snake.alive = false;
  const existingFood = new Set(game.foods.map(pointKey));
  const aliveBodies = new Set<string>();
  for (const other of game.snakes) {
    if (!other.alive) continue;
    for (const seg of other.body) {
      aliveBodies.add(pointKey(seg));
    }
  }

  const dropped: Point[] = [];
  for (const seg of snake.body) {
    if (seg.x < 0 || seg.y < 0 || seg.x >= game.gridSize || seg.y >= game.gridSize) {
      continue;
    }
    const key = pointKey(seg);
    if (!existingFood.has(key) && !aliveBodies.has(key)) {
      const pellet = { x: seg.x, y: seg.y };
      game.foods.push(pellet);
      existingFood.add(key);
      dropped.push(pellet);
    }
  }
  return dropped;
}

function nextPoint(head: Point, dir: Direction, gridSize: number, wrapWalls: boolean): Point {
  const d = DIRECTION_DELTA[dir];
  const nx = head.x + d.x;
  const ny = head.y + d.y;
  if (!wrapWalls) {
    return { x: nx, y: ny };
  }
  return {
    x: (nx + gridSize) % gridSize,
    y: (ny + gridSize) % gridSize,
  };
}

function isInsideGrid(p: Point, gridSize: number): boolean {
  return p.x >= 0 && p.y >= 0 && p.x < gridSize && p.y < gridSize;
}

function toroidalDistance(a: Point, b: Point, gridSize: number, wrapWalls: boolean): number {
  let dx = Math.abs(a.x - b.x);
  let dy = Math.abs(a.y - b.y);
  if (wrapWalls) {
    dx = Math.min(dx, gridSize - dx);
    dy = Math.min(dy, gridSize - dy);
  }
  return dx + dy;
}

/** Pick a safe direction for an AI bot snake, steering toward the closest food pellet. */
export function chooseBotDirection(game: MultiplayerGame, botId: string): Direction {
  const bot = game.snakes.find((s) => s.id === botId);
  if (!bot || !bot.alive) {
    return Direction.Right;
  }

  const blocked = new Set<string>();
  for (const s of game.snakes) {
    if (!s.alive) continue;
    const limit = s.body.length > 1 ? s.body.length - 1 : s.body.length;
    for (let i = 0; i < limit; i++) {
      blocked.add(pointKey(s.body[i]));
    }
  }

  const head = bot.body[0];
  const candidates = ALL_DIRECTIONS.filter((dir) => dir !== OPPOSITE_DIRECTION[bot.direction]);
  const safeMoves = candidates.filter((dir) => {
    const p = nextPoint(head, dir, game.gridSize, game.wrapWalls);
    return isInsideGrid(p, game.gridSize) && !blocked.has(pointKey(p));
  });

  if (safeMoves.length === 0) {
    return bot.direction;
  }

  let bestDir = safeMoves[0];
  let bestScore = -Infinity;

  for (const dir of safeMoves) {
    const target = nextPoint(head, dir, game.gridSize, game.wrapWalls);
    let minDist = 0;
    if (game.foods.length > 0) {
      minDist = Math.min(
        ...game.foods.map((f) => toroidalDistance(target, f, game.gridSize, game.wrapWalls)),
      );
    }
    let openNeighbors = 0;
    for (const nd of ALL_DIRECTIONS) {
      const np = nextPoint(target, nd, game.gridSize, game.wrapWalls);
      if (isInsideGrid(np, game.gridSize) && !blocked.has(pointKey(np))) {
        openNeighbors++;
      }
    }
    const moveScore = openNeighbors * 3 - minDist * 2 + (dir === bot.direction ? 0.25 : 0);
    if (moveScore > bestScore) {
      bestScore = moveScore;
      bestDir = dir;
    }
  }

  return bestDir;
}

/** Advance all alive snakes by one simulation tick, resolving collisions and body food drops. */
export function stepMultiplayer(game: MultiplayerGame): void {
  if (game.gameOver) return;

  game.tick += 1;
  const aliveSnakes = getAliveSnakes(game);
  if (aliveSnakes.length === 0) {
    game.gameOver = true;
    return;
  }

  // Bot steering
  for (const snake of aliveSnakes) {
    if (snake.isBot && snake.pendingDirections.length === 0) {
      const botDir = chooseBotDirection(game, snake.id);
      if (botDir !== snake.direction) {
        setSnakeDirection(game, snake.id, botDir);
      }
    }
  }

  // Consume one buffered turn per snake
  for (const snake of aliveSnakes) {
    const nextDir = snake.pendingDirections.shift();
    if (nextDir && nextDir !== OPPOSITE_DIRECTION[snake.direction]) {
      snake.direction = nextDir;
    }
  }

  const foodSet = new Set(game.foods.map(pointKey));
  const nextHeads = new Map<string, Point>();
  const eatingMap = new Map<string, boolean>();
  const deadIds = new Set<string>();

  for (const snake of aliveSnakes) {
    const nh = nextPoint(snake.body[0], snake.direction, game.gridSize, game.wrapWalls);
    nextHeads.set(snake.id, nh);
    if (!isInsideGrid(nh, game.gridSize)) {
      deadIds.add(snake.id);
      eatingMap.set(snake.id, false);
    } else {
      eatingMap.set(snake.id, foodSet.has(pointKey(nh)));
    }
  }

  // Simultaneous head-to-head and head-swap collisions
  for (let i = 0; i < aliveSnakes.length; i++) {
    for (let j = i + 1; j < aliveSnakes.length; j++) {
      const a = aliveSnakes[i];
      const b = aliveSnakes[j];
      const headA = nextHeads.get(a.id)!;
      const headB = nextHeads.get(b.id)!;

      const sameTarget = headA.x === headB.x && headA.y === headB.y;
      const swappedHeads =
        headA.x === b.body[0].x &&
        headA.y === b.body[0].y &&
        headB.x === a.body[0].x &&
        headB.y === a.body[0].y;

      if (sameTarget || swappedHeads) {
        deadIds.add(a.id);
        deadIds.add(b.id);
      }
    }
  }

  // Self and inter-snake body collisions
  for (const snake of aliveSnakes) {
    if (deadIds.has(snake.id)) continue;
    const nh = nextHeads.get(snake.id)!;

    for (const other of aliveSnakes) {
      const tailVacates = !deadIds.has(other.id) && !eatingMap.get(other.id);
      const limit = tailVacates ? other.body.length - 1 : other.body.length;
      for (let k = 0; k < limit; k++) {
        const seg = other.body[k];
        if (seg.x === nh.x && seg.y === nh.y) {
          deadIds.add(snake.id);
          break;
        }
      }
      if (deadIds.has(snake.id)) break;
    }
  }

  // Advance surviving snakes & consume eaten food
  const consumedFoodKeys = new Set<string>();
  for (const snake of aliveSnakes) {
    if (deadIds.has(snake.id)) continue;
    const nh = nextHeads.get(snake.id)!;
    snake.body.unshift(nh);
    if (eatingMap.get(snake.id)) {
      snake.score += 1;
      consumedFoodKeys.add(pointKey(nh));
    } else {
      snake.body.pop();
    }
  }

  if (consumedFoodKeys.size > 0) {
    game.foods = game.foods.filter((f) => !consumedFoodKeys.has(pointKey(f)));
  }

  // Dead snakes drop food along their bodies
  for (const snake of aliveSnakes) {
    if (deadIds.has(snake.id)) {
      killSnakeAndDropFood(game, snake);
    }
  }

  // Replenish base food count
  if (game.foods.length < game.baseFoodCount) {
    spawnFoodPellets(game, game.baseFoodCount);
  }

  const remainingAlive = getAliveSnakes(game);
  if (game.snakes.length > 1) {
    if (remainingAlive.length <= 1) {
      game.gameOver = true;
      game.winnerId = remainingAlive[0]?.id ?? null;
    }
  } else if (remainingAlive.length === 0) {
    game.gameOver = true;
    game.winnerId = null;
  }
}
