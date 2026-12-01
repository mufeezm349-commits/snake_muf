import { Game } from './engine';

/** Retrieve the saved high score from localStorage.
 * Returns 0 if no score is stored or if the stored value is not a valid number.
 */
export function getHighScore(): number {
  const raw = localStorage.getItem('snakeHighScore');
  const n = Number(raw);
  return Number.isNaN(n) || n < 0 ? 0 : n;
}

/** Save a new high score to localStorage.
 * Only stores the value if it is greater than the previously saved score.
 */
export function setHighScore(score: number): void {
  const current = getHighScore();
  if (score > current) {
    localStorage.setItem('snakeHighScore', String(score));
  }
}

/** Reset the stored high score – useful for tests.
 * Not exported in the production bundle, but kept for test isolation.
 */
export function _resetHighScore(): void {
  localStorage.removeItem('snakeHighScore');
}
