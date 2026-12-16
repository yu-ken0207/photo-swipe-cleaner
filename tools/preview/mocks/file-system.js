// A fake file system for the browser preview. Photo sizes are made up from the photo's number.
// Saved progress is kept in memory until the page is loaded again, so every page load starts from the beginning.
// Add ?used=N to the address to start as if N free rounds (30 photos each) were already swiped today (?used=3 uses them all up).
export const Paths = { document: 'preview' };

const used = Number(new URLSearchParams(globalThis.location?.search ?? '').get('used') ?? 0);
const day = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const files = new Map();
if (used > 0) {
  files.set('progress.json', JSON.stringify({ seen: [], day: day(), savedToday: { phone: 0, cloud: 0 }, rounds: used, swipedToday: used * 30, firstDay: day() }));
}

export class File {
  constructor(parent, name) {
    this.path = name ?? String(parent);
    const n = Number(this.path.match(/\d+/)?.[0] ?? 1);
    this.size = (2 + ((n * 7) % 9)) * 1300000;
  }
  get exists() {
    return files.has(this.path);
  }
  async text() {
    return files.get(this.path) ?? '';
  }
  async write(text) {
    files.set(this.path, text);
  }
}
