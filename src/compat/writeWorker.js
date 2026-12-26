// نوشتن فایل به نمایندگی از صفحه‌ی اصلی (فقط وقتی createWritable نیست)
import { openDirect } from './writeFallback.js';

const files = new Map();

async function run({ op, file, path, bytes, at, size }) {
  if (op === 'open') {
    let dir = await navigator.storage.getDirectory();
    for (const part of path.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
    files.set(file, await openDirect(await dir.getFileHandle(path.at(-1))));
  } else if (op === 'write') await files.get(file).write(bytes, at);
  else if (op === 'truncate') await files.get(file).truncate(size);
  else { const f = files.get(file); files.delete(file); await f.close(); }
}

self.onmessage = async ({ data }) => {
  try {
    await run(data);
    self.postMessage({ req: data.req });
  } catch (e) {
    self.postMessage({ req: data.req, error: { name: e.name, message: e.message } });
  }
};
