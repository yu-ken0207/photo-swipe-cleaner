jest.mock('expo-file-system', () => ({ File: class {}, Paths: {} }));
import { parseSaved, today } from '../src/progress';

describe('saved file', () => {
  test('starts from the beginning without a file', () => {
    expect(parseSaved(null, '2026-12-5')).toEqual({ progress: null, day: '2026-12-5', savedToday: { phone: 0, cloud: 0 }, rounds: 0 });
  });

  test('same day: reads back the progress and the space for today', () => {
    const text = JSON.stringify({ progress: { afterTime: 9, seenAtTime: ['a'] }, day: '2026-12-5', savedToday: { phone: 1234, cloud: 56 }, rounds: 4 });
    expect(parseSaved(text, '2026-12-5')).toEqual({ progress: { afterTime: 9, seenAtTime: ['a'] }, day: '2026-12-5', savedToday: { phone: 1234, cloud: 56 }, rounds: 4 });
  });

  test('new day: keeps the progress, resets the space for today', () => {
    const text = JSON.stringify({ progress: { afterTime: 9, seenAtTime: [] }, day: '2026-12-4', savedToday: { phone: 1234, cloud: 0 }, rounds: 2 });
    const s = parseSaved(text, '2026-12-5');
    expect(s.progress).toEqual({ afterTime: 9, seenAtTime: [] });
    expect(s.savedToday).toEqual({ phone: 0, cloud: 0 });
    expect(s.rounds).toBe(2);
  });

  test('a broken file does not crash', () => {
    expect(parseSaved('{broken', '2026-12-5').progress).toBeNull();
    expect(parseSaved(JSON.stringify({ progress: { afterTime: 'x' } }), '2026-12-5').progress).toBeNull();
  });

  test('date string', () => {
    expect(today(new Date(2026, 11, 5))).toBe('2026-12-5');
  });
});
