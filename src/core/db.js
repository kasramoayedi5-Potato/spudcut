// پایگاه‌داده‌ی کوچیک مرورگر (IndexedDB): پروژه و دسته‌ی فایل‌ها اینجا نگه داشته می‌شن

const NAME = 'spudcut';
const STORES = ['project', 'handles', 'peaks', 'thumbs']; // peaks و thumbs: شکل موج و تصاویر ریز (موقتی)
let opening = null;

function open() {
  opening = opening || new Promise((resolve, reject) => {
    const req = indexedDB.open(NAME, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      STORES.forEach((name) => { if (!db.objectStoreNames.contains(name)) db.createObjectStore(name); });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return opening;
}

async function run(store, mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = action(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const dbGet = (store, key) => run(store, 'readonly', (s) => s.get(key));
export const dbSet = (store, key, value) => run(store, 'readwrite', (s) => s.put(value, key));
export const dbDel = (store, key) => run(store, 'readwrite', (s) => s.delete(key));
export const dbClear = (store) => run(store, 'readwrite', (s) => s.clear());
