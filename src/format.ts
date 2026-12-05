export function formatBytes(n: number): string {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  if (n < 1024 * 1024 * 1024) {
    const mb = n / (1024 * 1024);
    return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
  }
  return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

/** 把位元組拆成數字和單位，大字顯示用 */
export function splitBytes(n: number): [string, string] {
  const s = formatBytes(n);
  const i = s.lastIndexOf(' ');
  return [s.slice(0, i), s.slice(i + 1)];
}

export function formatDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

export function formatDuration(sec: number): string {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function formatCount(n: number): string {
  return n.toLocaleString('en-US');
}

/** 大數字底下的說明：只在 iCloud 的另外寫，並提醒要清空「最近刪除」 */
export function spaceNote(cloud: number): string {
  const c = cloud > 0 ? `另外 iCloud 約 ${formatBytes(cloud)}。` : '';
  return `${c}清空「最近刪除」後才會真的空出來`;
}
