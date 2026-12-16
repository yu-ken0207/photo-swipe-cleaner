import { pickLang, strings, type Lang } from '../src/strings';

const locale = (languageCode: string, languageScriptCode: string | null, regionCode: string | null) => [{ languageCode, languageScriptCode, regionCode }];

describe('choosing the language', () => {
  test.each<[string, ReturnType<typeof locale>, Lang]>([
    ['Traditional Chinese', locale('zh', 'Hant', 'TW'), 'zh-Hant'],
    ['Traditional Chinese with a US region', locale('zh', 'Hant', 'US'), 'zh-Hant'],
    ['Hong Kong without a script', locale('zh', null, 'HK'), 'zh-Hant'],
    ['Simplified Chinese', locale('zh', 'Hans', 'CN'), 'en'],
    ['English in Taiwan', locale('en', null, 'TW'), 'en'],
    ['Japanese', locale('ja', null, 'JP'), 'en'],
  ])('%s', (_name, locales, expected) => {
    expect(pickLang(locales)).toBe(expected);
  });

  test('only the first language counts, and none at all means English', () => {
    expect(pickLang([...locale('en', null, 'US'), ...locale('zh', 'Hant', 'TW')])).toBe('en');
    expect(pickLang([])).toBe('en');
  });
});

describe('text', () => {
  const { en, 'zh-Hant': zh } = strings;

  test('no Chinese is left in the English text', () => {
    const d = new Date(2026, 11, 5);
    const args: Partial<Record<keyof typeof en, unknown[]>> = {
      date: [d],
      spaceNote: ['1 GB'],
      cardLabel: ['Dec 5, 2026', 'live', true],
      cellLabel: [true, true],
      homeProgress: [1, 2],
      swipeProgress: [1, 30, 'All photos', 1, 2],
      roundSummary: [1, 30],
      nextRoundTitle: ['Screenshots', 30],
    };
    for (const [key, value] of Object.entries(en)) {
      const text = typeof value === 'function' ? (value as (...a: unknown[]) => string)(...(args[key as keyof typeof en] ?? [3])) : value;
      expect(`${key}: ${text}`).not.toMatch(/[　-鿿＀-￯]|undefined|NaN/);
    }
  });

  test('one item is singular in English', () => {
    expect(en.pendingHint(1)).toBe('1 item. Tap one to keep it');
    expect(en.pendingHint(2)).toBe('2 items. Tap one to keep it');
  });

  test('dates', () => {
    const d = new Date(2026, 11, 5);
    expect(en.date(d)).toBe('Dec 5, 2026');
    expect(zh.date(d)).toBe('2026 年 12 月 5 日');
  });

  test('the space note mentions iCloud only when something was there', () => {
    expect(en.spaceNote(null)).toBe('Empty Recently Deleted to get the space back');
    expect(en.spaceNote('2.0 GB')).toMatch(/^Plus about 2\.0 GB in iCloud\. /);
    expect(zh.spaceNote('2.0 GB')).toBe('另外 iCloud 約 2.0 GB。清空「最近刪除」後才會真的空出來');
  });
});
