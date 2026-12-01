import { createGame, setDirection, step, Direction, Game } from '../engine';

describe('Snake growth over multiple eats', () => {
  test('snake length increases with each food', () => {
    const game: Game = createGame(5);
    // Place food directly ahead three times
    for (let i = 0; i < 3; i++) {
      const head = game.snake[0];
      // place food one cell ahead in current direction
      const dx = game.direction === Direction.Right ? 1 : game.direction === Direction.Left ? -1 : 0;
      const dy = game.direction === Direction.Down ? 1 : game.direction === Direction.Up ? -1 : 0;
      game.food = { x: head.x + dx, y: head.y + dy };
      const lenBefore = game.snake.length;
      step(game);
      expect(game.snake.length).toBe(lenBefore + 1);
      expect(game.score).toBe(i + 1);
    }
    // After 3 eats, length should be initial 3 + 3 = 6
    expect(game.snake.length).toBe(6);
  });
});
