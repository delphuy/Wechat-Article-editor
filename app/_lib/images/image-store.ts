const DB_NAME = "WechatArticleEditorImages";
const STORE = "images";
const VERSION = 1;

export type ImageRecord = {
  id: string;
  blob: Blob;
  name: string;
  mimeType: string;
  originalSize: number;
  compressedSize: number;
  createdAt: number;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error ?? new Error("Failed to open IndexedDB"));
    };
  });
}

function runStoreRequest<T>(
  mode: IDBTransactionMode,
  execute: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const store = tx.objectStore(STORE);
        const request = execute(store);

        request.onsuccess = () => {
          resolve(request.result);
        };

        request.onerror = () => {
          reject(request.error ?? new Error("IndexedDB request failed"));
        };

        tx.oncomplete = () => {
          db.close();
        };

        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error("IndexedDB transaction failed"));
        };

        tx.onabort = () => {
          db.close();
          reject(tx.error ?? new Error("IndexedDB transaction aborted"));
        };
      }),
  );
}

export async function saveImage(record: ImageRecord): Promise<void> {
  await runStoreRequest("readwrite", (store) => store.put(record));
}

export async function getImage(id: string): Promise<ImageRecord | undefined> {
  const result = await runStoreRequest<ImageRecord | undefined>("readonly", (store) =>
    store.get(id),
  );
  return result ?? undefined;
}

export async function deleteImage(id: string): Promise<void> {
  await runStoreRequest("readwrite", (store) => store.delete(id));
}

export async function clearAllImages(): Promise<void> {
  await runStoreRequest("readwrite", (store) => store.clear());
}
