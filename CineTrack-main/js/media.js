// ─── Medya deposu (IndexedDB) ──────────────────
// Avatar ve banner (resim / GIF / video) dosyaları localStorage'a sığmaz,
// bu yüzden Blob olarak IndexedDB'de tutulur.
const DB_NAME = 'ct_media';
const STORE   = 'files';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

async function run(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req && req.result);
    tx.onerror    = () => reject(tx.error);
  });
}

export const saveBlob   = (key, blob) => run('readwrite', s => s.put(blob, key));
export const loadBlob   = key         => run('readonly',  s => s.get(key));
export const deleteBlob = key         => run('readwrite', s => s.delete(key));

// Profil fotoğrafını kare kırpıp küçültür (GIF ise animasyon bozulmasın diye olduğu gibi bırakır)
export async function squareAvatar(file, size = 256) {
  if (file.type === 'image/gif') return file;
  const bmp = await createImageBitmap(file);
  const s   = Math.min(bmp.width, bmp.height);
  const c   = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, size, size);
  return new Promise(res => c.toBlob(b => res(b || file), 'image/webp', 0.9));
}

export const BANNER_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];
export const BANNER_MAX   = 30 * 1024 * 1024; // 30 MB
export const AVATAR_MAX   = 8  * 1024 * 1024; // 8 MB
