// جای نوشتن فایل خروجی (تو Worker): فایلی که کاربر انتخاب کرده، یا فایل موقت تو فضای خصوصی برنامه (OPFS)

async function removeFile(handle) {
  try { await handle.remove(); return; } catch { /* مرورگر پشتیبانی نمی‌کنه */ }
  try {
    const w = await handle.createWritable();
    await w.truncate(0);
    await w.close();
  } catch { /* دیگه کاری از دستمون برنمیاد */ }
}

// target: { kind: 'handle', handle } یا { kind: 'opfs', name }
export async function openTarget(target) {
  if (target.kind === 'handle') {
    return {
      handle: target.handle,
      writable: await target.handle.createWritable(),
      remove: () => removeFile(target.handle)
    };
  }
  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle('export', { create: true });
  const handle = await dir.getFileHandle(target.name, { create: true });
  return {
    handle,
    writable: await handle.createWritable(),
    remove: () => dir.removeEntry(target.name).catch(() => {})
  };
}

export async function sizeOf(handle) {
  return (await handle.getFile()).size;
}
