import { _resetHighScore, getHighScore, setHighScore } from '../storage';

function installMockLocalStorage(): void {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, String(val));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
    },
  });
}

describe('storage high score helpers', () => {
  beforeEach(() => {
    installMockLocalStorage();
    _resetHighScore();
  });

  test('getHighScore returns 0 when unset or invalid', () => {
    expect(getHighScore()).toBe(0);
    localStorage.setItem('snakeHighScore', 'not-a-number');
    expect(getHighScore()).toBe(0);
    localStorage.setItem('snakeHighScore', '-5');
    expect(getHighScore()).toBe(0);
  });

  test('setHighScore only updates when new score is higher', () => {
    setHighScore(12);
    expect(getHighScore()).toBe(12);
    setHighScore(8);
    expect(getHighScore()).toBe(12);
    setHighScore(20);
    expect(getHighScore()).toBe(20);
  });

  test('_resetHighScore clears saved score', () => {
    setHighScore(15);
    _resetHighScore();
    expect(getHighScore()).toBe(0);
  });
});
