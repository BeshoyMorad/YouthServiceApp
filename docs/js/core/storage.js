/* IndexedDB: مفتاح واحد فيه حالة التطبيق */
let dbp;
const db = () =>
  dbp ||
  (dbp = new Promise((ok, no) => {
    const r = indexedDB.open("youth-service", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }));
const idb = async (mode, fn) => {
  const d = await db();
  return new Promise((ok, no) => {
    const tx = d.transaction("kv", mode),
      req = fn(tx.objectStore("kv"));
    tx.oncomplete = () => ok(req.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
};
export const loadState = () => idb("readonly", (s) => s.get("state"));
export const saveState = (state) =>
  idb("readwrite", (s) => s.put(state, "state"));
