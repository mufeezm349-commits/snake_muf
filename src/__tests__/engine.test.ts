import { createGame, setDirection, step, getScore, isGameOver, Direction, Game } from '../engine';

describe('Engine core functions', () => {
  test('createGame initializes correctly', () => {
    const game = createGame(10);
    expect(game.gridSize).toBe(10);
    expect(game.snake.length).toBe(3);
    expect(game.direction).toBe(Direction.Right);
    expect(game.score).toBe(0);
    expect(game.gameOver).toBe(false);
    // Food must not overlap snake
    const occupied = new Set(game.snake.map(p => `${p.x},${p.y}`));
    const foodKey = `${game.food.x},${game.food.y}`;
    expect(occupied.has(foodKey)).toBe(false);
  });

  test('setDirection ignores opposite direction', () => {
    const game = createGame(10);
    setDirection(game, Direction.Left); // opposite of Right
    expect(game.pendingDirection).toBeNull();
    setDirection(game, Direction.Up);
    expect(game.pendingDirection).toBe(Direction.Up);
  });

  test('step moves snake forward', () => {
    const game = createGame(5);
    const initHead = { ...game.snake[0] };
    step(game);
    const newHead = game.snake[0];
    expect(newHead.x).toBe(initHead.x + 1);
    expect(newHead.y).toBe(initHead.y);
    expect(game.snake.length).toBe(3); // no growth
  });

  test('step grows snake when eating food', () => {
    const game = createGame(5);
    // place food directly in front of head
    const head = game.snake[0];
    game.food = { x: head.x + 1, y: head.y };
    const lenBefore = game.snake.length;
    step(game);
    expect(game.snake.length).toBe(lenBefore + 1);
    expect(game.score).toBe(1);
    // new food should be on a free cell
    const occupied = new Set(game.snake.map(p => `${p.x},${p.y}`));
    const foodKey = `${game.food.x},${game.food.y}`;
    expect(occupied.has(foodKey)).toBe(false);
  });

  test('step detects wall collision (no wrap)', () => {
    const game = createGame(3);
    // place head at right edge, direction right
    game.snake[0] = { x: 2, y: 1 };
    game.direction = Direction.Right;
    step(game);
    expect(isGameOver(game)).toBe(true);
  });

  test('step detects self‑collision', () => {
    const game = createGame(5);
    // create a U‑shape manually
    game.snake = [
      { x: 2, y: 2 }, // head
      { x: 2, y: 3 },
      { x: 1, y: 3 },
      { x: 1, y: 2 },
    ];
    game.direction = Direction.Left; // will move into its own body
    step(game);
    expect(isGameOver(game)).toBe(true);
  });

  test('pending direction is applied on next tick', () => {
    const game = createGame(5);
    setDirection(game, Direction.Up);
    step(game);
    expect(game.direction).toBe(Direction.Up);
    const head = game.snake[0];
    expect(head.y).toBe(Math.floor(5 / 2) - 1); // moved up one cell
  });
});
