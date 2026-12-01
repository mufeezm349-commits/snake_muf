import { createMultiplayerGame, Direction, stepMultiplayer } from '../engine';

describe('Snake growth over multiple eats and dropped body food', () => {
  test('surviving snake grows with each food pellet including pellets dropped by a dead snake', () => {
    const game = createMultiplayerGame({ gridSize: 20, humanCount: 3, botCount: 0, baseFoodCount: 1 });
    const p1 = game.snakes[0];
    const p2 = game.snakes[1];
    const p3 = game.snakes[2];

    p1.body = [
      { x: 3, y: 5 },
      { x: 2, y: 5 },
      { x: 1, y: 5 },
    ];
    p1.direction = Direction.Right;

    // p2 will walk into p3's body at (10, 8) and drop food at (9,8), (8,8), (7,8)
    p2.body = [
      { x: 9, y: 8 },
      { x: 8, y: 8 },
      { x: 7, y: 8 },
    ];
    p2.direction = Direction.Right;

    p3.body = [
      { x: 10, y: 7 },
      { x: 10, y: 8 },
      { x: 10, y: 9 },
    ];
    p3.direction = Direction.Up;

    game.foods = [{ x: 4, y: 5 }];
    stepMultiplayer(game);

    expect(p2.alive).toBe(false);
    expect(p1.body).toHaveLength(4);
    expect(p1.score).toBe(1);

    // Move p1 onto food dropped by p2's corpse
    p1.body = [
      { x: 6, y: 8 },
      { x: 5, y: 8 },
      { x: 4, y: 8 },
      { x: 3, y: 8 },
    ];
    p1.direction = Direction.Right;

    for (let i = 0; i < 3; i++) {
      stepMultiplayer(game);
    }

    expect(p1.body).toHaveLength(7);
    expect(p1.score).toBe(4);
  });
});
