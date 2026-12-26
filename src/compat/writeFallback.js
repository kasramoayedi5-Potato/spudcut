// راه دوم ذخیره‌ی فایل برای مرورگرهایی که createWritable ندارن (مثل iOS 16). اگه داشته باشن هیچ کاری نمی‌کنه.
// تو Worker مستقیم می‌نویسه؛ تو صفحه‌ی اصلی نوشتن رو می‌ده به writeWorker.js

// فقط داخل Worker: باز کردن فایل با دسترسی همزمان (await برای iOS 16.0 تا 16.3 لازمه)
export async function openDirect(handle) {
  const access = await handle.createSyncAccessHandle();
  await access.truncate(0);
  return {
    async write(bytes, at) {
      let done = 0;
      while (done < bytes.length) {
        const n = await access.write(bytes.subarray(done), { at: at + done });
        if (!n) throw new DOMException('فضای خالی کافی نیست', 'QuotaExceededError');
        done += n;
      }
    },
    async truncate(size) { await access.truncate(size); },
    async close() { await access.flush(); await access.close(); }
  };
}

let worker = null;
let nextId = 0;
const waiting = new Map();

function ask(message) {
  if (!worker) {
    worker = new Worker(new URL('./writeWorker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      const p = waiting.get(data.req);
      waiting.delete(data.req);
      if (data.error) p.reject(new DOMException(data.error.message, data.error.name));
      else p.resolve();
    };
  }
  const req = ++nextId;
  return new Promise((resolve, reject) => {
    waiting.set(req, { resolve, reject });
    worker.postMessage({ ...message, req });
  });
}

async function openRemote(handle) {
  const path = await (await navigator.storage.getDirectory()).resolve(handle);
  const file = ++nextId;
  await ask({ op: 'open', file, path });
  return {
    write: (bytes, at) => ask({ op: 'write', file, bytes: bytes.slice(), at }),
    truncate: (size) => ask({ op: 'truncate', file, size }),
    close: () => ask({ op: 'close', file })
  };
}

async function toBytes(data) {
  if (typeof data === 'string') return new TextEncoder().encode(data);
  if (data instanceof Blob) return new Uint8Array(await data.arrayBuffer());
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  return new Uint8Array(data);
}

async function createWritable() {
  const file = await (globalThis.WorkerGlobalScope ? openDirect(this) : openRemote(this));
  let position = 0;
  const stream = new WritableStream({
    async write(chunk) {
      if (chunk && chunk.type === 'seek') { position = chunk.position; return; }
      if (chunk && chunk.type === 'truncate') {
        await file.truncate(chunk.size);
        position = Math.min(position, chunk.size);
        return;
      }
      const isCommand = chunk && chunk.type === 'write';
      if (isCommand && chunk.position != null) position = chunk.position;
      const bytes = await toBytes(isCommand ? chunk.data : chunk);
      await file.write(bytes, position);
      position += bytes.length;
    },
    close: () => file.close(),
    abort: () => file.close()
  });
  // همون دستورهای کوتاهی که FileSystemWritableFileStream داره
  const send = async (chunk) => {
    const writer = stream.getWriter();
    try { await writer.write(chunk); } finally { writer.releaseLock(); }
  };
  stream.write = send;
  stream.truncate = (size) => send({ type: 'truncate', size });
  stream.seek = (at) => send({ type: 'seek', position: at });
  if (!stream.close) stream.close = () => stream.getWriter().close();
  return stream;
}

const proto = globalThis.FileSystemFileHandle && globalThis.FileSystemFileHandle.prototype;
if (proto && !proto.createWritable) proto.createWritable = createWritable;
