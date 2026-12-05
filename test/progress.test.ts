jest.mock('expo-file-system', () => ({ File: class {}, Paths: {} }));
import { parseSaved, today } from '../src/progress';

describe('讀存檔', () => {
  test('沒有檔案就從頭開始', () => {
    expect(parseSaved(null, '2026-12-5')).toEqual({ progress: null, day: '2026-12-5', savedToday: 0 });
  });

  test('同一天：進度和今天省下的都讀回來', () => {
    const text = JSON.stringify({ progress: { afterTime: 9, seenAtTime: ['a'] }, day: '2026-12-5', savedToday: 1234 });
    expect(parseSaved(text, '2026-12-5')).toEqual({ progress: { afterTime: 9, seenAtTime: ['a'] }, day: '2026-12-5', savedToday: 1234 });
  });

  test('換日了：進度保留，今天省下歸零', () => {
    const text = JSON.stringify({ progress: { afterTime: 9, seenAtTime: [] }, day: '2026-12-4', savedToday: 1234 });
    const s = parseSaved(text, '2026-12-5');
    expect(s.progress).toEqual({ afterTime: 9, seenAtTime: [] });
    expect(s.savedToday).toBe(0);
  });

  test('檔案壞掉不會當掉', () => {
    expect(parseSaved('{壞掉', '2026-12-5').progress).toBeNull();
    expect(parseSaved(JSON.stringify({ progress: { afterTime: 'x' } }), '2026-12-5').progress).toBeNull();
  });

  test('日期字串', () => {
    expect(today(new Date(2026, 11, 5))).toBe('2026-12-5');
  });
});
