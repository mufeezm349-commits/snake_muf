import {
  Direction,
  chooseBotDirection,
  createMultiplayerGame,
  getAliveSnakes,
  killSnakeAndDropFood,
  setSnakeDirection,
  stepMultiplayer,
} from '../engine';

describe('getAliveSnakes', () => {
  test('returns only alive snakes', () => {
    const game = createMultiplayerGame({ humanCount: 2, botCount: 1 });
    expect(getAliveSnakes(game)).toHaveLength(3);
    game.snakes[1].alive = false;
    const alive = getAliveSnakes(game);
    expect(alive).toHaveLength(2);
    expect(alive.map((s) => s.id)).toEqual(['p1', 'bot-1']);
  });
});

describe('createMultiplayerGame', () => {
  test('assigns distinct colors and non-overlapping spawns and food', () => {
    const game = createMultiplayerGame({ gridSize: 30, humanCount: 2, botCount: 2, baseFoodCount: 4 });
    expect(game.snakes).toHaveLength(4);
    expect(game.foods).toHaveLength(4);

    const colorHeads = new Set(game.snakes.map((s) => s.color.head));
    const colorBodies = new Set(game.snakes.map((s) => s.color.body));
    expect(colorHeads.size).toBe(4);
    expect(colorBodies.size).toBe(4);

    const occupied = new Set<string>();
    for (const s of game.snakes) {
      for (const seg of s.body) {
        const key = `${seg.x},${seg.y}`;
        expect(occupied.has(key)).toBe(false);
        occupied.add(key);
      }
    }

    for (const food of game.foods) {
      expect(occupied.has(`${food.x},${food.y}`)).toBe(false);
    }
  });
});

describe('setSnakeDirection', () => {
  test('ignores 180-degree reversal, buffers up to 2 turns, and ignores dead snakes', () => {
    const game = createMultiplayerGame({ humanCount: 2, botCount: 0 });
    const p1 = game.snakes[0];
    expect(p1.direction).toBe(Direction.Right);

    expect(setSnakeDirection(game, 'p1', Direction.Left)).toBe(false);
    expect(p1.pendingDirections).toEqual([]);

    expect(setSnakeDirection(game, 'p1', Direction.Up)).toBe(true);
    expect(setSnakeDirection(game, 'p1', Direction.Left)).toBe(true);
    expect(setSnakeDirection(game, 'p1', Direction.Down)).toBe(false); // queue full (max 2)
    expect(p1.pendingDirections).toEqual([Direction.Up, Direction.Left]);

    p1.alive = false;
    p1.pendingDirections = [];
    expect(setSnakeDirection(game, 'p1', Direction.Down)).toBe(false);
  });
});

describe('killSnakeAndDropFood', () => {
  test('marks snake dead and drops food along all body cells without duplicates', () => {
    const game = createMultiplayerGame({ gridSize: 20, humanCount: 2, botCount: 0 });
    game.foods = [{ x: 1, y: 1 }];
    const p1 = game.snakes[0];
    p1.body = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ];
    game.snakes[1].body = [
      { x: 10, y: 10 },
      { x: 11, y: 10 },
      { x: 12, y: 10 },
    ];

    const dropped = killSnakeAndDropFood(game, p1);
    expect(p1.alive).toBe(false);
    expect(dropped).toEqual([
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ]);
    expect(game.foods).toEqual([
      { x: 1, y: 1 },
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ]);
  });
});

describe('chooseBotDirection', () => {
  test('avoids lethal wall and steers toward nearby food', () => {
    const game = createMultiplayerGame({ gridSize: 12, humanCount: 1, botCount: 1 });
    const bot = game.snakes[1];
    bot.body = [
      { x: 11, y: 5 },
      { x: 10, y: 5 },
      { x: 9, y: 5 },
    ];
    bot.direction = Direction.Right;
    game.foods = [{ x: 11, y: 2 }];

    const dir = chooseBotDirection(game, bot.id);
    expect(dir).toBe(Direction.Up);
  });
});

describe('stepMultiplayer', () => {
  test('snakes move forward and eat food to grow and score', () => {
    const game = createMultiplayerGame({ gridSize: 20, humanCount: 2, botCount: 0, baseFoodCount: 1 });
    const p1 = game.snakes[0];
    p1.body = [
      { x: 4, y: 4 },
      { x: 3, y: 4 },
      { x: 2, y: 4 },
    ];
    p1.direction = Direction.Right;
    game.snakes[1].body = [
      { x: 15, y: 15 },
      { x: 16, y: 15 },
      { x: 17, y: 15 },
    ];
    game.snakes[1].direction = Direction.Left;
    game.foods = [{ x: 5, y: 4 }];

    stepMultiplayer(game);
    expect(p1.body[0]).toEqual({ x: 5, y: 4 });
    expect(p1.body).toHaveLength(4);
    expect(p1.score).toBe(1);
    expect(game.gameOver).toBe(false);
  });

  test('hitting another snake body kills the colliding snake and drops food along its body', () => {
    const game = createMultiplayerGame({ gridSize: 20, humanCount: 2, botCount: 0, baseFoodCount: 1 });
    const p1 = game.snakes[0];
    const p2 = game.snakes[1];

    p1.body = [
      { x: 6, y: 5 },
      { x: 5, y: 5 },
      { x: 4, y: 5 },
    ];
    p1.direction = Direction.Right; // next head (7, 5) hits p2 body

    p2.body = [
      { x: 7, y: 4 },
      { x: 7, y: 5 },
      { x: 7, y: 6 },
    ];
    p2.direction = Direction.Up; // moves to (7, 3); (7, 5) stays occupied by p2!
    game.foods = [{ x: 18, y: 18 }];

    stepMultiplayer(game);

    expect(p1.alive).toBe(false);
    expect(p2.alive).toBe(true);
    expect(game.winnerId).toBe(p2.id);
    expect(game.gameOver).toBe(true);

    const foodKeys = new Set(game.foods.map((f) => `${f.x},${f.y}`));
    expect(foodKeys.has('6,5')).toBe(true);
    expect(foodKeys.has('5,5')).toBe(true);
    expect(foodKeys.has('4,5')).toBe(true);
  });

  test('wall collision kills snake and drops food along its body', () => {
    const game = createMultiplayerGame({ gridSize: 12, humanCount: 2, botCount: 0, baseFoodCount: 1 });
    const p1 = game.snakes[0];
    const p2 = game.snakes[1];

    p1.body = [
      { x: 11, y: 3 },
      { x: 10, y: 3 },
      { x: 9, y: 3 },
    ];
    p1.direction = Direction.Right; // hits right wall

    p2.body = [
      { x: 4, y: 8 },
      { x: 5, y: 8 },
      { x: 6, y: 8 },
    ];
    p2.direction = Direction.Left;
    game.foods = [{ x: 1, y: 1 }];

    stepMultiplayer(game);

    expect(p1.alive).toBe(false);
    expect(p2.alive).toBe(true);
    const foodKeys = new Set(game.foods.map((f) => `${f.x},${f.y}`));
    expect(foodKeys.has('11,3')).toBe(true);
    expect(foodKeys.has('10,3')).toBe(true);
    expect(foodKeys.has('9,3')).toBe(true);
  });

  test('self-collision kills snake and drops food along its body', () => {
    const game = createMultiplayerGame({ gridSize: 15, humanCount: 1, botCount: 0, baseFoodCount: 1 });
    const p1 = game.snakes[0];
    p1.body = [
      { x: 6, y: 5 },
      { x: 6, y: 6 },
      { x: 5, y: 6 },
      { x: 5, y: 5 },
      { x: 5, y: 4 },
    ];
    p1.direction = Direction.Left; // hits segment index 3 at (5,5)
    game.foods = [{ x: 1, y: 1 }];

    stepMultiplayer(game);
    expect(p1.alive).toBe(false);
    expect(game.gameOver).toBe(true);
    const foodKeys = new Set(game.foods.map((f) => `${f.x},${f.y}`));
    expect(foodKeys.has('6,5')).toBe(true);
    expect(foodKeys.has('5,4')).toBe(true);
  });

  test('simultaneous head-to-head collision kills both snakes and drops food', () => {
    const game = createMultiplayerGame({ gridSize: 20, humanCount: 2, botCount: 0, baseFoodCount: 1 });
    const p1 = game.snakes[0];
    const p2 = game.snakes[1];

    p1.body = [
      { x: 4, y: 5 },
      { x: 3, y: 5 },
      { x: 2, y: 5 },
    ];
    p1.direction = Direction.Right; // target (5,5)

    p2.body = [
      { x: 6, y: 5 },
      { x: 7, y: 5 },
      { x: 8, y: 5 },
    ];
    p2.direction = Direction.Left; // target (5,5)
    game.foods = [{ x: 1, y: 1 }];

    stepMultiplayer(game);
    expect(p1.alive).toBe(false);
    expect(p2.alive).toBe(false);
    expect(game.winnerId).toBeNull();
    expect(game.gameOver).toBe(true);
    const foodKeys = new Set(game.foods.map((f) => `${f.x},${f.y}`));
    expect(foodKeys.has('4,5')).toBe(true);
    expect(foodKeys.has('6,5')).toBe(true);
  });
});
