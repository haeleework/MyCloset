// Keep the original database and record keys so existing wardrobes need no migration.
const isWardrobe = key => key === 'real' || key === 'mvp-demo-v1';
const revisionKey = key => 'revision:' + key;

export function createLocalClosetStore(log) {
  let database;
  const versions = new Map();

  function open() {
    log.event('storage_open_started');
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('closet-agent-preview-v1', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('states');
      request.onerror = () => { log.event('storage_open_failed', {errorName: request.error?.name}); reject(request.error); };
      request.onsuccess = () => { database = request.result; log.event('storage_open_finished'); resolve(); };
    });
  }

  function read(key) {
    log.event('storage_read_started');
    return new Promise((resolve, reject) => {
      const tx = database.transaction('states');
      const records = tx.objectStore('states');
      const value = records.get(key);
      const revision = isWardrobe(key) ? records.get(revisionKey(key)) : null;
      tx.oncomplete = () => {
        if (revision) versions.set(key, revision.result ?? 0);
        log.event('storage_read_finished');
        resolve(value.result);
      };
      tx.onabort = () => {
        log.event('storage_read_failed', {errorName: tx.error?.name});
        reject(tx.error ?? new DOMException('읽기가 중단됐어요.', 'AbortError'));
      };
    });
  }

  function write(key, value, backup) {
    log.event('storage_write_started');
    return new Promise((resolve, reject) => {
      const snapshot = structuredClone(value);
      const tx = database.transaction('states', 'readwrite');
      const records = tx.objectStore('states');
      let nextRevision, failure;
      tx.oncomplete = () => {
        if (nextRevision !== undefined) versions.set(key, nextRevision);
        log.event('storage_write_finished');
        resolve();
      };
      tx.onabort = () => {
        const error = failure ?? tx.error ?? new DOMException('저장이 중단됐어요.', 'AbortError');
        log.event('storage_write_failed', {errorName: error.name});
        reject(error);
      };
      if (!isWardrobe(key)) { records.put(snapshot, key); return; }

      const revision = records.get(revisionKey(key));
      revision.onsuccess = () => {
        const current = revision.result ?? 0;
        if (versions.get(key) !== current) {
          failure = new DOMException('최신 옷장을 확인하려면 화면을 새로고침해주세요.', 'InvalidStateError');
          tx.abort();
          return;
        }
        try {
          if (backup) {
            records.put(backup.value, backup.key);
            if (backup.pointer) records.put(backup.key, backup.pointer);
          }
          nextRevision = current + 1;
          records.put(snapshot, key);
          records.put(nextRevision, revisionKey(key));
        } catch (error) {
          failure = error;
          try { tx.abort(); } catch { /* The transaction may have already aborted. */ }
        }
      };
    });
  }
  return {open, read, write};
}
