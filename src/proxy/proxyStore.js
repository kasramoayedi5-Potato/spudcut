// جای نگه‌داری پروکسی‌ها: پوشه‌ی proxy تو فضای خصوصی برنامه (OPFS).
// هر پروکسی دو فایل داره: <id>.mp4 و <id>.ok (نشونه‌ی کامل ساخته شدن). فایل بدون نشونه = نیمه‌کاره = دور ریخته می‌شه.
const DIR = 'proxy';
const defaultRoot = () => navigator.storage.getDirectory();

export function createProxyStore(getRoot = defaultRoot) {
  const dir = async (create = false) => {
    try { return await (await getRoot()).getDirectoryHandle(DIR, { create }); } catch { return null; }
  };
  const names = async (d) => {
    const out = [];
    for await (const [name] of d.entries()) out.push(name);
    return out;
  };
  const sizeOfFile = async (d, name) => { try { return (await (await d.getFileHandle(name)).getFile()).size; } catch { return 0; } };

  async function list() {
    const d = await dir();
    if (!d) return [];
    const all = new Set(await names(d));
    return [...all].filter((n) => n.endsWith('.mp4') && all.has(`${n.slice(0, -4)}.ok`)).map((n) => n.slice(0, -4));
  }

  return {
    list,
    async has(id) { return (await list()).includes(id); },
    async file(id) { return (await (await (await dir()).getFileHandle(`${id}.mp4`)).getFile()); },
    // برای کارگر: فایل نوشتنی پروکسی
    async openWritable(id) {
      const d = await dir(true);
      await d.removeEntry(`${id}.ok`).catch(() => {});
      return (await d.getFileHandle(`${id}.mp4`, { create: true })).createWritable();
    },
    async markDone(id) { await (await (await dir(true)).getFileHandle(`${id}.ok`, { create: true })).createWritable().then((w) => w.close()); },
    async remove(id) {
      const d = await dir();
      if (!d) return;
      for (const n of [`${id}.mp4`, `${id}.ok`]) await d.removeEntry(n).catch(() => {});
    },
    async clear() { try { await (await getRoot()).removeEntry(DIR, { recursive: true }); } catch { /* پوشه‌ای نبود */ } },
    // هر چی تو keepIds نیست (یتیم) یا نیمه‌کاره‌ست پاک می‌شه
    async sweep(keepIds) {
      const d = await dir();
      if (!d) return 0;
      const keep = new Set(keepIds);
      const valid = new Set(await list());
      let removed = 0;
      for (const n of await names(d)) {
        const id = n.replace(/\.(mp4|ok)$/, '');
        if (!keep.has(id) || !valid.has(id)) { await d.removeEntry(n).catch(() => {}); removed++; }
      }
      return removed;
    },
    // مجموع حجم و تعداد پروکسی‌های کامل (و نیمه‌کاره‌ها هم تو حجم حساب می‌شن)
    async usage() {
      const d = await dir();
      if (!d) return { bytes: 0, count: 0 };
      let bytes = 0;
      for (const n of await names(d)) bytes += await sizeOfFile(d, n);
      return { bytes, count: (await list()).length };
    }
  };
}
