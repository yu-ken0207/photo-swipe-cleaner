// A fake file system for the browser preview. Photo sizes are made up from the photo's number,
// and progress is not saved, so every page load starts from the beginning.
export const Paths = { document: 'preview' };

export class File {
  constructor(parent, name) {
    this.path = name ?? String(parent);
    const n = Number(this.path.match(/\d+/)?.[0] ?? 1);
    this.size = (2 + ((n * 7) % 9)) * 1300000;
  }
  get exists() {
    return false;
  }
  async text() {
    return '';
  }
  async write() {}
}
