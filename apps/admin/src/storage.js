import { readCatalogue } from './catalogue.js';
import { upgrade } from './workspace.js';

// One transaction checks the previous revision and writes the entire draft.
// Keep uploads out of localStorage and preserve the old browser draft during migration.
let connection;
function database() {
  return (connection ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('ranasaria-admin', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('workspace');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  }));
}
export async function loadWorkspace() {
  const db = await database();
  const state = await new Promise((resolve, reject) => {
    const req = db.transaction('workspace').objectStore('workspace').get('current');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  return state
    ? { ...state, draft: upgrade(state.draft) }
    : { draft: upgrade(readCatalogue()), history: [] };
}
export async function commit(current, next) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('workspace', 'readwrite');
    const store = tx.objectStore('workspace');
    let conflict = false;
    const req = store.get('current');
    req.onsuccess = () => {
      if ((req.result?.stamp ?? null) !== (current.stamp ?? null)) {
        conflict = true;
        tx.abort();
        return;
      }
      store.put(next, 'current');
    };
    tx.oncomplete = () => resolve(next);
    tx.onabort = () =>
      reject(
        new Error(
          conflict
            ? 'A newer version was saved in another tab. Reload before saving.'
            : 'Could not save on this device. Check available browser storage.',
        ),
      );
  });
}
